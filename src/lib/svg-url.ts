/** An SVG as an address of its own, for `url("...")` in CSS and for an img: on one line, and no longer than it has to be. */
export const svgUrl = (svg: string) =>
  `data:image/svg+xml,${svg.replace(/\s*\n\s*/g, '').replace(/"/g, "'").replace(/[%#<>]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`;
