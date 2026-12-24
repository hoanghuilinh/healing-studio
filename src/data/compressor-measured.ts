// What the pages under /tools/image-compressor say in numbers. All of it was measured (docs/nhat-ky.md says how), on 137 photos that come with Linux desktops,
// scaled down in a clean way. KB are 1,000 bytes. Measure again when what writes the files changes.

/** How large photos of a width come out with "Looks the same", as if each were 3 to 2: of ten photos, one stays under `simple`, five under `half`, nine under `busy`. */
export const KB_BY_WIDTH: { width: number; simple: number; half: number; busy: number }[] = [
  { width: 320, simple: 6, half: 13, busy: 21 },
  { width: 640, simple: 15, half: 39, busy: 75 },
  { width: 800, simple: 21, half: 56, busy: 112 },
  { width: 1200, simple: 40, half: 107, busy: 236 },
  { width: 1600, simple: 62, half: 172, busy: 397 },
  { width: 1920, simple: 83, half: 229, busy: 546 },
  { width: 2560, simple: 129, half: 335, busy: 957 },
];
/** About how many KB a photo of 3 to 2 takes at any width: of ten, five take less. Between two that were measured, and beyond them, along the line through both. */
export function kbAt(width: number): number {
  const i = Math.max(1, KB_BY_WIDTH.findIndex((r) => r.width >= width)), b = KB_BY_WIDTH[width > KB_BY_WIDTH[KB_BY_WIDTH.length - 1].width ? KB_BY_WIDTH.length - 1 : i], a = KB_BY_WIDTH[KB_BY_WIDTH.indexOf(b) - 1];
  return a.half * (width / a.width) ** (Math.log(b.half / a.half) / Math.log(b.width / a.width));
}

/** How wide a photo of 3 to 2 can be and still fit: `busy` for nine of ten photos, `half` for five. `same`: at "Looks the same"; `less`: at "Smaller". */
export const WIDTH_BY_KB: { kb: number; same: { busy: number; half: number }; less: { busy: number; half: number } }[] = [
  { kb: 20, same: { busy: 310, half: 420 }, less: { busy: 410, half: 570 } },
  { kb: 50, same: { busy: 510, half: 740 }, less: { busy: 680, half: 1000 } },
  { kb: 100, same: { busy: 750, half: 1160 }, less: { busy: 980, half: 1620 } },
  { kb: 200, same: { busy: 1090, half: 1710 }, less: { busy: 1460, half: 2330 } },
  { kb: 500, same: { busy: 1800, half: 3230 }, less: { busy: 2360, half: 4470 } },
];
