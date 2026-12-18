const assert = require('assert');
const store = require('../src/data/store');
const CrawlerPool = require('../src/core/crawler-pool');
const pool = new CrawlerPool();

console.log('[CI] Running CSV DDE Formula Injection test...');
const csv = store.exportToCsv([{ id: 't1', businessName: '=cmd|A0', primaryEmail: 'a@example.com' }]);
assert(csv.includes("'=cmd"), 'Must neutralize = formula with single quote');

console.log('[CI] Running SSRF protection test...');
assert.strictEqual(pool.enqueueWebsiteCrawl('T', 'http://127.0.0.1'), false, 'Must block 127.0.0.1');
assert.strictEqual(pool.enqueueWebsiteCrawl('T', 'http://169.254.169.254'), false, 'Must block metadata IP');
assert.strictEqual(pool.enqueueWebsiteCrawl('T', 'file:///etc/passwd'), false, 'Must block file:// protocol');
assert.strictEqual(pool.enqueueWebsiteCrawl('T', 'https://example.com'), true, 'Must allow public domain');

assert.strictEqual(CrawlerPool.isPrivateIpLiteral('https://fcbarcelona.com'), false, 'Must not mistake fc* hostnames for IPv6');
assert.strictEqual(CrawlerPool.isPrivateIpLiteral('http://[fd00::1]'), true, 'Must block IPv6 unique-local');
for (const address of ['127.0.0.1', '10.1.2.3', '100.64.0.1', '::1', '::', '::ffff:127.0.0.1', '::ffff:c0a8:101', '::7f00:1', '64:ff9b::7f00:1', 'fd00::1', 'fe80::1', 'not-an-ip']) {
  assert.strictEqual(CrawlerPool.isPrivateAddress(address), true, 'Must block resolved address ' + address);
}
assert.strictEqual(CrawlerPool.isPrivateIpLiteral('http://[::ffff:127.0.0.1]'), true, 'Must block IPv4-mapped loopback literal');
assert.strictEqual(CrawlerPool.isPrivateAddress('93.184.216.34'), false, 'Must allow a public IPv4 address');
assert.strictEqual(CrawlerPool.isPrivateAddress('2606:2800:220:1::1'), false, 'Must allow a public IPv6 address');
CrawlerPool.safeLookup('localhost', {}, (err) => {
  assert(err && /SSRF blocked/.test(err.message), 'Must block hostnames that resolve to loopback');
  console.log('[CI] All sanity checks passed cleanly.');
  process.exit(0);
});
