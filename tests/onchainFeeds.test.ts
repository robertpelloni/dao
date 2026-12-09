/**
 * On-chain feed tests (Phase 10). Fixture transports only — no network.
 *
 * The word-position pins below are the real payload: a one-off ABI index bug
 * (reading the array LENGTH as a tick cumulative) was caught while writing
 * these fixtures, so they are written to make that class of bug impossible to
 * reintroduce silently.
 */
import { keccak256 } from 'js-sha3';
import { ChainlinkFeed, UniswapV3TwapFeed, SELECTORS, EthCall } from '../src/core/onchainFeeds';

/** One ABI word (32 bytes, zero-padded hex, two's complement for negatives). */
function word(v: bigint | number): string {
  const n = BigInt(v);
  const twos = n < 0n ? (1n << 256n) + n : n;
  return twos.toString(16).padStart(64, '0');
}

describe('ABI selectors are self-verified against keccak256', () => {
  it('matches the exact function signatures', () => {
    // A selector typo is the classic hand-rolled-ABI killer: it fails soft at
    // runtime (empty result) and looks like "the RPC is down". Pinning the
    // constants against the real keccak here makes CI catch it instead.
    expect('0x' + keccak256('latestRoundData()').slice(0, 8)).toBe(SELECTORS.latestRoundData);
    expect('0x' + keccak256('decimals()').slice(0, 8)).toBe(SELECTORS.decimals);
    expect('0x' + keccak256('observe(uint32[])').slice(0, 8)).toBe(SELECTORS.observe);
  });
});

describe('ChainlinkFeed', () => {
  const NOW = 1_770_000_000_000; // fixed epoch ms for deterministic staleness math

  function fixture(answer: bigint, updatedAtSec: number, decimals = 8): EthCall {
    return async (_to: string, data: string) => {
      if (data === SELECTORS.latestRoundData) {
        return '0x' + word(1) + word(answer) + word(updatedAtSec - 60) + word(updatedAtSec) + word(1);
      }
      if (data === SELECTORS.decimals) return '0x' + word(decimals);
      throw new Error('unexpected selector ' + data);
    };
  }

  it('decodes latestRoundData into a scaled price with the feed timestamp', async () => {
    const feed = new ChainlinkFeed(fixture(300050000000n, NOW / 1000)); // 3000.50, 8 dec
    const p = await feed.fetchPrice('ETH/USD', NOW);
    expect(p.price).toBeCloseTo(3000.5, 6);
    expect(p.source).toBe('chainlink');
    expect(p.timestamp).toBe(NOW);
  });

  it('skips STALE answers instead of feeding them to the median', async () => {
    const feed = new ChainlinkFeed(fixture(300050000000n, NOW / 1000 - 26 * 3600));
    await expect(feed.fetchPrice('ETH/USD', NOW)).rejects.toThrow(/stale/);
    expect(await feed.fetchPrices(['ETH/USD'], NOW)).toEqual([]); // fail-soft path
  });

  it('skips unregistered pairs and transport failures without throwing', async () => {
    const dead: EthCall = async () => { throw new Error('ECONNREFUSED'); };
    const feed = new ChainlinkFeed(dead);
    expect(await feed.fetchPrices(['ETH/USD', 'DOGE/USD'], NOW)).toEqual([]);
  });
});

describe('UniswapV3TwapFeed', () => {
  const NOW = 1_770_000_000_000;

  /** observe() result: head offsets, then [len, cumThen, cumNow] for array 1
   *  and a dummy array 2. WORD POSITIONS are the regression target (see file
   *  header): word2=len, word3=cumThen, word4=cumNow. */
  function observeResult(cumThen: bigint, cumNow: bigint): string {
    return '0x'
      + word(0x40) + word(0xa0)          // word0/1: offsets to the two arrays
      + word(2) + word(cumThen) + word(cumNow)   // word2/3/4: len + cumulatives
      + word(0) + word(0) + word(0);     // array 2 (unused): len + 2 values
  }

  it('computes the TWAP from cumulative tick deltas and INVERTS correctly', async () => {
    // tick 196260 over the window → raw ratio 1.0001^196260 ≈ 3.33e8
    // (WETH_raw per USDC_raw) → ETH/USD = 1e12 / ratio ≈ 3000. The band assert
    // proves the inversion is right-side up (a wrong direction gives ~1e-6).
    const tick = 196260n;
    const ethCall: EthCall = async () => observeResult(0n, 600n * tick);
    const feed = new UniswapV3TwapFeed(ethCall, 600);
    const p = await feed.fetchPrice('ETH/USD', NOW);
    expect(p.price).toBeGreaterThan(2900);
    expect(p.price).toBeLessThan(3100);
    expect(p.price).toBeCloseTo(1e12 / Math.pow(1.0001, 196260), 3);
    expect(p.source).toBe('uniswap-v3-twap');
  });

  it('fails soft on short/reverted results (wrong selector = empty result)', async () => {
    const feed = new UniswapV3TwapFeed(async () => '0x', 600);
    expect(await feed.fetchPrices(['ETH/USD'], NOW)).toEqual([]);
  });
});
