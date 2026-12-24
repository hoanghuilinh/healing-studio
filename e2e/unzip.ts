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

/** The day of each file in it, as it is written there: "2026-07-18 19:42:10". */
export function daysIn(buf: Buffer) {
  const days = new Map<string, string>(), two = (n: number) => String(n).padStart(2, '0');
  for (let at = 0; buf.readUInt32LE(at) === 0x04034b50;) {
    const time = buf.readUInt16LE(at + 10), day = buf.readUInt16LE(at + 12), start = at + 30 + buf.readUInt16LE(at + 26);
    days.set(buf.subarray(at + 30, start).toString(), `${1980 + (day >> 9)}-${two((day >> 5) & 15)}-${two(day & 31)} ${two(time >> 11)}:${two((time >> 5) & 63)}:${two((time & 31) * 2)}`);
    at = start + buf.readUInt16LE(at + 28) + buf.readUInt32LE(at + 18);
  }
  return days;
}
