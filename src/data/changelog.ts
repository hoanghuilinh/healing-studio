// Newest first. Dates are YYYY-MM-DD.
export interface Release {
  version: string;
  date: string;
  title: string;
  items: { tag: 'new' | 'improved' | 'removed'; text: string }[];
}

export const CHANGELOG: Release[] = [
  {
    version: '2.1',
    date: '2026-12-21',
    title: 'Healing Studio is growing',
    items: [
      { tag: 'new', text: 'Logo intro, at /tools/logo-intro: your logo pops, wipes, shines, focuses or spins in with its name, as MP4, WebM or GIF.' },
      { tag: 'new', text: 'Three video templates: product launch, app walkthrough and portfolio reel.' },
      { tag: 'new', text: 'Showcase video, at /tools/showcase-video: screenshots and designs into a short video with scenes, titles, transitions and a moving gradient. Export MP4, WebM or GIF.' },
      { tag: 'new', text: 'Image effects, at /tools/image-effects: duotone, gradient map, halftone, grain and colour split on your own pictures.' },
      { tag: 'new', text: 'Pages that gather the tools for app makers, brand designers and social media.' },
      { tag: 'new', text: 'Favicon and app icon maker, at /tools/app-icon: your logo on a gradient, as favicon.ico and every web, iOS, Android and macOS size in one ZIP.' },
      { tag: 'new', text: 'Send a logo grid straight to the screenshot studio, and add a title above any screenshot.' },
      { tag: 'new', text: 'Logo grid, at /tools/logo-grid: golden circles, a golden spiral, grids and icon keylines over your logo, exported as SVG or PNG.' },
      { tag: 'new', text: 'Five ready templates for the screenshot studio: Open Graph image, Dribbble shot, app screenshot, X header and LinkedIn banner.' },
      { tag: 'new', text: 'Screenshot studio, at /tools/screenshot: your screenshot on a gradient with a browser or phone frame, or a share card and banner from your logo and a title.' },
      { tag: 'new', text: 'Healing Studio is becoming a set of free design tools. The gradient generator now lives at /tools/gradient, and the home page lists every tool.' },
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
