// SHA-256 as in FIPS 180-4, written out because the built-in one of the browser answers only later, not at once.
const primes = (() => { const out = []; for (let n = 2; out.length < 64; n++) if (out.every((p) => n % p)) out.push(n); return out; })();
const rootBits = (n, power) => { const r = n ** (1 / power); return ((r - Math.floor(r)) * 2 ** 32) >>> 0; };
const ROUND_KEYS = primes.map((p) => rootBits(p, 3)), START_VALUES = primes.slice(0, 8).map((p) => rootBits(p, 2));
const turn = (x, n) => (x >>> n) | (x << (32 - n));

export function sha256(text) {
  const bytes = new TextEncoder().encode(text), size = Math.ceil((bytes.length + 9) / 64) * 64;
  const block = new Uint8Array(size), view = new DataView(block.buffer), h = [...START_VALUES], w = new Int32Array(64);
  block.set(bytes); block[bytes.length] = 0x80;
  view.setUint32(size - 8, Math.floor(bytes.length / 2 ** 29)); view.setUint32(size - 4, (bytes.length * 8) >>> 0);
  for (let at = 0; at < size; at += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getInt32(at + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2];
      w[i] = w[i - 16] + (turn(a, 7) ^ turn(a, 18) ^ (a >>> 3)) + w[i - 7] + (turn(b, 17) ^ turn(b, 19) ^ (b >>> 10));
    }
    let [a, b, c, d, e, f, g, k] = h;
    for (let i = 0; i < 64; i++) {
      const x = (k + (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) + ((e & f) ^ (~e & g)) + ROUND_KEYS[i] + w[i]) | 0;
      const y = ((turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      k = g; g = f; f = e; e = (d + x) | 0; d = c; c = b; b = a; a = (x + y) | 0;
    }
    [a, b, c, d, e, f, g, k].forEach((v, i) => { h[i] = (h[i] + v) | 0; });
  }
  return h.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
}
