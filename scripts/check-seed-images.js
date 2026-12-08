// Comprobación manual de la red; no forma parte del seed ni de las pruebas offline.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const catalog = require('./data/catalog');
async function main() {
  const hashes = new Set();
  for (const villain of catalog) {
    const response = await fetch(villain.imageUrl, { signal: AbortSignal.timeout(20000) });
    assert.ok(response.ok, `${villain.name}: HTTP ${response.status}`);
    assert.ok(response.headers.get('content-type')?.includes('image/svg+xml'), villain.name);
    const svg = await response.text();
    assert.match(svg, /width="512"/);
    assert.match(svg, /height="512"/);
    const hash = createHash('sha256').update(svg).digest('hex');
    assert.ok(!hashes.has(hash), `Retrato duplicado: ${villain.name}`);
    hashes.add(hash);
    console.log(`OK · 512×512 · ${villain.name}`);
  }
  console.log(`${hashes.size} retratos accesibles y distintos.`);
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
