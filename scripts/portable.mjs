// Vite emits one script and one stylesheet for this app. Embed the finished
// bundle for offline opening, leaving Vite's ordinary static build intact.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'

const text = path => readFileSync(path, 'utf8')
const licensed = [
  'react', 'react-dom', 'scheduler',
  '@fontsource-variable/cormorant-garamond', '@fontsource-variable/manrope',
  '@fontsource/allura', '@fontsource/lora',
]
const notices = licensed.map(name => name + '\n' + text('node_modules/' + name + '/LICENSE'))
notices.push('GSAP\n' + JSON.parse(text('node_modules/gsap/package.json')).license)
const credits = notices.join('\n\n')
writeFileSync('dist/THIRD-PARTY.txt', credits)

const types = { '.woff2': 'font/woff2', '.webp': 'image/webp', '.svg': 'image/svg+xml' }
function embed(path) {
  const mime = types[extname(path)]
  if (!mime) throw Error('Unknown asset type in ' + path)
  return 'data:' + mime + ';base64,' + readFileSync(path).toString('base64')
}

const page = text('dist/index.html')
  .replace(/href="(\.\/assets\/[^"]+\.svg)"/, (_, name) =>
    'href="' + embed('dist/' + name) + '"')
  .replace(/<link [^>]*href="(\.\/assets\/[^"]+\.css)"[^>]*>/, (_, name) => {
    const css = text('dist/' + name).replace(/url\(["']?\.\/([^"')]+)["']?\)/g,
      (_, file) => 'url(' + embed('dist/assets/' + file) + ')')
    return '<style>' + css + '</style>'
  })
  .replace(/<script [^>]*src="(\.\/assets\/[^"]+\.js)"[^>]*><\/script>/, (_, name) =>
    '<script type="module">' + text('dist/' + name).replace(/<\/script/gi, '<\\/script') + '</script>')
  .replace('</body>', () => '<script type="text/plain" id="credits">' + credits + '</script>\n  </body>')

if (!page.includes('<style>') || !page.includes('<script type="module">') ||
    /(?:src|href)="(?:\.\/assets\/|[^"]+\.tsx")/.test(page)) {
  throw Error('Unexpected build structure. Check portable file references.')
}
mkdirSync('outputs', { recursive: true })
writeFileSync('outputs/index.html', page)
// GitHub Pages publishes the root of main directly, without a Vite build step.
writeFileSync('index.html', page)
console.log('Built GitHub Pages index.html and offline outputs/index.html.')
