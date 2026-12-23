// The kits of the pages about design kits. Apart from their words, so that the tool, which opens
// them with ?template=<slug>&look=<n>, does not load those.
import type { KitFormat, KitSettings } from '@/tools/design-kit/kit';

const look = (label: string, colour: string, shadow: string, motion: string, radius: number, patch: Partial<KitSettings> = {}) => ({ label, set: { colour, shadow, motion, radius, dark: 'class', loader: 'ring', sound: 'none', glass: 'none', ...patch } as KitSettings });

export const KIT_LOOKS: Record<string, { format: KitFormat; looks: { label: string; set: KitSettings }[] }> = {
  'tailwind-theme-generator': {
    format: 'tailwind',
    looks: [
      look('Blue, soft shadows', 'blue', 'soft', 'calm', 10, { type: 'website' }),
      look('Violet, round', 'violet', 'airy', 'springy', 18, { type: 'landing' }),
      look('Green, quiet corners', 'green', 'soft', 'calm', 6, { type: 'app' }),
      look('Ink, square', 'ink', 'crisp', 'quick', 0, { type: 'article' }),
    ],
  },
  'shadcn-theme-generator': {
    format: 'shadcn',
    looks: [
      look('Violet', 'violet', 'soft', 'calm', 10),
      look('Green, round', 'green', 'soft', 'calm', 16),
      look('Orange, small corners', 'orange', 'airy', 'calm', 6),
      look('Ink, square', 'ink', 'crisp', 'quick', 0),
    ],
  },
  'daisyui-theme-generator': {
    format: 'daisyui',
    looks: [
      look('Orange, round', 'orange', 'soft', 'calm', 18),
      look('Blue', 'blue', 'soft', 'calm', 10),
      look('Violet, very round', 'violet', 'airy', 'springy', 24),
      look('Green, square', 'green', 'crisp', 'quick', 0),
    ],
  },
  'bootstrap-theme-generator': {
    format: 'bootstrap',
    looks: [
      look('Teal', '#0F766E', 'soft', 'calm', 10, { type: 'website' }),
      look('Violet, round', 'violet', 'airy', 'calm', 18, { type: 'landing' }),
      look('Yellow with black text', '#FFC83D', 'soft', 'calm', 10, { type: 'app' }),
      look('Ink, square', 'ink', 'crisp', 'quick', 0, { type: 'article' }),
    ],
  },
  'mui-theme-generator': {
    format: 'mui',
    looks: [
      look('Indigo', '#4F46E5', 'soft', 'calm', 10, { type: 'app' }),
      look('Green, round', 'green', 'airy', 'calm', 18, { type: 'website' }),
      look('Yellow with black text', '#FFC83D', 'soft', 'calm', 8, { type: 'app' }),
      look('Ink, square', 'ink', 'crisp', 'quick', 0, { type: 'article' }),
    ],
  },
  'mantine-theme-generator': {
    format: 'mantine',
    looks: [
      look('Pink', '#BE185D', 'soft', 'calm', 10, { type: 'app' }),
      look('Blue, round', 'blue', 'airy', 'springy', 18, { type: 'website' }),
      look('Orange, small corners', 'orange', 'soft', 'calm', 6, { type: 'app' }),
      look('Teal, square', '#0F766E', 'crisp', 'quick', 0, { type: 'app' }),
    ],
  },
  'css-design-tokens': {
    format: 'css',
    looks: [
      look('Green, system dark mode', 'green', 'airy', 'calm', 10, { dark: 'system', type: 'website' }),
      look('Orange, round', 'orange', 'soft', 'springy', 20, { dark: 'system', type: 'landing' }),
      look('Blue with glass', 'blue', 'airy', 'calm', 14, { dark: 'system', glass: 'frosted', type: 'app' }),
      look('Ink, small corners', 'ink', 'crisp', 'calm', 4, { dark: 'system', type: 'article' }),
    ],
  },
  'design-md-generator': {
    format: 'guide',
    looks: [
      look('Violet', 'violet', 'soft', 'calm', 10, { type: 'app' }),
      look('Blue with sounds', 'blue', 'soft', 'calm', 10, { sound: 'glass', type: 'website' }),
      look('Orange with glass', 'orange', 'airy', 'springy', 16, { glass: 'frosted', type: 'landing' }),
      look('Ink, square', 'ink', 'crisp', 'quick', 0, { type: 'article' }),
    ],
  },
};
