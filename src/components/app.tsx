import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useTheme } from '@/lib/theme';
import { writeStored } from '@/lib/storage';
import { useKeptDraft } from '@/state/kept';
import { Brand } from './tool-poster';
import type { GalleryItem } from '@/data/gallery';
import { PALETTES, colourName } from '@/data/palettes';
import { STYLES, styleById, type StyleId } from '@/data/styles';
import { toCss } from '@/engine/css';
import { toHtml, toJson, toReact, toSvg } from '@/engine/code-export';
import { isProStyle, loadProPaint } from '@/engine/pro/load';
import { drawThumbs } from '@/engine/thumbs';
import { renderThumb, renderToBlob, videoFormat, type ImageType } from '@/engine/renderer';
import {
  DRAFT_KEY, addColour, decodeShare, defaultDesign, encodeShare, fromKasanePalette, fromMeltPalette, fromPalette, fromRangPalette, isDesign, loadDraft, loadSaved, paramsOf,
  finishOf, removeColour, resetLayout, resetParams, shuffle, storeSaved, type Colour, type Design, type SavedItem,
} from '@/state/design';
import { NO_ROOM, OTHER_TAB, isTyping, isWork } from '@/state/draft';
import { same, useUndoable } from '@/state/history';
import { designFor, isStyleId } from '@/lib/design-for';
import { exportGradientVideo, type VideoFormat } from '@/lib/motion/export';
import { REPORT_URL } from '@/lib/site';
import { addRecent, loadRecent } from '@/state/recent';
import { btn, btnPrimary, focusRing, iconBtn } from '@/lib/ui';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Toaster } from '@/components/ui/sonner';
import { ColorPicker } from './color-picker';
import { ExportDialog, IMAGE_SIZES, type CodeKind, type ExportSize, type ImageFormat, type VideoSize } from './export-dialog';
import { Icon } from './icon';
import { AdjustSection, ColoursSection, EffectsSection } from './inspector';
import { Stage, type Ratio, type StageHandle } from './stage';
import { StylePanel } from './style-panel';
import { RangPanel } from './rang-panel';
import { MeltPanel } from './melt-panel';
import { KasanePanel } from './kasane-panel';
import { FinishSection } from './finish-section';
import { KASANE_PALETTES, type KasaneParams } from '@/engine/pro/kasane';
import { MELT_PALETTES, type MeltParams } from '@/engine/pro/melt';
import { RANG_PALETTES, type RangParams } from '@/engine/pro/rang';
import { GalleryView, LATEST_VERSION, NewsList, PaletteView, SavedList } from './views';
import { CommandPalette, type Command } from './command-palette';
import { GALLERY } from '@/data/gallery';

const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const MOD = IS_MAC ? '⌘' : 'Ctrl+';
const UNDO_KEY = `${MOD}Z`;
const REDO_KEY = IS_MAC ? '⌘⇧Z' : 'Ctrl+Y';
const COPY_KEY = `${MOD}C`;
const SHORTCUTS: [string, string][] = [
  [UNDO_KEY, 'Undo'],
  [REDO_KEY, 'Redo'],
  [COPY_KEY, 'Copy the image (size last copied in Export)'],
  ['Space', 'Play or pause the motion'],
  ['Arrow keys', 'Nudge the focused ring, stop or slider'],
  ['Shift + arrow keys', 'Nudge further'],
  [`${MOD}K`, 'Search styles, palettes and actions'],
  ['?', 'Show these shortcuts'],
];
const canCopyImage = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;
/** WebCodecs makes MP4 and WebM frame by frame; browsers without it record one format in real time. */
const CAN_ENCODE = typeof VideoEncoder !== 'undefined';
const RECORDS = videoFormat()?.ext as VideoFormat | undefined;
const VIDEO_FORMATS: VideoFormat[] = CAN_ENCODE ? ['mp4', 'webm'] : RECORDS ? [RECORDS] : [];

