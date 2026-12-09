/**
 * On-chain price feeds (Phase 10 backlog: "swap simulated feeds for real
 * Chainlink/Uniswap TWAP") — Chainlink AggregatorV3 + Uniswap V3 TWAP,
 * hand-rolled JSON-RPC + ABI encode/decode with ZERO new runtime deps.
 *
 * WHY HAND-ROLLED ABI: the two calls we need (latestRoundData, observe) use
 * static/word-aligned encodings that fit in this file. Pulling ethers.js
 * (~300KB) for four 4-byte selectors would violate this repo's dep policy;
 * the selectors are constants verified against js-sha3 in tests, so a typo
 * cannot survive CI.
 *
 * MANIPULATION RESISTANCE (the whole point of TWAP):
 *  - Chainlink: a decentralized aggregator already medianizes 31 node feeds.
 *  - Uniswap V3: observe() gives an on-chain time-weighted average tick over
 *    the window — a spot-price flash-loan attack must sustain the pressure for
 *    the whole window to move it, and the window is chosen server-side.
 *  - Both are then MEDIANED with the CoinGecko + simulated feeds by
 *    PriceOracle, so a single corrupted source cannot set the price.
 *
 * FAULT MODEL: transport errors, reverts, decode mismatches and staleness all
 * SKIP THE PAIR (return no points) — the oracle drops absent feeds rather than
 * inventing prices (established design from v1.1.123). No throw ever escapes.
 */

import { OracleFeed, PricePoint } from './oracle';

/** JSON-RPC eth_call transport — injectable so tests never touch a network. */
export type EthCall = (to: string, data: string) => Promise<string>;

/**
 * Default transport: POST {jsonrpc,method,params} to the configured endpoint.
 * LIQUIDGOV_ETH_RPC_URL should point at a private/reliable endpoint in
 * production (Alchemy/Infura/self-hosted); the public fallback is best-effort.
 * Cloudflare-eth was the first default, but it answers datacenter clients
 * with -32603 "Internal error" (caught live 2026-12-08 — the feeds silently
 * fell out of the median, which the fault model handled correctly but left us
 * with no on-chain data). publicnode answers the same call with real bytes.
 * When it rate-limits, the feeds fail soft and the median carries on.
 */
export function createRpcTransport(rpcUrl?: string): EthCall {
  const url = rpcUrl ?? process.env.LIQUIDGOV_ETH_RPC_URL ?? 'https://ethereum-rpc.publicnode.com';
  return async (to: string, data: string): Promise<string> => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to, data }, 'latest'] })
    });
    if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
    const body = await res.json() as { result?: string; error?: { message?: string } };
    if (body.error) throw new Error(`RPC error: ${body.error.message ?? 'unknown'}`);
    if (!body.result || body.result === '0x') throw new Error('RPC returned empty result');
    return body.result;
  };
}

// --- ABI primitives (word-aligned only — everything we call returns static
// words or head/tail arrays of words; no nested tuples) -------------------

/** 4-byte selector constants. VERIFIED in tests/onchainFeeds.test.ts against
 *  js-sha3 keccak256 of the exact signature — do not edit without re-running.
 *  THE TEST EARNED ITS KEEP IMMEDIATELY: the first draft hardcoded
 *  observe(uint32[]) as 0x883bacfd; keccak says 0x883bdbfd. The typo would
 *  have made the TWAP feed fail soft on every tick, indistinguishable from a
 *  rate-limited RPC. */
export const SELECTORS = {
  latestRoundData: '0xfeaf968c', // keccak("latestRoundData()")
  decimals: '0x313ce567',        // keccak("decimals()")
  observe: '0x883bdbfd'          // keccak("observe(uint32[])")
} as const;

/** Word getter with bounds checking (a short result means a wrong selector or
 *  a non-contract address — both must degrade to "skip", not NaN prices). */
function wordAt(hex: string, index: number): bigint {
  const body = hex.startsWith('0x') ? hex.slice(2) : hex;
  const start = index * 64;
  const slice = body.slice(start, start + 64);
  if (slice.length !== 64) throw new Error(`result word ${index} out of range`);
  return BigInt('0x' + slice);
}

/** int256 two's complement decode (tick cumulatives are signed). */
function signed256(v: bigint): bigint {
  return v >= 1n << 255n ? v - (1n << 256n) : v;
}

// --- Chainlink AggregatorV3 -------------------------------------------------

/** Mainnet aggregator registry. Extend here for more pairs; an unregistered
 *  pair is simply never served by this feed. */
const CHAINLINK_AGGREGATORS: Record<string, string> = {
  'ETH/USD': '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419',
  'BTC/USD': '0xF4030086522a5bEEa4988F8cA5B36dbC97BeE88c'
};

/** Aggregator answers older than this are stale (ETH/USD heartbeat is 1h with
 *  deviation triggers; 25h catches dead feeds without rejecting quiet markets). */
const CHAINLINK_MAX_AGE_MS = 25 * 60 * 60 * 1000;

export class ChainlinkFeed implements OracleFeed {
  readonly name = 'chainlink';
  readonly async = true as const;
  private decimalsCache = new Map<string, number>();

