// A page that goes into the ZIP with pictures of several widths: each of them with its HTML, and which file this browser took.

const html = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const pageFile = (pictures: { name: string; code: string }[]) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pictures and their HTML</title>
<style>
  /* Your page needs this line as well. */
  img { max-width: 100%; height: auto; }

  body { margin: 0; font: 16px/1.5 system-ui, sans-serif; color: #17141f; background: #fff; }
  section { padding-block: 24px; }
  img { display: block; }
  h1, h2, p, pre { margin: 0 24px 16px; }
  h1 { padding-top: 24px; }
  h2 { font-size: 20px; overflow-wrap: anywhere; }
  p { margin-top: 16px; }
  pre { overflow: auto; padding: 16px; border-radius: 12px; background: #f4f4f5; font-size: 13px; }
</style>
</head>
<body>
<h1>Pictures and their HTML</h1>
<p>Put the files on your website, and the HTML where a picture goes. Make this window narrow and load the page again to see your browser take another file.</p>
${pictures.map(({ name, code }) => `<section>
<h2>${html(name)}</h2>
${code}
<p>This browser took <b>nothing yet</b>.</p>
<pre>${html(code)}</pre>
</section>`).join('\n')}
<script>
  for (const img of document.images) {
    const say = () => { img.parentElement.querySelector('b').textContent = decodeURI(img.currentSrc.split('/').pop()); };
    if (img.complete && img.currentSrc) say(); else img.addEventListener('load', say);
  }
</script>
</body>
</html>
`;
