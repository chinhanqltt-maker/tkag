/**
 * Pure-JS SHA-256 + Authenticated Salted Stream Cipher for CCCD/CMND protection.
 * Works identically in Node.js, HTTPS, localhost, and insecure LAN HTTP contexts.
 */

const ADMIN_PASSWORD_HASH = '347c601ecf11c8d94235f97d89dd8d7efe5c87b4febe4c4ff4e6f5ed0def5c27';
const LOCAL_OBFUSCATION_KEY = 'TKAG_LOCAL_UPLOAD_SHIELD_V1';

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

export function sha256Bytes(data: Uint8Array): Uint8Array {
  const len = data.length;
  const bitLenHi = Math.floor((len * 8) / 0x100000000);
  const bitLenLo = (len * 8) >>> 0;

  const paddedLen = Math.ceil((len + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data);
  padded[len] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, bitLenHi, false);
  view.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return out;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const len = Math.floor(clean.length / 2);
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return bytes;
}

export function sha256Hex(input: string): string {
  return bytesToHex(sha256Bytes(textEncoder.encode(input)));
}

/**
 * Verifies the admin password using salted SHA-256 without storing the plaintext password in client source.
 */
export function verifyAdminPassword(password: string): boolean {
  if (!password) return false;
  return sha256Hex(`TKAG_ADMIN_AUTH_V1:${password}`) === ADMIN_PASSWORD_HASH;
}

/**
 * Deterministic one-way blind index hash for CCCD exact search and duplicate detection.
 */
export function hashCccd(cccd: string | undefined | null): string {
  const clean = String(cccd || '').replace(/\s+/g, '').trim();
  if (!clean) return '';
  return sha256Hex(`TKAG_QLTT_CCCD_INDEX_V1:${clean}`).slice(0, 32);
}

function deriveStreamKey(secret: string, saltHex: string, rounds = 16): Uint8Array {
  let buf: Uint8Array = textEncoder.encode(`${secret}:ENC1:${saltHex}`);
  for (let i = 0; i < rounds; i++) {
    buf = sha256Bytes(buf);
  }
  return buf;
}

function generateSaltHex(): string {
  const arr = new Uint8Array(4);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < 4; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return bytesToHex(arr);
}

function xorWithKeystream(inputBytes: Uint8Array, key: Uint8Array, saltHex: string): Uint8Array {
  const out = new Uint8Array(inputBytes.length);
  let blockIndex = 0;
  let keyBlock: Uint8Array = new Uint8Array(0);
  const keyHex = bytesToHex(key);

  for (let i = 0; i < inputBytes.length; i++) {
    if (i % 32 === 0) {
      keyBlock = sha256Bytes(textEncoder.encode(`${keyHex}:CTR:${saltHex}:${blockIndex++}`));
    }
    out[i] = inputBytes[i] ^ keyBlock[i % 32];
  }
  return out;
}

/**
 * Encrypts a plaintext CCCD with the admin password into `ENC1:<salt>:<cipher>:<mac>`.
 */
export function encryptCccd(plainCccd: string, adminPassword: string): string {
  const clean = String(plainCccd || '').trim();
  if (!clean) return '';
  if (clean.startsWith('ENC1:')) return clean;

  const saltHex = generateSaltHex();
  const key = deriveStreamKey(adminPassword, saltHex);
  const plainBytes = textEncoder.encode(clean);
  const cipherBytes = xorWithKeystream(plainBytes, key, saltHex);
  const cipherHex = bytesToHex(cipherBytes);
  const macHex = sha256Hex(`${bytesToHex(key)}:MAC:${saltHex}:${cipherHex}`).slice(0, 16);

  return `ENC1:${saltHex}:${cipherHex}:${macHex}`;
}

/**
 * Obfuscates CCCD from client-side Excel uploads when admin password is not currently unlocked.
 * Requires verifyAdminPassword(adminPassword) to reveal via decryptCccd.
 */
export function obfuscateLocalCccd(plainCccd: string): string {
  const clean = String(plainCccd || '').trim();
  if (!clean) return '';
  if (clean.startsWith('ENC1:') || clean.startsWith('ENC0:')) return clean;

  const saltHex = generateSaltHex();
  const key = deriveStreamKey(LOCAL_OBFUSCATION_KEY, saltHex, 2);
  const plainBytes = textEncoder.encode(clean);
  const cipherBytes = xorWithKeystream(plainBytes, key, saltHex);
  const cipherHex = bytesToHex(cipherBytes);
  const macHex = sha256Hex(`${bytesToHex(key)}:MAC:${saltHex}:${cipherHex}`).slice(0, 16);

  return `ENC0:${saltHex}:${cipherHex}:${macHex}`;
}

/**
 * Decrypts `ENC1:...` or `ENC0:...` (or legacy plaintext) ONLY when adminPassword is verified.
 */
export function decryptCccd(encryptedValue: string | undefined | null, adminPassword: string | null): string {
  const val = String(encryptedValue || '').trim();
  if (!val) return '';
  if (!adminPassword || !verifyAdminPassword(adminPassword)) return '';

  if (val.startsWith('ENC1:')) {
    const parts = val.split(':');
    if (parts.length !== 4) return '';
    const [, saltHex, cipherHex, macHex] = parts;
    const key = deriveStreamKey(adminPassword, saltHex);
    const expectedMac = sha256Hex(`${bytesToHex(key)}:MAC:${saltHex}:${cipherHex}`).slice(0, 16);
    if (macHex !== expectedMac) return '';
    const plainBytes = xorWithKeystream(hexToBytes(cipherHex), key, saltHex);
    return textDecoder.decode(plainBytes);
  }

  if (val.startsWith('ENC0:')) {
    const parts = val.split(':');
    if (parts.length !== 4) return '';
    const [, saltHex, cipherHex, macHex] = parts;
    const key = deriveStreamKey(LOCAL_OBFUSCATION_KEY, saltHex, 2);
    const expectedMac = sha256Hex(`${bytesToHex(key)}:MAC:${saltHex}:${cipherHex}`).slice(0, 16);
    if (macHex !== expectedMac) return '';
    const plainBytes = xorWithKeystream(hexToBytes(cipherHex), key, saltHex);
    return textDecoder.decode(plainBytes);
  }

  // Legacy plaintext fallback (only returned after verifyAdminPassword succeeded)
  return val;
}
