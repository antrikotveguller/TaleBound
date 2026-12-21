// Standard FIPS 180-4 SHA-256 constants for incremental fallback when crypto.subtle is unavailable
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const HASH_CHUNK_BYTES = 256 * 1024;

export class IncrementalSha256 {
  private readonly h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  private readonly w = new Uint32Array(64);
  private readonly block = new Uint8Array(64);
  private blockLen = 0;
  private totalBytes = 0;

  private processBlock(chunk: Uint8Array, offset: number): void {
    const w = this.w;
    for (let i = 0; i < 16; i += 1) {
      const idx = offset + i * 4;
      w[i] =
        ((chunk[idx] << 24) |
          (chunk[idx + 1] << 16) |
          (chunk[idx + 2] << 8) |
          chunk[idx + 3]) >>>
        0;
    }
    for (let i = 16; i < 64; i += 1) {
      const v15 = w[i - 15];
      const v2 = w[i - 2];
      const s0 = ((v15 >>> 7) | (v15 << 25)) ^ ((v15 >>> 18) | (v15 << 14)) ^ (v15 >>> 3);
      const s1 = ((v2 >>> 17) | (v2 << 15)) ^ ((v2 >>> 19) | (v2 << 13)) ^ (v2 >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    const h = this.h;
    let a = h[0];
    let b = h[1];
    let c = h[2];
    let d = h[3];
    let e = h[4];
    let f = h[5];
    let g = h[6];
    let hh = h[7];

    for (let i = 0; i < 64; i += 1) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }

  update(bytes: Uint8Array): void {
    let pos = 0;
    const len = bytes.length;
    this.totalBytes += len;

    if (this.blockLen > 0) {
      const needed = 64 - this.blockLen;
      if (len < needed) {
        this.block.set(bytes, this.blockLen);
        this.blockLen += len;
        return;
      }
      this.block.set(bytes.subarray(0, needed), this.blockLen);
      this.processBlock(this.block, 0);
      this.blockLen = 0;
      pos = needed;
    }

    while (pos + 64 <= len) {
      this.processBlock(bytes, pos);
      pos += 64;
    }

    if (pos < len) {
      const rem = len - pos;
      this.block.set(bytes.subarray(pos), 0);
      this.blockLen = rem;
    }
  }

  digestHex(): string {
    const bitLen = this.totalBytes * 8;
    const highBits = Math.floor(bitLen / 0x100000000) >>> 0;
    const lowBits = bitLen >>> 0;

    const pad = new Uint8Array(this.blockLen < 56 ? 64 : 128);
    pad.set(this.block.subarray(0, this.blockLen), 0);
    pad[this.blockLen] = 0x80;

    const lenOffset = pad.length - 8;
    pad[lenOffset] = (highBits >>> 24) & 0xff;
    pad[lenOffset + 1] = (highBits >>> 16) & 0xff;
    pad[lenOffset + 2] = (highBits >>> 8) & 0xff;
    pad[lenOffset + 3] = highBits & 0xff;
    pad[lenOffset + 4] = (lowBits >>> 24) & 0xff;
    pad[lenOffset + 5] = (lowBits >>> 16) & 0xff;
    pad[lenOffset + 6] = (lowBits >>> 8) & 0xff;
    pad[lenOffset + 7] = lowBits & 0xff;

    for (let offset = 0; offset < pad.length; offset += 64) {
      this.processBlock(pad, offset);
    }

    return Array.from(this.h)
      .map((word) => word.toString(16).padStart(8, '0'))
      .join('');
  }
}

export function computePureJsSha256FromBytes(bytes: Uint8Array): string {
  const hasher = new IncrementalSha256();
  hasher.update(bytes);
  return hasher.digestHex();
}

export async function computePureJsSha256FromBlob(blob: Blob): Promise<string> {
  const hasher = new IncrementalSha256();
  for (let offset = 0; offset < blob.size; offset += HASH_CHUNK_BYTES) {
    const slice = blob.slice(offset, Math.min(blob.size, offset + HASH_CHUNK_BYTES));
    const buffer = await slice.arrayBuffer();
    hasher.update(new Uint8Array(buffer));
  }
  return hasher.digestHex();
}
