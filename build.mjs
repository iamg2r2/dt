// Bundles everything (Three.js, code, fonts, styles) into one self-contained HTML file.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const r = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const out = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'inline' });
const js = out.outputFiles[0].text.split('</script').join('<\\/script');
const css = r('./src/ui/fonts.css') + r('./src/ui/style.css') + r('./src/ui/icons.css');
const head = `<title>Roadside Rescue</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<style>\n${css}\n</style>`;
const body = `${r('./src/ui/page.html')}\n<script>\n${js}\n</script>\n`;
mkdirSync('dist', { recursive: true });
writeFileSync('dist/artifact.html', head + '\n' + body);
writeFileSync('index.html', `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n${head}\n</head>\n<body data-world="1">\n${body}</body>\n</html>\n`);
console.log('built', (Buffer.byteLength(head + body) / 1024).toFixed(0) + ' KB');
