/** Files in a stored (uncompressed) ZIP, by path. */
export function unzip(buf: Buffer) {
  const files = new Map<string, Buffer>();
  let at = 0;
  while (buf.readUInt32LE(at) === 0x04034b50) {
    const size = buf.readUInt32LE(at + 18), nameLen = buf.readUInt16LE(at + 26), extra = buf.readUInt16LE(at + 28);
    const name = buf.subarray(at + 30, at + 30 + nameLen).toString();
    const start = at + 30 + nameLen + extra;
    files.set(name, buf.subarray(start, start + size));
    at = start + size;
  }
  return files;
}
