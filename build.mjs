import { build } from 'esbuild'
import { readFileSync as read, writeFileSync, mkdirSync, readdirSync } from 'node:fs'

const inline = (path, mime) => 'data:' + mime + ';base64,' + read(path).toString('base64')
const images = Object.fromEntries(
  readdirSync('art')
    .filter((f) => f.endsWith('.webp'))
    .map((f) => [f.slice(0, -5), inline('art/' + f, 'image/webp')]),
)
const nunito = 'node_modules/@fontsource-variable/nunito/'
const lilita = 'node_modules/@fontsource/lilita-one/'
const fonts = [
  ['Nunito', '200 1000', nunito + 'files/nunito-latin-wght-normal.woff2'],
  ['Lilita', '400', lilita + 'files/lilita-one-latin-400-normal.woff2'],
]
  .map(
    ([family, weight, path]) =>
      `@font-face{font-family:${family};font-weight:${weight};src:url(${inline(path, 'font/woff2')})}`,
  )
  .join('')
const { outputFiles } = await build({
  entryPoints: ['app.js'],
  write: false,
  bundle: true,
  minify: true,
  target: 'es2021',
})
const licenses = [
  nunito + 'LICENSE',
  lilita + 'LICENSE',
  'node_modules/lucide/LICENSE',
  'node_modules/three/LICENSE',
]
  .map((path) => read(path, 'utf8'))
  .join('\n')
  .replaceAll('--', '–')
const page = `<!doctype html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#04b8c3"><title>Resort Rivals</title>
<link rel="icon" href="${images.island}">
<style>${fonts}${read('style.css', 'utf8')}</style></head>
<body><header></header><main><section id="map" aria-label="Spielplan"></section>
<aside></aside></main><dialog></dialog><div id="notice" role="status"></div>
<script>const art=${JSON.stringify(images)};${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>
<!--${licenses}--></body></html>`
mkdirSync('dist', { recursive: true })
writeFileSync('Resort-Rivals.html', page)
writeFileSync('dist/index.html', page)
