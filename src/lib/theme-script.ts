/** A phone's browser bar takes the colour of the page's header (--card in globals.css). */
export const BAR = { light: '#ffffff', dark: '#171717' };

/**
 * Runs before the first paint, so a dark page never flashes light. The theme the person chose, or the
 * one their device is set to: the same rule as useTheme in theme.ts. The browser bar's colour is set
 * here alone: React takes over a theme-color of its own (viewport in layout.tsx) when pages change.
 */
export const THEME_SCRIPT = `(function(){var d=document,r=d.documentElement,t;
try{t=localStorage.getItem('gs-theme')}catch(e){}
if(t!=='dark'&&t!=='light')t=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
if(t==='dark'){r.classList.add('dark');r.setAttribute('data-theme','dark')}
var m=d.createElement('meta');m.id='bar';m.name='theme-color';m.content=t==='dark'?'${BAR.dark}':'${BAR.light}';d.head.appendChild(m)})()`;