// No side effects here: React may call it twice in development. The address is
// tidied up after mount (see the effect in App).
function initialDesign(): Design {
  // Links from the style pages: /?style=aurora&palette=electric
  const q = new URLSearchParams(location.search);
  const style = q.get('style');
  if (isStyleId(style)) {
    const d = designFor(style, q.get('palette') ?? undefined);
    // Style pages link a softened example with &soften=; finishOf keeps it in range.
    const soften = Number(q.get('soften'));
    return soften > 0 && isProStyle(style) ? { ...d, finish: finishOf({ finish: { soften } }) } : d;
  }
  const m = location.hash.match(/^#d=(.+)$/);
  const shared = m ? decodeShare(m[1]) : null;
  return shared ?? loadDraft() ?? defaultDesign();
}

type View = 'studio' | 'gallery' | 'palettes';
const VIEWS: View[] = ['studio', 'gallery', 'palettes'];
const NAV: { id: View; label: string }[] = [
  { id: 'studio', label: 'Studio' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'palettes', label: 'Palettes' },
];
const viewFromHash = (): View => {
  const h = location.hash.replace('#', '') as View;
  return VIEWS.includes(h) ? h : 'studio';
};
// Saved and What's new used to be pages; old links open the drawer or popover instead.
const openFromHash = (name: 'saved' | 'news') => location.hash === `#${name}`;
const NEWS_KEY = 'gs-news-seen-v1';

/** Phone layout shows one panel at a time under the canvas; desktop shows all three columns. */
type Panel = 'style' | 'colours' | 'adjust';
const PANELS: { id: Panel; label: string }[] = [
  { id: 'style', label: 'Style' },
  { id: 'colours', label: 'Colours' },
  { id: 'adjust', label: 'Adjust' },
];

/* ---------- canvas bar: shape and speed ---------- */

const RATIOS: { id: string; label: string; ratio: Ratio }[] = [
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
  { id: 'free', label: 'Free', ratio: null },
];
const RATIO_KEY = 'gs-ratio-v1';
const loadRatio = () => {
  try {
    const v = localStorage.getItem(RATIO_KEY);
    return RATIOS.some((r) => r.id === v) ? v! : 'free';
  } catch { return 'free'; }
};

// Playback rate is 0.2 + speed * 2.3 (see Stage), so these land on 0.5x, 1x and 2x.
const SPEEDS = [
  { label: '0.5×', speed: 0.13 },
  { label: '1×', speed: 0.35 },
  { label: '2×', speed: 0.78 },
];
const nearestSpeed = (s: number) => SPEEDS.reduce((a, b) => (Math.abs(b.speed - s) < Math.abs(a.speed - s) ? b : a));

/** The picture of a saved gradient; empty without WebGL. */
async function thumbOf(design: Design): Promise<string> {
  if (isProStyle(design.style)) await loadProPaint().catch(() => {});
  try { return renderThumb(design, 480, 300); } catch { return ''; }
}

export function App() {
  const [design, setDesign, hist] = useUndoable<Design>(initialDesign, loadDraft);
  const [old] = useState(loadDraft); // what was here before a link or a style page
  const [view, setView] = useState<View>(() => viewFromHash());
  const [savedOpen, setSavedOpen] = useState(() => openFromHash('saved'));
  const [newsOpen, setNewsOpen] = useState(() => openFromHash('news'));
  const [newsSeen, setNewsSeen] = useState(() => { try { return localStorage.getItem(NEWS_KEY); } catch { return null; } });
  const [panel, setPanel] = useState<Panel>('style');
  const [saved, setSaved] = useState<SavedItem[]>(loadSaved);
  const [theme, setTheme] = useTheme();
  const [exportOpen, setExportOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const stopVideo = useRef(false);
  const [copySize, setCopySize] = useState<ExportSize>(IMAGE_SIZES[1]);
  const [keysOpen, setKeysOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [ratioId, setRatioId] = useState(loadRatio);
  const [picker, setPicker] = useState<{ index: number; anchor: HTMLElement } | null>(null);
  const [recent, setRecent] = useState<string[]>(loadRecent);
  const stageRef = useRef<StageHandle>(null);

  const style = styleById(design.style);
  const ratio = RATIOS.find((r) => r.id === ratioId)!.ratio;

  // A link or a style page opened over the work of a person: that work goes to Saved, first
  // without its picture, as they may leave at once.
  const keepAside = useCallback((work: Design, name: string, id: string = crypto.randomUUID()): boolean => {
    const now = loadSaved().filter((s) => s.id !== id);
    if (now.some((s) => same(s.design, work))) return true;
    if (!storeSaved([{ id, name: `${name} · ${styleById(work.style).name}`, design: work, thumb: '', savedAt: Date.now() }, ...now])) return false;
    thumbOf(work).then((thumb) => {
      const next = loadSaved().map((s) => (s.id === id ? { ...s, thumb } : s));
      storeSaved(next);
      setSaved(next);
    });
    return true;
  }, []);
  const holdRef = useRef<Design | null>(null);
  /** `next` opens over `work`: says what became of it, after `said`. */
  const openOver = useCallback((work: Design | null, next: Design, said: string) => {
    const mine = !same(work, next) && isWork(DRAFT_KEY, work, next, isDesign) && work;
    const kept = mine && keepAside(mine, 'Before');
    if (mine && !kept) holdRef.current = next;
    const text = [said, mine && (kept ? 'What you had is under Saved.' : NO_ROOM)].filter(Boolean).join(' ');
    if (text) toast(text, kept ? { action: { label: 'Open Saved', onClick: () => setSavedOpen(true) } } : undefined);
  }, [keepAside]);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const shared = location.hash.startsWith('#d=');
    openOver(old, design, !shared ? '' : decodeShare(location.hash.slice(3)) ? 'Opened from a link.' : 'That link could not be read. This is your own work.');
  }, [old, design, openOver]);
  // A link pasted into the same tab does not load the page again.
  useEffect(() => {
    const read = (e: HashChangeEvent) => {
      const { hash } = new URL(e.newURL);
      if (!hash.startsWith('#d=')) return;
      const linked = decodeShare(hash.slice(3));
      history.replaceState(null, '', location.pathname);
      setView('studio');
      if (!linked) { toast('That link could not be read. This is your own work.'); return; }
      openOver(design, linked, 'Opened from a link.');
      setDesign(linked);
    };
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [design, openOver, setDesign]);
  const [slot] = useState(() => crypto.randomUUID());
  useKeptDraft(DRAFT_KEY, design, holdRef, useCallback((mine: Design) => {
    const there = loadDraft();
    if (!there || !isWork(DRAFT_KEY, there, mine, isDesign, false)) return;
    // One entry for the other tab, however often the two take turns.
    toast(`${OTHER_TAB} ${keepAside(there, 'Other tab', slot) ? 'Its version is under Saved.' : 'There is no room to keep its version.'}`);
  }, [keepAside, slot]));
  // The original Rang, Melt and Kasane drawing code stays out of the first load; fetch it once
  // the page is idle, so switching to one of those styles later draws at once.
  useEffect(() => {
    const load = () => { loadProPaint().catch(() => {}); };
    if ('requestIdleCallback' in window) { const id = requestIdleCallback(load, { timeout: 4000 }); return () => cancelIdleCallback(id); }
    const id = setTimeout(load, 2000);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => { try { localStorage.setItem(RATIO_KEY, ratioId); } catch { /* blocked */ } }, [ratioId]);
  useEffect(() => {
    const target = view === 'studio' ? location.pathname + location.search : `#${view}`;
    // Only real page hashes count; #d=, #saved and #news are tidied by the effect below.
    const onPage = /^#(gallery|palettes)$/.test(location.hash);
    if ((view === 'studio' && onPage) || (view !== 'studio' && location.hash !== `#${view}`)) history.pushState(null, '', target);
  }, [view]);
  useEffect(() => {
    const on = () => {
      setView(viewFromHash());
      if (openFromHash('saved')) setSavedOpen(true);
      if (openFromHash('news')) setNewsOpen(true);
    };
    window.addEventListener('popstate', on);
    window.addEventListener('hashchange', on);
    return () => {
      window.removeEventListener('popstate', on);
      window.removeEventListener('hashchange', on);
    };
  }, []);

  const markNewsSeen = () => {
    setNewsSeen(LATEST_VERSION);
    try { localStorage.setItem(NEWS_KEY, LATEST_VERSION); } catch { /* blocked */ }
  };
  // Drop one-off parts of the address once they have been used: ?style= links,
  // #d= share links and the old #saved / #news pages.
  useEffect(() => {
    const keepHash = /^#(gallery|palettes)$/.test(location.hash) ? location.hash : '';
    if (location.search || (location.hash && !keepHash)) history.replaceState(null, '', location.pathname + keepHash);
  }, []);

  /* ---------- style thumbnails, redrawn (debounced) when colours change ---------- */
  const [thumbs, setThumbs] = useState<Partial<Record<StyleId, string>>>({});
  const thumbKey = JSON.stringify([design.colours, design.seed]);
  const firstThumbs = useRef(true);
  useEffect(() => {
    let stale = false;
    // The first set draws at once (the cards are what people see first); later ones wait for
    // a pause in colour edits.
    const t = setTimeout(() => {
      drawThumbs(design, 192, 128, (part) => { if (!stale) setThumbs((cur) => ({ ...cur, ...part })); })
        .then((next) => { if (!stale) setThumbs(next); })
        .catch(() => { /* WebGL unavailable: cards show names only */ });
    }, firstThumbs.current ? 0 : 120);
    firstThumbs.current = false;
    return () => { stale = true; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thumbKey]);

  /* ---------- edits ---------- */
  const update = useCallback((patch: Partial<Design>) => setDesign((d) => ({ ...d, ...patch })), [setDesign]);
  const setColours = useCallback((colours: Colour[]) => setDesign((d) => ({ ...d, colours })), [setDesign]);
  const setParam = (i: number, v: number) =>
    setDesign((d) => {
      const p = [...paramsOf(d)];
      p[i] = v;
      return { ...d, params: { ...d.params, [d.style]: p } };
    });
  // Same colour again (the hex field re-applies on blur): no change, so no extra undo step.
  const setColour = (i: number, hex: string) =>
    setDesign((d) => (d.colours[i]?.hex === hex ? d : { ...d, paletteName: 'Custom', colours: d.colours.map((c, k) => (k === i ? { ...c, hex } : c)) }));
  const pickPreset = (id: string) => {
    const rp = RANG_PALETTES.find((x) => x.id === id);
    if (rp) { setDesign((d) => ({ ...d, ...fromRangPalette(rp) })); return; }
    const kp = KASANE_PALETTES.find((x) => x.id === id);
    if (kp) { setDesign((d) => ({ ...d, ...fromKasanePalette(kp) })); return; }
    const mp = MELT_PALETTES.find((x) => x.id === id);
    if (mp) { setDesign((d) => ({ ...d, ...fromMeltPalette(mp) })); return; }
    const p = PALETTES.find((x) => x.id === id)!;
    setDesign((d) => ({ ...d, ...fromPalette(p), divs: undefined }));
  };
  const setRang = (patch: Partial<RangParams>) => setDesign((d) => ({ ...d, rang: { ...d.rang, ...patch } }));
  const setKasane = (patch: Partial<KasaneParams>) => setDesign((d) => ({ ...d, kasane: { ...d.kasane, ...patch } }));
  const setFinish = (patch: { soften?: number; noise?: number }) => setDesign((d) => ({ ...d, finish: { ...d.finish, ...patch } }));
  const setMelt = (patch: Partial<MeltParams>) => setDesign((d) => ({ ...d, melt: { ...d.melt, ...patch } }));

  // Changes that are easy to make by mistake say so, with a way back.
  const withUndo = (message: string, change: (d: Design) => Design) => {
    setDesign(change);
    toast(message, { action: { label: 'Undo', onClick: () => hist.undo() } });
  };

  const galleryDesign = useCallback((it: GalleryItem): Design => {
    if (it.style === 'rang' || it.style === 'melt' || it.style === 'kasane') return designFor(it.style, it.palette);
    const p = PALETTES.find((x) => x.id === it.palette) ?? PALETTES[0];
    const base = defaultDesign();
    return {
      ...base,
      ...fromPalette(p),
      style: it.style,
      params: it.params ? { [it.style]: it.params } : {},
      seed: it.seed ?? base.seed,
      grain: it.grain ?? base.grain,
      center: it.center ?? base.center,
    };
  }, []);

  /* ---------- colour picker ---------- */
  const editColour = (index: number, anchor: HTMLElement) => {
    if (picker?.index === index) { closePicker(); return; }
    setPicker({ index, anchor });
  };
  const closePicker = () => {
    if (picker) {
      const hex = design.colours[picker.index]?.hex;
      if (hex) setRecent((r) => addRecent(r, hex));
    }
    setPicker(null);
  };
  const pickerColour = picker ? design.colours[picker.index] : undefined;

  /* ---------- actions ---------- */
  const title = design.paletteName === 'Custom' ? 'Custom colours' : design.paletteName;
  const fileBase = `${title.toLowerCase().replace(/\s+/g, '-')}-${design.style}`;

  const canvasPixels = () => {
    const el = stageRef.current?.element();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    return { w: Math.round((el?.clientWidth ?? 1600) * dpr), h: Math.round((el?.clientHeight ?? 1000) * dpr) };
  };
  const pixelsOf = (size: ExportSize) => (size.w ? { w: size.w, h: size.h } : canvasPixels());

  // Paste straight into Figma, Notion, Slides or chat. The ClipboardItem gets a
  // promise so Safari still sees the click as the user gesture while we render.
  const copyImage = async (size: ExportSize) => {
    setCopySize(size);
    const { w, h } = pixelsOf(size);
    setBusy('Rendering…');
    try {
      const png = renderToBlob(design, w, h, stageRef.current?.time() ?? 0);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
      toast(`Image copied (${w}×${h}). Paste it anywhere`);
    } catch {
      toast('Copy failed. Your browser blocked the clipboard.');
    } finally {
      setBusy(null);
    }
  };

  // Failed exports offer a way to tell us, with the reason already in the message.
  const reportAction = { label: 'Report', onClick: () => window.open(REPORT_URL, '_blank', 'noreferrer') };

  const download = (blob: Blob, name: string) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const blobToDataUrl = (b: Blob) => new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

  const exportImage = async (w: number, h: number, type: ImageFormat, name: string, bits: 8 | 16 = 8) => {
    setBusy('Rendering…');
    try {
      if (type === 'image/png' && bits === 16) {
        const { renderPng16 } = await import('@/engine/pro/png16');
        const deep = await renderPng16(design, w, h, stageRef.current?.time() ?? 0);
        if (deep) {
          download(deep, `${name}.png`);
          toast('16-bit PNG downloaded');
          return;
        }
        toast('This browser could not make the 16-bit file, so this one is 8-bit.');
      }
      if (type === 'image/svg+xml') {
        const png = await renderToBlob(design, w, h, stageRef.current?.time() ?? 0, 'image/png');
        download(new Blob([toSvg(await blobToDataUrl(png), w, h, design.paletteName)], { type: 'image/svg+xml' }), `${name}.svg`);
        toast('SVG downloaded');
        return;
      }
      const blob = await renderToBlob(design, w, h, stageRef.current?.time() ?? 0, type);
      const ext = type === 'image/jpeg' ? 'jpg' : type === 'image/webp' ? 'webp' : 'png';
      download(blob, `${name}.${ext}`);
      toast(`${ext.toUpperCase()} downloaded`);
    } catch (e) {
      toast(`Export failed: ${(e as Error).message}`, { action: reportAction });
    } finally {
      setBusy(null);
    }
  };

  /** HTML, React and JSON. The picture in HTML and React is the canvas shape at 1920 pixels on its long side. */
  const exportCode = async (kind: CodeKind, name: string) => {
    setBusy('Rendering…');
    try {
      const link = `${location.origin}${location.pathname}#d=${encodeShare(design)}`;
      if (kind === 'json') {
        download(new Blob([toJson(design, design.paletteName, link)], { type: 'application/json' }), `${name}.json`);
        toast('JSON downloaded');
        return;
      }
      const aspect = stageRef.current?.aspect() ?? 16 / 10;
      const w = aspect >= 1 ? 1920 : Math.round(1920 * aspect), h = aspect >= 1 ? Math.round(1920 / aspect) : 1920;
      const type: ImageType = document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
      const url = await blobToDataUrl(await renderToBlob(design, w, h, stageRef.current?.time() ?? 0, type));
      const text = kind === 'html' ? toHtml(url, design.paletteName, css.css) : toReact(url, design.paletteName, css.css);
      download(new Blob([text], { type: 'text/plain' }), `${name}.${kind === 'html' ? 'html' : 'tsx'}`);
      toast(`${kind === 'html' ? 'HTML' : 'React component'} downloaded`);
    } catch (e) {
      toast(`Export failed: ${(e as Error).message}`, { action: reportAction });
    } finally {
      setBusy(null);
    }
  };

  const exportVideo = async (size: VideoSize, name: string, loop: boolean, format: VideoFormat) => {
    if (busy) return;
    const verb = CAN_ENCODE ? 'Making video' : 'Recording';
    stopVideo.current = false;
    setBusy(`${verb}… 0%`);
    try {
      const { blob, ext } = await exportGradientVideo({ ...design, motion: true }, size, stageRef.current?.time() ?? 0, format, {
        loop, onProgress: (f) => setBusy(`${verb}… ${Math.round(f * 100)}%`), cancelled: () => stopVideo.current,
      });
      download(blob, `${name}.${ext}`);
      toast(`${ext === 'mp4' ? 'MP4' : 'WebM'} video downloaded`);
    } catch (e) {
      if ((e as Error).name === 'AbortError') { toast('Video stopped'); return; }
      toast(`Video failed: ${(e as Error).message}`, { action: reportAction });
    } finally {
      setBusy(null);
    }
  };

  // The dialog is modal, so the design cannot change while it is open.
  const [css, setCss] = useState({ css: '', exact: false });
  const openExport = () => {
    setCss(toCss(design, stageRef.current?.aspect() ?? 16 / 10));
    setExportOpen(true);
  };

  const copy = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(msg);
    } catch {
      toast('Copy failed. Your browser blocked the clipboard.');
    }
  };

  const save = async () => {
    const thumb = await thumbOf(design);
    const item: SavedItem = { id: crypto.randomUUID(), name: `${title} · ${style.name}`, design, thumb, savedAt: Date.now() };
    // Another tab may have saved something since.
    const next = [item, ...loadSaved()];
    if (!storeSaved(next)) { toast('This could not be saved. The storage of your browser is full or turned off.'); return; }
    setSaved(next);
    toast('Saved', { action: { label: 'Open Saved', onClick: () => setSavedOpen(true) } });
  };

  const share = () => copy(`${location.origin}${location.pathname}#d=${encodeShare(design)}`, 'Link copied');

  const fullScreen = () => {
    const el = stageRef.current?.element();
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.().catch(() => toast('Full screen is not available here'));
  };

  // Studio shortcuts. Cmd/Ctrl+C copies the picture when no text is selected, using
  // the size last copied (Cmd/Ctrl+Shift+C opens the browser's inspector).
  // Inside text fields, dialogs and popovers the browser's own shortcuts win.
  const keys = useRef({ copy: copyImage, hist, copySize, update, motion: design.motion });
  useEffect(() => { keys.current = { copy: copyImage, hist, copySize, update, motion: design.motion }; });
  useEffect(() => {
    if (view !== 'studio') return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') return; // handled below
      const t = e.target as HTMLElement | null;
      if (isTyping(t)) return;
      const k = e.key.toLowerCase();
      const mod = e.metaKey || e.ctrlKey;
      const { copy: copyNow, hist: h, copySize: size, update: patch, motion } = keys.current;
      if (!mod && !e.altKey && e.key === '?') { e.preventDefault(); setKeysOpen(true); return; }
      if (!mod && !e.altKey && e.key === ' ' && !t?.closest('button, a')) { e.preventDefault(); patch({ motion: !motion }); return; }
      if (!mod || e.altKey) return;
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); h.undo(); }
      else if ((k === 'z' && e.shiftKey) || (k === 'y' && !e.shiftKey)) { e.preventDefault(); h.redo(); }
      else if (k === 'c' && !e.shiftKey && canCopyImage && !window.getSelection()?.toString()) { e.preventDefault(); copyNow(size); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [view]);

  const navItem = (on: boolean) =>
    `inline-flex h-8 items-center rounded-full px-3.5 text-sm font-medium ${on ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'} ${focusRing}`;

  useEffect(() => {
    const onK = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.key.toLowerCase() !== 'k') return;
      if ((e.target as HTMLElement | null)?.closest('[role=dialog]:not(#cmdk)')) return;
      e.preventDefault();
      setCmdOpen((o) => !o);
    };
    document.addEventListener('keydown', onK);
    return () => document.removeEventListener('keydown', onK);
  }, []);

  /* ---------- Cmd/Ctrl+K entries ---------- */
  const toStudio = (fn: () => void) => () => { setView('studio'); fn(); };
  const inStudio = view === 'studio';
  const commands: Command[] = [
    ...(inStudio ? [
      { id: 'export', group: 'Actions', label: 'Export image, video or CSS', keywords: 'download png jpg webp', icon: 'download' as const, run: openExport },
      { id: 'save', group: 'Actions', label: 'Save this gradient', keywords: 'bookmark', icon: 'bookmark' as const, run: save },
      { id: 'share', group: 'Actions', label: 'Copy share link', keywords: 'url link', icon: 'link' as const, run: share },
      { id: 'play', group: 'Actions', label: design.motion ? 'Pause motion' : 'Play motion', keywords: 'animate move', icon: (design.motion ? 'media-pause' : 'media-play') as 'media-pause' | 'media-play', shortcut: 'Space', run: () => update({ motion: !design.motion }) },
      { id: 'shuffle', group: 'Actions', label: 'Shuffle colours', keywords: 'random', icon: 'shuffle' as const, run: () => withUndo('Shuffled', shuffle) },
      { id: 'tidy', group: 'Actions', label: 'Tidy layout', keywords: 'reset rings', icon: 'magic-wand' as const, run: () => withUndo('Layout tidied', resetLayout) },
    ] : []),
    { id: 'saved', group: 'Actions', label: 'Open Saved', icon: 'bookmark', run: () => setSavedOpen(true) },
    { id: 'theme', group: 'Actions', label: theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme', keywords: 'dark light mode', icon: theme === 'light' ? 'moon' : 'sun', run: () => setTheme(theme === 'light' ? 'dark' : 'light') },
    { id: 'report', group: 'Actions', label: 'Report an issue or suggest an idea', keywords: 'bug feedback github help', icon: 'link', run: () => { window.open(REPORT_URL, '_blank', 'noreferrer'); } },
    { id: 'keys', group: 'Actions', label: 'Keyboard shortcuts', icon: 'keyboard', shortcut: '?', run: () => setKeysOpen(true) },
    { id: 'go-studio', group: 'Go to', label: 'Studio', icon: 'magic-wand', run: () => setView('studio') },
    { id: 'go-gallery', group: 'Go to', label: 'Gallery', icon: 'image', run: () => setView('gallery') },
    { id: 'go-palettes', group: 'Go to', label: 'Palettes', icon: 'copy', run: () => setView('palettes') },
    // A full load on purpose: the style pages are a separate, server-rendered part of the site.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    { id: 'go-styles', group: 'Go to', label: 'All style pages', keywords: 'seo guide', icon: 'link', run: () => { location.href = '/gradients'; } },
    ...STYLES.map((st) => ({ id: `style-${st.id}`, group: 'Styles', label: st.name, keywords: `${st.family} ${st.hint}`, swatch: thumbs[st.id], run: toStudio(() => update({ style: st.id })) })),
    ...PALETTES.map((p) => ({ id: `palette-${p.id}`, group: 'Palettes', label: p.name, keywords: p.colours.map((c) => c.name).join(' '), swatch: p.colours.map((c) => c.hex), run: toStudio(() => pickPreset(p.id)) })),
    ...GALLERY.map((g) => ({ id: `gallery-${g.id}`, group: 'Gallery', label: g.name, keywords: styleById(g.style).name, swatch: PALETTES.find((p) => p.id === g.palette)?.colours.map((c) => c.hex), run: toStudio(() => setDesign(galleryDesign(g))) })),
  ];

  const exportButton = (
    <button className={btnPrimary} onClick={openExport} aria-haspopup="dialog">
      <Icon name="download" /> Export
    </button>
  );

  const speed = nearestSpeed(design.speed);
  const barBtn = 'inline-flex h-7 items-center rounded-full px-2.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white';
  const canvasBar = (
    <div
      className="absolute bottom-3 left-1/2 z-10 flex max-w-[calc(100%-16px)] -translate-x-1/2 items-center gap-1 rounded-full bg-neutral-950/75 p-1 text-white shadow-lg backdrop-blur-md"
      role="toolbar"
      aria-label="Canvas"
    >
      <button
        className={`${barBtn} size-8 justify-center bg-white px-0 text-neutral-950`}
        onClick={() => update({ motion: !design.motion })}
        aria-label={design.motion ? 'Pause motion' : 'Play motion'}
        title={design.motion ? 'Pause (Space)' : 'Play (Space)'}
      >
        <Icon name={design.motion ? 'media-pause' : 'media-play'} />
      </button>
      <button
        className={`${barBtn} bg-white/15 hover:bg-white/25`}
        onClick={() => update({ speed: SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length].speed })}
        aria-label={`Speed ${speed.label}. Change speed`}
        title="Change speed"
      >
        Speed {speed.label}
      </button>
      <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-white/25" />
      <div role="group" aria-label="Canvas shape" className="flex gap-0.5">
        {RATIOS.map((r) => (
          <button
            key={r.id}
            className={`${barBtn} ${ratioId === r.id ? 'bg-white text-neutral-950' : 'hover:bg-white/15'}`}
            onClick={() => setRatioId(r.id)}
            aria-pressed={ratioId === r.id}
          >
            {r.label}
          </button>
        ))}
      </div>
      <button className={`${barBtn} size-8 justify-center px-0 hover:bg-white/15`} onClick={fullScreen} aria-label="Full screen preview" title="Full screen preview">
        <Icon name="expand" />
      </button>
    </div>
  );

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-card px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <Brand as="h1" />
          <Popover open={newsOpen} onOpenChange={(open) => { setNewsOpen(open); if (open) markNewsSeen(); }}>
            <PopoverTrigger
              className={`inline-flex h-7 items-center gap-1.5 rounded-full bg-muted px-2.5 text-xs font-medium text-foreground hover:bg-accent aria-expanded:bg-foreground aria-expanded:text-background ${focusRing}`}
              aria-label={newsSeen === LATEST_VERSION ? "What's new" : "What's new, unread"}
            >
              {newsSeen !== LATEST_VERSION && <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />}
              New
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[min(92vw,380px)] gap-0 rounded-2xl p-0" aria-label="What's new">
              <h2 className="border-b border-border px-4 py-3 text-base font-semibold">What&apos;s new</h2>
              {/* Focusable so keyboard users can scroll the list. */}
              <div className={`max-h-[min(60svh,500px)] overflow-y-auto p-4 ${focusRing} focus-visible:-outline-offset-2`} tabIndex={0} role="region" aria-label="Release notes">
                <NewsList />
              </div>
              <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
                Something not working, or an idea?{' '}
                <a className="font-medium text-foreground underline underline-offset-2" href={REPORT_URL} target="_blank" rel="noreferrer">Report an issue</a>
              </p>
            </PopoverContent>
          </Popover>
        </div>
        <nav aria-label="Main" className="flex gap-0.5 rounded-full bg-muted p-[3px] max-lg:order-last max-lg:w-full">
          {NAV.map((n) => (
            <button key={n.id} className={`${navItem(view === n.id)} max-lg:flex-1 max-lg:justify-center`} onClick={() => setView(n.id)} aria-current={view === n.id ? 'page' : undefined}>
              {n.label}
            </button>
          ))}
        </nav>
        <div className="flex-1" />
        <button
          className={`${btn} text-muted-foreground lg:w-60 max-lg:w-9 max-lg:justify-center max-lg:px-0`}
          onClick={() => setCmdOpen(true)}
          title="Search styles, palettes and actions"
          aria-haspopup="dialog"
          aria-keyshortcuts={IS_MAC ? 'Meta+K' : 'Control+K'}
        >
          <Icon name="search" />
          <span className="flex-1 text-left text-sm font-normal max-lg:sr-only">Search</span>
          <kbd aria-hidden="true" className="rounded-md border border-border bg-card px-1.5 py-0.5 text-xs font-medium max-lg:hidden">{MOD}K</kbd>
        </button>
        <button className={`${btn} max-sm:w-9 max-sm:justify-center max-sm:px-0`} onClick={() => setSavedOpen(true)} aria-haspopup="dialog">
          <Icon name="bookmark" />
          <span className="max-sm:sr-only">Saved</span>
          {saved.length > 0 && <span className="text-xs text-muted-foreground max-sm:sr-only">{saved.length}</span>}
        </button>
        <button
          className={`${btn} w-9 justify-center px-0`}
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
          title={theme === 'light' ? 'Dark theme' : 'Light theme'}
        >
          <Icon name={theme === 'light' ? 'moon' : 'sun'} />
        </button>
        {view === 'studio' && <div className="max-lg:hidden">{exportButton}</div>}
      </header>

      {view === 'gallery' ? (
        <main className="flex-1 overflow-y-auto">
          <GalleryView
            toDesign={galleryDesign}
            onOpen={(it) => { setDesign(galleryDesign(it)); setView('studio'); }}
            onCopyCss={(it) => copy(toCss(galleryDesign(it), 16 / 9).css, `CSS of ${it.name} copied`)}
          />
        </main>
      ) : view === 'palettes' ? (
        <main className="flex-1 overflow-y-auto">
          <PaletteView
            current={design.paletteName}
            onCopy={copy}
            onUse={(p) => { setDesign((d) => ({ ...d, ...fromPalette(p) })); setView('studio'); toast(`${p.name} in use`, { action: { label: 'Undo', onClick: () => hist.undo() } }); }}
          />
        </main>
      ) : (
        <main className="flex flex-1 flex-col pb-20 lg:grid lg:min-h-0 lg:grid-cols-[264px_minmax(0,1fr)_320px] lg:grid-rows-[minmax(0,1fr)] lg:pb-0">
          {/* Canvas column. On phones it sticks to the top so the picture stays in view while editing. */}
          <section
            aria-label="Canvas"
            className="z-20 flex flex-col gap-3 bg-background p-3 max-lg:sticky max-lg:top-0 max-lg:h-[46svh] lg:col-start-2 lg:row-start-1 lg:px-5 lg:py-4"
          >
            <div className="flex items-center gap-2 max-lg:order-last">
              <p className="bar-title flex min-w-0 flex-1 items-baseline gap-2">
                <strong className="truncate text-base font-semibold tracking-tight lg:text-lg">{title}</strong>
                <span className="truncate text-[13px] text-muted-foreground">{style.name} · {design.colours.length} colours</span>
              </p>
              <button className={iconBtn} onClick={hist.undo} disabled={!hist.canUndo} aria-label={`Undo (${UNDO_KEY})`} title={`Undo (${UNDO_KEY})`}>
                <Icon name="undo" />
              </button>
              <button className={iconBtn} onClick={hist.redo} disabled={!hist.canRedo} aria-label={`Redo (${REDO_KEY})`} title={`Redo (${REDO_KEY})`}>
                <Icon name="redo" />
              </button>
              <button className={`${iconBtn} max-lg:hidden`} onClick={() => setKeysOpen(true)} aria-label="Keyboard shortcuts (?)" title="Keyboard shortcuts (?)">
                <Icon name="keyboard" />
              </button>
              <div className="flex gap-2 max-lg:hidden">
                {/* Icon only from 1024 to 1279px, where the title needs the room. */}
                <button className={`${btn} max-xl:w-9 max-xl:justify-center max-xl:px-0`} onClick={save} title="Save"><Icon name="bookmark" /><span className="max-xl:sr-only">Save</span></button>
                <button className={`${btn} max-xl:w-9 max-xl:justify-center max-xl:px-0`} onClick={share} title="Share"><Icon name="link" /><span className="max-xl:sr-only">Share</span></button>
              </div>
            </div>
            <Stage
              ref={stageRef}
              design={design}
              ratio={ratio}
              onColours={setColours}
              onCenter={(center) => update({ center })}
              onDivs={(divs) => update({ divs })}
              onEditColour={editColour}
              overlay={canvasBar}
            />
          </section>

          <div className="sticky top-[46svh] z-20 flex gap-1 border-y border-border bg-background px-3 py-2.5 lg:hidden" role="group" aria-label="Panels">
            {PANELS.map((p) => (
              <button
                key={p.id}
                className={`h-9 flex-1 rounded-full text-sm font-medium ${panel === p.id ? 'bg-foreground text-background' : 'bg-muted text-foreground'} ${focusRing}`}
                onClick={() => setPanel(p.id)}
                aria-pressed={panel === p.id}
              >
                {p.label}
              </button>
            ))}
          </div>

          <aside
            aria-label="Styles"
            className={`bg-card p-4 lg:col-start-1 lg:row-start-1 lg:overflow-y-auto lg:border-r lg:border-border ${panel === 'style' ? '' : 'max-lg:hidden'}`}
          >
            <StylePanel design={design} value={design.style} thumbs={thumbs} onPick={(id) => update({ style: id })} />
          </aside>

          {/* On phones the Colours and Adjust tabs hide the other one with display: none. Base UI
              measures a slider thumb when it mounts and keeps it hidden when that gives no size, so
              the inspector mounts afresh for each tab: its sliders then measure while visible. */}
          <aside
            key={panel === 'style' ? 'colours' : panel}
            aria-label="Inspector"
            className={`bg-card lg:col-start-3 lg:row-start-1 lg:overflow-y-auto lg:border-l lg:border-border ${panel === 'style' ? 'max-lg:hidden' : ''}`}
          >
            <ColoursSection
              design={design}
              className={panel === 'colours' ? '' : 'max-lg:hidden'}
              editing={picker?.index ?? null}
              onEdit={editColour}
              onAdd={() => setDesign(addColour)}
              onRemove={(i) => withUndo(`${colourName(design.colours[i].hex) ?? 'Colour'} removed`, (d) => removeColour(d, i))}
              onPreset={pickPreset}
              onShuffle={() => withUndo('Shuffled', shuffle)}
              onTidy={() => withUndo('Layout tidied', resetLayout)}
            />
            {design.style === 'kasane' ? (
              <KasanePanel design={design} className={panel === 'adjust' ? '' : 'max-lg:hidden'} onKasane={setKasane} onReset={() => withUndo('Sliders reset', resetParams)} />
            ) : design.style === 'melt' ? (
              <MeltPanel design={design} className={panel === 'adjust' ? '' : 'max-lg:hidden'} onMelt={setMelt} onReset={() => withUndo('Sliders reset', resetParams)} />
            ) : design.style === 'rang' ? (
              <RangPanel design={design} className={panel === 'adjust' ? '' : 'max-lg:hidden'} onRang={setRang} onReset={() => withUndo('Sliders reset', resetParams)} />
            ) : (
              <AdjustSection
                design={design}
                className={panel === 'adjust' ? '' : 'max-lg:hidden'}
                onParam={setParam}
                onChange={update}
                onResetParams={() => withUndo('Sliders reset', resetParams)}
              />
            )}
            {/* Rang, Melt and Kasane take the original Finish instead of Effects. */}
            {isProStyle(design.style) && <FinishSection design={design} className={panel === 'adjust' ? '' : 'max-lg:hidden'} onFinish={setFinish} />}
            {!isProStyle(design.style) && <EffectsSection design={design} className={panel === 'adjust' ? '' : 'max-lg:hidden'} onChange={update} />}
          </aside>

          {/* Phone action bar */}
          <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-border bg-card/95 px-3 py-2.5 backdrop-blur lg:hidden">
            <button className={`${btn} w-11 justify-center px-0`} onClick={save} aria-label="Save" title="Save">
              <Icon name="bookmark" />
            </button>
            <button className={`${btn} w-11 justify-center px-0`} onClick={share} aria-label="Share" title="Share">
              <Icon name="link" />
            </button>
            <div className="flex-1" />
            {exportButton}
          </div>
        </main>
      )}

      <Popover open={!!picker && !!pickerColour} onOpenChange={(open) => { if (!open) closePicker(); }}>
        <PopoverContent anchor={picker?.anchor} side="left" align="start" sideOffset={12} className="w-auto rounded-2xl p-3.5" aria-label="Edit colour">
          {picker && pickerColour && (
            <ColorPicker
              key={picker.index}
              name={colourName(pickerColour.hex) ?? `Colour ${picker.index + 1}`}
              hex={pickerColour.hex}
              recent={recent}
              onChange={(hex) => setColour(picker.index, hex)}
            />
          )}
        </PopoverContent>
      </Popover>

      {view === 'studio' && (
        <ExportDialog
          open={exportOpen}
          onOpenChange={setExportOpen}
          design={design}
          canvasPixels={canvasPixels}
          fileBase={fileBase}
          busy={busy}
          canCopyImage={canCopyImage}
          copyShortcut={COPY_KEY}
          videoFormats={VIDEO_FORMATS}
          videoRealtime={!CAN_ENCODE}
          css={css}
          png16={!isProStyle(design.style) ? null : finishOf(design).soften > 0 ? 'Soften' : finishOf(design).noise > 0 ? 'Noise' : 'ready'}
          onImage={exportImage}
          onCode={exportCode}
          onCopyImage={copyImage}
          onVideo={exportVideo}
          onWallpapers={() => {
            writeStored(DRAFT_KEY, design);
            // A full page load, like the other hand-overs: the wallpaper tool reads the address and the draft as it opens.
            const to = `/tools/wallpaper?from=gradient&at=${(stageRef.current?.time() ?? 0).toFixed(2)}`;
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.assign(to);
          }}
          onStopVideo={() => { stopVideo.current = true; }}
          onCopyCss={() => copy(css.css, 'CSS copied')}
        />
      )}

      <Sheet open={savedOpen} onOpenChange={setSavedOpen}>
        <SheetContent className="gap-0 data-[side=right]:w-[min(92vw,380px)]">
          <div className="flex flex-col gap-1 border-b border-border p-4 pr-14">
            <SheetTitle className="text-base font-semibold">Saved</SheetTitle>
            <SheetDescription>Gradients you saved on this device.</SheetDescription>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <SavedList
              items={saved}
              onOpen={(it) => { setDesign(it.design); setView('studio'); setSavedOpen(false); }}
              onDelete={(id) => {
                const now = loadSaved(), gone = now.find((x) => x.id === id);
                const put = (next: SavedItem[]) => { setSaved(next); storeSaved(next); };
                put(now.filter((x) => x.id !== id));
                toast('Deleted', { action: { label: 'Undo', onClick: () => { if (gone) put([...loadSaved(), gone].sort((a, b) => b.savedAt - a.savedAt)); } } });
              }}
            />
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={keysOpen} onOpenChange={setKeysOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogTitle className="text-lg font-semibold">Keyboard shortcuts</DialogTitle>
          <dl className="flex flex-col gap-2">
            {SHORTCUTS.map(([k, what]) => (
              <div key={k} className="flex items-center gap-3 text-sm">
                <dt className="w-36 flex-none"><kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 text-xs font-medium">{k}</kbd></dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>

      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} commands={commands} />

      <Toaster theme={theme} position="bottom-center" offset={{ bottom: 24 }} mobileOffset={{ bottom: 88 }} />
    </div>
  );
}
