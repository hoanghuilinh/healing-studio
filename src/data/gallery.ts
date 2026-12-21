import type { StyleId } from './styles';

// Curated starting points. Each one is a style, a palette and slider values;
// opening one copies it into the studio, where everything stays editable.
export interface GalleryItem {
  id: string;
  name: string;
  style: StyleId;
  palette: string; // palette id from palettes.ts
  params?: number[];
  seed?: number;
  grain?: number;
  center?: { x: number; y: number };
}

export const GALLERY: GalleryItem[] = [
  { id: 'g1', name: 'Morning smoke', style: 'flow', palette: 'iridescent', seed: 0.37 },
  { id: 'g2', name: 'Northern lights', style: 'aurora', palette: 'electric', params: [0.55, 0.6, 0.75] },
  { id: 'g3', name: 'Lagoon wash', style: 'watercolor', palette: 'lagoon', seed: 0.62 },
  { id: 'g4', name: 'First light', style: 'sunrise', palette: 'sunset', params: [0.45, 0.6, 0.55] },
  { id: 'g5', name: 'Rose silk', style: 'silk', palette: 'rosegold', params: [0.35, 0.1, 0.6] },
  { id: 'g6', name: 'Night city', style: 'skyline', palette: 'solar', params: [0.55, 0.55, 0.4] },
  { id: 'g7', name: 'Mint glass', style: 'glassy', palette: 'mint', params: [0.3, 0.55, 0.7] },
  // Melt picks are original Melt colour sets (see engine/pro/melt).
  { id: 'g8', name: 'Iris melt', style: 'melt', palette: 'ml5' },
  { id: 'g9', name: 'Quiet ranges', style: 'mist', palette: 'peach', params: [0.5, 0.45, 0.65, 0.55] },
  { id: 'g10', name: 'Emerald hive', style: 'beehive', palette: 'emerald', params: [0.55, 0.5, 0.7] },
  { id: 'g11', name: 'Rainbow arch', style: 'forms', palette: 'opal', params: [0, 0.6, 0.1], center: { x: 0.5, y: 0.6 } },
  { id: 'g12', name: 'Sea glint', style: 'glint', palette: 'lagoon', params: [0.6, 0.45] },
  // Rang picks are original Rang colour sets (see engine/pro/rang); their dials come with them.
  { id: 'g13', name: 'Fiesta sky', style: 'rang', palette: 'rg19' },
  // Kasane picks are original Kasane colour sets (see engine/pro/kasane); their dials come with them.
  { id: 'g14', name: 'Blue hour', style: 'kasane', palette: 'bk8' },
  { id: 'g15', name: 'Candy tubes', style: 'lines', palette: 'peach', params: [0.25, 0.5, 0.6, 0.6] },
  { id: 'g16', name: 'Ultraviolet orbs', style: 'glow', palette: 'electric', params: [0.5, 0.7] },
  { id: 'g17', name: 'Prism garden', style: 'prism', palette: 'emerald', params: [0.45, 0.75, 0.45, 0.5] },
  { id: 'g18', name: 'Pastel columns', style: 'columns', palette: 'opal', params: [0.25, 0.35, 0.4] },
  { id: 'g19', name: 'Bubble rows', style: 'balls', palette: 'mint', params: [0.35, 0.75, 0.6] },
  { id: 'g20', name: 'Solar ripples', style: 'rings', palette: 'solar', params: [0.4, 0.5, 0.6], center: { x: 0.85, y: 0.15 } },
  { id: 'g21', name: 'Retro film', style: 'retro', palette: 'peach', params: [0.65, 0.35, 0.45] },
  { id: 'g22', name: 'Lock screen', style: 'ios', palette: 'orchid', params: [0.5, 0.6] },
  { id: 'g23', name: 'Midnight waves', style: 'waves', palette: 'midnight', params: [0.5, 0.35, 0.35] },
  { id: 'g24', name: 'Rose blocks', style: 'blocks', palette: 'rosegold', params: [0.35, 0.45, 0.45, 0.6], center: { x: 0.5, y: 0.5 } },
];
