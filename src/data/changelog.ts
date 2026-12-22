// Newest first. Dates are YYYY-MM-DD.
export interface Release {
  version: string;
  date: string;
  title: string;
  items: { tag: 'new' | 'improved' | 'removed'; text: string }[];
}

export const CHANGELOG: Release[] = [
  {
    version: '3.1',
    date: '2026-12-22',
    title: 'Colours, from a picture to a system',
    items: [
      { tag: 'new', text: 'Image palette: 3 to 8 colours from any picture, as CSS, a Tailwind theme, design tokens, SVG or a PNG card. Drag a ring to take another colour.' },
      { tag: 'new', text: 'Open the colours of a picture as a mesh gradient, each colour where it sits on the picture.' },
      { tag: 'new', text: 'Colour scales: a brand colour in eleven steps, 50 to 950, each made to meet a contrast ratio, as CSS, a Tailwind theme, design tokens or SVG.' },
      { tag: 'new', text: 'Colour scales show in a small interface, light and dark, and tell you which text is hard to read.' },
      { tag: 'new', text: 'Wallpapers: one gradient for your phone, tablet and computer, each drawn at its exact size, in one ZIP.' },
      { tag: 'new', text: 'Patterns: 14 patterns and 4 textures in your colours that repeat without a seam, as an SVG or PNG tile, CSS or a 4K picture.' },
      { tag: 'new', text: 'A page for each of the 18 patterns and textures, with four colour pairs and ready CSS.' },
      { tag: 'new', text: 'Export in the gradient tool has Make wallpapers: your gradient, as you see it, for every screen.' },
      { tag: 'new', text: 'Screenshot studio, Mockup studio, Favicon and app icon, and Wallpapers take patterns as backgrounds, your own from the Patterns tool included.' },
      { tag: 'improved', text: 'The home page sorts the tools into groups: gradients, pictures, colour, logo and video.' },
      { tag: 'improved', text: 'Gradient videos are drawn frame by frame: MP4 or WebM, no dropped frames on slow machines, and a Stop button.' },
      { tag: 'improved', text: 'Mockup studio: the export buttons wait until the scene is ready, so an early press no longer fails.' },
      { tag: 'improved', text: 'Links to Image effects, Showcase video, Logo intro and Mockup studio now show their own picture when shared.' },
    ],
  },
  {
    version: '3.0',
    date: '2026-12-21',
    title: 'A studio of design tools',
    items: [
      { tag: 'new', text: 'Healing Studio is now a set of free design tools. The gradient generator lives at /tools/gradient, and the home page lists every tool.' },
      { tag: 'new', text: 'Screenshot studio: your screenshot on a gradient with a browser or phone frame and a title, or a share card and banner from your logo. Five ready templates.' },
      { tag: 'new', text: 'Logo grid: golden circles, a golden spiral, grids and icon keylines over your logo, exported as SVG or PNG.' },
      { tag: 'new', text: 'Favicon and app icon: your logo on a gradient, as favicon.ico and every web, iOS, Android and macOS size in one ZIP.' },
      { tag: 'new', text: 'Image effects: duotone, gradient map, halftone, grain and colour split on your own pictures.' },
      { tag: 'new', text: 'Showcase video: screenshots and designs into a short video with scenes, titles and a moving gradient, as MP4, WebM or GIF. Three ready templates.' },
      { tag: 'new', text: 'Logo intro: your logo is drawn line by line, or pops, wipes, shines, focuses or spins in with its name, as MP4, WebM or GIF.' },
      { tag: 'new', text: 'Mockup studio: your designs on a phone, laptop, tablet, poster or business cards, tilted in real 3D perspective on a gradient. Eight ready scenes.' },
      { tag: 'new', text: 'Tools work together: send a logo grid or an effect straight to the screenshot studio, and use the gradient you made as a background anywhere.' },
      { tag: 'new', text: 'Pages that gather the tools for app makers, brand designers and social media.' },
      { tag: 'improved', text: 'Tools show their name and a picture at once while they load, and the video tools open faster, paused on a still until you press Play.' },
      { tag: 'improved', text: 'Old links still work: shared designs, saved gradients and style links open here as before.' },
    ],
  },
  {
    version: '2.0',
    date: '2026-12-21',
    title: 'A calmer, faster studio',
    items: [
      { tag: 'new', text: 'Three columns on large screens: styles on the left, the canvas in the middle, colours and sliders always on the right.' },
      { tag: 'new', text: 'Our own colour picker with a hex field, an eyedropper and your recent colours. Click a ring on the canvas to open it.' },
      { tag: 'new', text: 'Controls on the canvas: play or pause, speed, and the shape (16:9, 1:1, 9:16 or free).' },
      { tag: 'new', text: 'Export window with image, video and CSS tabs. Images in PNG, JPG or WebP, with your own file name.' },
      { tag: 'new', text: 'Undo right in the message after Shuffle, Tidy or removing a colour.' },
      { tag: 'new', text: 'Search everything with Cmd or Ctrl+K: styles, palettes, gallery picks and actions.' },
      { tag: 'new', text: 'A page for each of the 34 styles, with examples and tips, at /gradients.' },
      { tag: 'new', text: 'Seamless loop for videos: the end flows into the start, ready for website backgrounds.' },
      { tag: 'new', text: 'True 16-bit PNG for Rang, Melt and Kasane: smooth ramps stay free of banding when you edit the file.' },
      { tag: 'new', text: 'Finish for Rang, Melt and Kasane: Soften blurs the picture, and Melt gets a film grain, as in Gradient Builder Pro.' },
      { tag: 'new', text: 'More ways to export: SVG, Instagram post and story sizes, and the gradient as an HTML page, a React component or JSON.' },
      { tag: 'new', text: 'Kasane, from Gradient Builder Pro: painted bokashi layers with ten dials and thirty-two colour sets, now free.' },
      { tag: 'new', text: 'Melt, from Gradient Builder Pro: liquid bands with thirteen dials and twenty-nine colour sets, now free.' },
      { tag: 'new', text: 'Rang, from Gradient Builder Pro: eight forms of light, sixteen presets and twenty-nine colour sets, now free.' },
      { tag: 'improved', text: 'On phones the sliders in the Adjust tab show their handles again, and the Export window scrolls to fit the screen.' },
      { tag: 'improved', text: 'On phones the canvas stays in view while you edit, with Style, Colours and Adjust as tabs.' },
      { tag: 'improved', text: 'Gallery cards move when you point at them, and copy their CSS in one click.' },
      { tag: 'improved', text: 'Saved opens as a drawer next to your work.' },
    ],
  },
  {
    version: '1.0',
    date: '2026-12-11',
    title: 'A fresh studio',
    items: [
      { tag: 'new', text: 'All 34 styles in one visual grid, grouped as Soft, Lines, Shapes and Scenes.' },
      { tag: 'new', text: 'Video export in 720p, 1080p and phone size.' },
      { tag: 'new', text: 'Gallery with 24 ready-made starting points you can open and edit.' },
      { tag: 'new', text: 'Palettes page: every colour has a name, and one click copies its hex code.' },
      { tag: 'new', text: 'Centre ring for Radial, Conic, Rings, Blocks and Forms.' },
      { tag: 'new', text: 'Copy image: put a PNG on the clipboard (canvas size, wide or square) and paste it into Figma, Notion or a chat. Cmd or Ctrl+C in the studio copies it too.' },
      { tag: 'improved', text: 'Colours blend in OKLab, so mixes stay bright instead of turning grey.' },
      { tag: 'improved', text: 'The panel follows your work: 1 Style, 2 Colours, 3 Adjust.' },
      { tag: 'improved', text: 'Your draft comes back on its own, without a pop-up over the canvas.' },
      { tag: 'improved', text: 'Everything is free: every style, every export size, unlimited saves. The code is open source under the MIT licence.' },
      { tag: 'removed', text: 'The Text and Image tabs.' },
      { tag: 'removed', text: 'The Pro plan.' },
    ],
  },
];
