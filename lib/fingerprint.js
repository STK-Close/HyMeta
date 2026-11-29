// CurseForge's file fingerprint: MurmurHash2 (32-bit, seed 1) over the file's bytes with every tab,
// line feed, carriage return and space left out. The CurseForge app uses it to recognise mod files,
// and the API can look a list of them up. The same function is copied into src/app.html, where it runs
// on the player's own computer; tests/fingerprint.test.js checks the two agree.
function fingerprint(bytes) {
  let len = 0;
  for (let i = 0; i < bytes.length; i++) { const b = bytes[i]; if (b !== 9 && b !== 10 && b !== 13 && b !== 32) len++; }
  const m = 0x5bd1e995;
  let h = (1 ^ len) >>> 0, k = 0, shift = 0;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i]; if (b === 9 || b === 10 || b === 13 || b === 32) continue;
    k |= b << shift; shift += 8;
    if (shift === 32) {
      k = Math.imul(k, m); k ^= k >>> 24; k = Math.imul(k, m);
      h = Math.imul(h, m) ^ k; k = 0; shift = 0;
    }
  }
  if (shift > 0) { h ^= k; h = Math.imul(h, m); }
  h ^= h >>> 13; h = Math.imul(h, m); h ^= h >>> 15;
  return h >>> 0;
}
module.exports = { fingerprint };
