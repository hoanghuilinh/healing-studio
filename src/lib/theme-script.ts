/** A phone's browser bar takes the colour of the page's header (--card in globals.css). */
export const BAR = { light: '#ffffff', dark: '#171717' };

/**
 * Runs before the first paint, so a dark page never flashes light. The theme the person chose, or the
 * one their device is set to: the same rule as useTheme in theme.ts. The browser bar's colour is set
 * here alone: React takes over a theme-color of its own (viewport in layout.tsx) when pages change.
 *
 * Dark Reader, an extension, turns light pages dark by changing their colors one by one ("dynamic", its usual way):
 * a pale pink was a dark red then, in tools that are about nothing but colors. It leaves a page alone that has a tag
 * for it, and whoever uses it gets the dark look of this site instead, with every color as it is. The tools look at
 * the theme anew on "pageshow".
 */
export const THEME_SCRIPT = `(function(){var d=document,r=d.documentElement,m=d.createElement('meta');
function look(dark){var t;try{t=localStorage.getItem('gs-theme')}catch(e){}
if(t!=='dark'&&t!=='light')t=dark?'dark':'light';
if(t==='dark'){r.classList.add('dark');r.setAttribute('data-theme','dark')}
m.content=t==='dark'?'${BAR.dark}':'${BAR.light}'}
m.id='bar';m.name='theme-color';look(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);d.head.appendChild(m);
function seen(){if(r.getAttribute('data-darkreader-mode')!=='dynamic'||d.getElementById('dark-reader'))return;
var l=d.createElement('meta');l.id='dark-reader';l.name='darkreader-lock';d.head.appendChild(l);look(1);dispatchEvent(new Event('pageshow'))}
new MutationObserver(seen).observe(r,{attributes:true,attributeFilter:['data-darkreader-mode']});seen()})()`;
