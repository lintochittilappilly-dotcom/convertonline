import { deflateRawSync, inflateRawSync } from "node:zlib";
import { MAX_UNPACKED, tooLarge } from "../limits";

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export type ZipEntry = { name: string; data: Uint8Array; store?: boolean };

const SIG_EOCD = 0x06054b50;
const SIG_CENTRAL = 0x02014b50;
const SIG_LOCAL = 0x04034b50;

export function readZip(input: Uint8Array): ZipEntry[] {
  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  let eocd = -1;
  const floor = Math.max(0, input.length - 22 - 0xffff);
  for (let i = input.length - 22; i >= floor; i -= 1) {
    if (view.getUint32(i, true) === SIG_EOCD) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Not a ZIP archive");

  const count = view.getUint16(eocd + 10, true);
  let cursor = view.getUint32(eocd + 16, true);
  const entries: ZipEntry[] = [];
  const decoder = new TextDecoder();

  if (declaredSize(view, input, cursor, count) > MAX_UNPACKED) throw tooLarge();
  let unpacked = 0;

  for (let index = 0; index < count; index += 1) {
    if (cursor + 46 > input.length || view.getUint32(cursor, true) !== SIG_CENTRAL) break;
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(input.subarray(cursor + 46, cursor + 46 + nameLength));

    if (view.getUint32(localOffset, true) === SIG_LOCAL) {
      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const start = localOffset + 30 + localNameLength + localExtraLength;
      const raw = input.subarray(start, start + compressedSize);
      // The remaining budget also caps an entry that lies about its size.
      const data = method === 0 ? new Uint8Array(raw) : inflate(raw, MAX_UNPACKED - unpacked);
      unpacked += data.length;
      if (!name.endsWith("/")) entries.push({ name, data });
    }

    cursor += 46 + nameLength + extraLength + commentLength;
  }

  return entries;
}

/**
 * The total size the central directory claims, read before anything is
 * inflated. ZIP64 keeps the real size in an extra field, so those entries are
 * left to the per-entry cap instead of being guessed at.
 */
function declaredSize(view: DataView, input: Uint8Array, start: number, count: number): number {
  let total = 0;
  let at = start;
  for (let index = 0; index < count; index += 1) {
    if (at + 46 > input.length || view.getUint32(at, true) !== SIG_CENTRAL) break;
    const size = view.getUint32(at + 24, true);
    if (size === 0xffffffff) return 0;
    total += size;
    at +=
      46 +
      view.getUint16(at + 28, true) +
      view.getUint16(at + 30, true) +
      view.getUint16(at + 32, true);
  }
  return total;
}

/** Inflate one entry, turning zlib's size refusal into the archive message. */
function inflate(raw: Uint8Array, limit: number): Uint8Array {
  try {
    return new Uint8Array(inflateRawSync(raw, { maxOutputLength: Math.max(1, limit) }));
  } catch (error) {
    if (error instanceof RangeError) throw tooLarge();
    throw error;
  }
}

export function writeZip(entries: ZipEntry[], level = 6): Uint8Array {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const raw = entry.data;
    const deflated = entry.store ? raw : deflateRawSync(raw, { level });
    const useDeflate = !entry.store && deflated.length < raw.length;
    const body = useDeflate ? deflated : raw;
    const checksum = crc32(raw);

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, SIG_LOCAL, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, useDeflate ? 8 : 0, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, body.length, true);
    lv.setUint32(22, raw.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);

    const dir = new Uint8Array(46 + nameBytes.length);
    const dv = new DataView(dir.buffer);
    dv.setUint32(0, SIG_CENTRAL, true);
    dv.setUint16(4, 20, true);
    dv.setUint16(6, 20, true);
    dv.setUint16(8, 0x0800, true);
    dv.setUint16(10, useDeflate ? 8 : 0, true);
    dv.setUint32(16, checksum, true);
    dv.setUint32(20, body.length, true);
    dv.setUint32(24, raw.length, true);
    dv.setUint16(28, nameBytes.length, true);
    dv.setUint32(42, offset, true);
    dir.set(nameBytes, 46);

    parts.push(local, body);
    central.push(dir);
    offset += local.length + body.length;
  }

  const centralSize = central.reduce((total, part) => total + part.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, SIG_EOCD, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  const total = offset + centralSize + eocd.length;
  const out = new Uint8Array(total);
  let cursor = 0;
  for (const part of [...parts, ...central, eocd]) {
    out.set(part, cursor);
    cursor += part.length;
  }
  return out;
}
