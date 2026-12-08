import { HttpOracleFeed, FetchLike, COINGECKO_IDS } from '../src/core/feeds';
import { PriceOracle, OracleFeed } from '../src/core/oracle';

/**
 * Real-feed tests. All network access is through an injected fetch — these
 * tests must never touch the internet. They pin the CONTRACT the aggregation
 * relies on: a healthy HTTP feed contributes a real price point; every failure
 * mode (bad pair, HTTP error, garbage shape, non-positive price) THROWS so
 * refreshAsync drops the feed and the median survives on the rest.
 */
describe('HttpOracleFeed', () => {
  const okFetch = (payload: unknown, status = 200): FetchLike => async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload
  });

  test('maps pair symbols to CoinGecko ids and returns a price point', async () => {
    const seen: string[] = [];
    const feed = new HttpOracleFeed('cg', async (url) => {
      seen.push(url);
      return { ok: true, status: 200, json: async () => ({ ethereum: { usd: 2987.5 } }) };
    });
    const point = await feed.fetchPrice('ETH/USD', 12345);
    expect(point).toEqual({ source: 'cg', pair: 'ETH/USD', price: 2987.5, timestamp: 12345 });
    expect(seen[0]).toContain('ids=ethereum');
    expect(seen[0]).toContain('vs_currencies=usd');
  });

  test('every mapping in COINGECKO_IDS is exercised through fetchPrice', async () => {
    for (const [symbol, coinId] of Object.entries(COINGECKO_IDS)) {
      const feed = new HttpOracleFeed('cg', okFetch({ [coinId]: { usd: 1 } }));
      const point = await feed.fetchPrice(`${symbol}/USD`, 0);
      expect(point.price).toBe(1);
    }
  });

  test('rejects unsupported bases and non-USD quotes (throws so the feed drops)', async () => {
    const feed = new HttpOracleFeed('cg', okFetch({}));
    await expect(feed.fetchPrice('DOGE/USD', 0)).rejects.toThrow('unsupported pair');
    await expect(feed.fetchPrice('ETH/EUR', 0)).rejects.toThrow('only USD quotes');
    await expect(feed.fetchPrice('nonsense', 0)).rejects.toThrow();
  });

  test('throws on HTTP errors, bad shapes, and non-positive prices', async () => {
    const httpErr = new HttpOracleFeed('cg', okFetch({}, 500));
    await expect(httpErr.fetchPrice('ETH/USD', 0)).rejects.toThrow('HTTP 500');

    const wrongShape = new HttpOracleFeed('cg', okFetch({ ethereum: { eur: 1 } }));
    await expect(wrongShape.fetchPrice('ETH/USD', 0)).rejects.toThrow('unexpected response shape');

    const zeroPrice = new HttpOracleFeed('cg', okFetch({ ethereum: { usd: 0 } }));
    await expect(zeroPrice.fetchPrice('ETH/USD', 0)).rejects.toThrow('non-positive');

    const fetchThrows = new HttpOracleFeed('cg', async () => { throw new Error('ECONNREFUSED'); });
    await expect(fetchThrows.fetchPrice('ETH/USD', 0)).rejects.toThrow('ECONNREFUSED');
  });

  test('refreshAsync mixes sync + async feeds into one aggregate with sources', async () => {
    const sim: OracleFeed = { name: 'sim', fetchPrice: (pair) => ({ source: 'sim', pair, price: 100, timestamp: 0 }) };
    const http = new HttpOracleFeed('cg', okFetch({ ethereum: { usd: 101 } }));
    const oracle = new PriceOracle([sim, http], 60_000, () => 0);
    await oracle.refreshAsync(['ETH/USD']);
    const report = oracle.getRate('ETH', 'USD')!;
    expect(report.feedCount).toBe(2);
    expect(report.sources).toEqual(['cg', 'sim']);
    expect(report.rate).toBe(100.5); // median of [100, 101]
  });

  test('refreshAsync drops a dead HTTP feed without losing the others', async () => {
    const sim: OracleFeed = { name: 'sim', fetchPrice: (pair) => ({ source: 'sim', pair, price: 7, timestamp: 0 }) };
    const dead = new HttpOracleFeed('cg', async () => { throw new Error('down'); });
    const oracle = new PriceOracle([sim, dead], 60_000, () => 0);
    await oracle.refreshAsync(['ETH/USD']);
    const report = oracle.getRate('ETH', 'USD')!;
    expect(report.rate).toBe(7);
    expect(report.sources).toEqual(['sim']); // the dead feed is honestly absent
  });

  test('refresh() (sync path) skips async feeds instead of storing promises', () => {
    const http = new HttpOracleFeed('cg', okFetch({ ethereum: { usd: 5 } }));
    const oracle = new PriceOracle([http], 60_000, () => 0);
    oracle.refresh(['ETH/USD']);
    expect(oracle.getRate('ETH', 'USD')).toBeNull(); // nothing sync-collectable — honest empty
  });

  test('addFeed registers a feed at runtime (the server-boot path)', async () => {
    const oracle = new PriceOracle([], 60_000, () => 0);
    expect(oracle.getRates()).toEqual([]);
    oracle.addFeed(new HttpOracleFeed('cg', okFetch({ ethereum: { usd: 3 } })));
    await oracle.refreshAsync(['ETH/USD']);
    expect(oracle.getRate('ETH', 'USD')!.rate).toBe(3);
    expect(oracle.getRate('ETH', 'USD')!.sources).toEqual(['cg']);
  });

  test('fetchPrices does ONE request for many pairs (rate-limit fix found live)', async () => {
    const calls: string[] = [];
    const feed = new HttpOracleFeed('cg', async (url) => {
      calls.push(url);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          ethereum: { usd: 3000 },
          bitcoin: { usd: 60000 },
          dai: { usd: 1 },
          'usd-coin': { usd: 1 },
          uniswap: { usd: 10 }
        })
      };
    });
    const points = await feed.fetchPrices(['ETH/USD', 'BTC/USD', 'DAI/USD', 'USDC/USD', 'UNI/USD'], 99);
    expect(calls).toHaveLength(1); // the whole point: one request per tick
    expect(calls[0]).toContain('ids=ethereum,bitcoin,dai,usd-coin,uniswap');
    expect(points).toHaveLength(5);
    expect(points.map(p => p.pair).sort()).toEqual(['BTC/USD', 'DAI/USD', 'ETH/USD', 'UNI/USD', 'USDC/USD']);
  });

  test('fetchPrices: pairs the API did not answer are absent, not errors', async () => {
    const feed = new HttpOracleFeed('cg', okFetch({ ethereum: { usd: 3000 } }));
    const points = await feed.fetchPrices(['ETH/USD', 'BTC/USD'], 0);
    expect(points.map(p => p.pair)).toEqual(['ETH/USD']);
  });

  test('refreshAsync prefers the bulk path when a feed provides it', async () => {
    let bulkCalls = 0;
    let singleCalls = 0;
    const bulkFeed: OracleFeed = {
      name: 'bulk',
      fetchPrice: () => { singleCalls++; throw new Error('should not be called when bulk exists'); },
      fetchPrices: async (pairs, now) => { bulkCalls++; return pairs.map(pair => ({ source: 'bulk', pair, price: 42, timestamp: now })); }
    };
    const oracle = new PriceOracle([bulkFeed], 60_000, () => 0);
    await oracle.refreshAsync(['ETH/USD', 'BTC/USD']);
    expect(bulkCalls).toBe(1);
    expect(singleCalls).toBe(0);
    expect(oracle.getRate('ETH', 'USD')!.rate).toBe(42);
    expect(oracle.getRate('BTC', 'USD')!.rate).toBe(42);
  });

  test('a dying bulk feed drops wholesale without killing other feeds', async () => {
    const sim: OracleFeed = { name: 'sim', fetchPrice: (pair) => ({ source: 'sim', pair, price: 7, timestamp: 0 }) };
    const dying: OracleFeed = {
      name: 'dying',
      fetchPrice: () => { throw new Error('nope'); },
      fetchPrices: async () => { throw new Error('bulk request died'); }
    };
    const oracle = new PriceOracle([dying, sim], 60_000, () => 0);
    await oracle.refreshAsync(['ETH/USD']);
    expect(oracle.getRate('ETH', 'USD')!.rate).toBe(7);
    expect(oracle.getRate('ETH', 'USD')!.sources).toEqual(['sim']);
  });

  test('REGRESSION (daemon crash 2026-12-08): sync refresh() never invokes async-marked feeds', () => {
    // The crash: refresh() called the HTTP feed, discarded the promise via
    // `continue`, and the rejected promise (HTTP 429) became an
    // unhandledRejection that killed the Node process. async-marked feeds
    // must not be CALLED AT ALL on the sync path.
    let calls = 0;
    const http: OracleFeed = {
      name: 'http',
      async: true,
      fetchPrice: () => { calls++; return Promise.reject(new Error('HTTP 429')); }
    };
    const oracle = new PriceOracle([http], 60_000, () => 0);
    oracle.refresh(['ETH/USD']);
    expect(calls).toBe(0); // not invoked → no floating rejection possible
    expect(oracle.getRate('ETH', 'USD')).toBeNull();
  });

  test('REGRESSION: an UNMARKED promise-returning feed gets its rejection neutralized', async () => {
    // Belt-and-braces path: a feed that forgot the `async` marker still must
    // not crash the process — refresh() attaches a catch and skips storing.
    const sneaky: OracleFeed = {
      name: 'sneaky',
      fetchPrice: () => Promise.reject(new Error('HTTP 429'))
    };
    const sim: OracleFeed = { name: 'sim', fetchPrice: (pair) => ({ source: 'sim', pair, price: 9, timestamp: 0 }) };
    const oracle = new PriceOracle([sneaky, sim], 60_000, () => 0);
    oracle.refresh(['ETH/USD']);
    expect(oracle.getRate('ETH', 'USD')!.rate).toBe(9);
    expect(oracle.getRate('ETH', 'USD')!.sources).toEqual(['sim']);
    // Give the swallowed rejection a chance to surface if it were unhandled.
    await new Promise(resolve => setImmediate(resolve));
  });
});