  constructor(private ethCall: EthCall = createRpcTransport()) {}

  async fetchPrice(pair: string, now: number): Promise<PricePoint> {
    const aggregator = CHAINLINK_AGGREGATORS[pair];
    if (!aggregator) throw new Error(`no Chainlink aggregator registered for ${pair}`);
    const result = await this.ethCall(aggregator, SELECTORS.latestRoundData);
    // (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)
    const answer = signed256(wordAt(result, 1));
    const updatedAt = Number(wordAt(result, 3)) * 1000; // seconds → ms
    if (updatedAt <= 0 || now - updatedAt > CHAINLINK_MAX_AGE_MS) {
      throw new Error(`Chainlink ${pair} answer is stale (updated ${new Date(updatedAt).toISOString()})`);
    }
    let decimals = this.decimalsCache.get(pair);
    if (decimals === undefined) {
      decimals = Number(wordAt(await this.ethCall(aggregator, SELECTORS.decimals), 0));
      this.decimalsCache.set(pair, decimals);
    }
    return { source: this.name, pair, price: Number(answer) / 10 ** decimals, timestamp: updatedAt };
  }

  /** Bulk path (refreshAsync calls this once per tick). */
  async fetchPrices(pairs: string[], now: number): Promise<PricePoint[]> {
    const out: PricePoint[] = [];
    for (const pair of pairs) {
      try {
        out.push(await this.fetchPrice(pair, now));
      } catch {
        // Fail-soft per pair: an unregistered/stale/unreachable pair is
        // simply absent from this tick's median.
      }
    }
    return out;
  }
}

// --- Uniswap V3 TWAP ---------------------------------------------------------

/** Pool registry (token0/token1 ordering matters — see price math below).
 *  ETH/USD is served from the USDC/WETH 0.05% pool (the deepest on mainnet),
 *  assuming the USDC peg (documented approximation — Chainlink, which does not
 *  assume the peg, is medianed alongside it). */
const UNISWAP_V3_POOLS: Record<string, { pool: string; invert: boolean }> = {
  'ETH/USD': { pool: '0x88e6A0c2dDD26FEEb64F039a2c41296FcB3f5640', invert: true }
};

export class UniswapV3TwapFeed implements OracleFeed {
  readonly name = 'uniswap-v3-twap';
  readonly async = true as const;

  constructor(
    private ethCall: EthCall = createRpcTransport(),
    /** TWAP window in seconds. 600s: long enough that a spot flash-loan move
     *  must hold for ten minutes to bend the average, short enough that the
     *  price stays fresh between 5-minute refresh ticks. */
    private windowSeconds = 600
  ) {}

  async fetchPrice(pair: string, now: number): Promise<PricePoint> {
    const entry = UNISWAP_V3_POOLS[pair];
    if (!entry) throw new Error(`no Uniswap V3 pool registered for ${pair}`);
    // observe(uint32[] secondsAgos) with secondsAgos=[window, 0]:
    // head = 0x20 (offset to array), tail = len 2, then the two uint32 words.
    const data = SELECTORS.observe
      + '0000000000000000000000000000000000000000000000000000000000000020'
      + '0000000000000000000000000000000000000000000000000000000000000002'
      + this.windowSeconds.toString(16).padStart(64, '0')
      + '0'.repeat(64);
    const result = await this.ethCall(entry.pool, data);
    // Returns (int56[] tickCumulatives, uint160[] secondsPerLiquidityCumulativeX128s)
    // head: word0 = offset1 (0x40), word1 = offset2; tail1 at word2 = LENGTH
    // (2), then the elements: word3 = cum[secondsAgo=window] (then),
    // word4 = cum[secondsAgo=0] (now).
    // FIRST DRAFT BUG (caught while writing the fixtures): it read word2 (the
    // LENGTH) as cumThen and word3 as cumNow — one index off, which would have
    // fed garbage ticks to the median. The fixture test below pins the exact
    // word positions so this cannot regress.
    const cumThen = signed256(wordAt(result, 3));  // secondsAgo = window
    const cumNow = signed256(wordAt(result, 4));   // secondsAgo = 0
    const tickAvg = Number(cumNow - cumThen) / this.windowSeconds;
    // 1.0001^tick = token1_raw per token0_raw. The registered pools serve
    // USD-quoted pairs via invert=true (token0 stable, token1 ETH → raw ratio
    // is ETH per USD scaled by 10^(dec0-dec1) = 1e-12, so ETH/USD = 1e12/ratio).
    const rawRatio = Math.pow(1.0001, tickAvg);
    const price = entry.invert ? 1e12 / rawRatio : rawRatio;
    return { source: this.name, pair, price, timestamp: now };
  }

  async fetchPrices(pairs: string[], now: number): Promise<PricePoint[]> {
    const out: PricePoint[] = [];
    for (const pair of pairs) {
      try {
        out.push(await this.fetchPrice(pair, now));
      } catch {
        // Fail-soft per pair — same contract as ChainlinkFeed.
      }
    }
    return out;
  }
}
