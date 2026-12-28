const fs = require('node:fs')
const path = require('node:path')
const {spawnSync} = require('node:child_process')
const root = path.resolve(__dirname, '..')
const [action, slug, version = 'v01'] = process.argv.slice(2)
if (!/^[0-9]{2,3}-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug || '')) {
  throw Error('Укажите номер и короткое название, например 02-yaz')
}
const dir = path.join(root, 'episodes', slug)
if (action === 'new') {
  fs.mkdirSync(path.dirname(dir), {recursive: true})
  if (fs.existsSync(dir)) throw Error('Такая серия уже есть. Выберите другое имя.')
  fs.mkdirSync(dir)
  for (const name of ['episode.md', 'index.jsx']) {
    const src = fs.readFileSync(path.join(root, 'template', name), 'utf8')
    fs.writeFileSync(path.join(dir, name), src.replaceAll('__SLUG__', slug), {flag: 'wx'})
  }
  fs.mkdirSync(path.join(dir, 'public'))
  fs.writeFileSync(path.join(dir, 'public', '.gitkeep'), '')
  console.log(dir, '\nРедактор: npm run studio -- ' + slug)
} else {
  if (!['studio', 'render', 'still'].includes(action) || !/^v\d{2,}$/.test(version)) {
    throw Error('Ожидается studio, still или render и версия вида v01')
  }
  const entry = path.join(dir, 'index.jsx')
  if (!fs.existsSync(entry)) throw Error('Не найден ' + entry)
  const cli = path.join(root, 'node_modules', '@remotion', 'cli', 'remotion-cli.js')
  if (!fs.existsSync(cli)) throw Error('Сначала выполните npm ci в корне проекта')
  const args = [cli, action, entry]
  if (action !== 'studio') {
    const ext = action === 'still' ? '.png' : '.mp4'
    const out = path.join(dir, 'out', slug + '-' + version + ext)
    if (fs.existsSync(out)) throw Error('Файл уже есть. Укажите новую версию, например v02.')
    fs.mkdirSync(path.dirname(out), {recursive:true})
    args.push('Episode', out)
    if (action === 'render') args.push('--codec=h264', '--concurrency=2')
    if (process.env.REMOTION_BROWSER_EXECUTABLE) args.push('--browser-executable=' + process.env.REMOTION_BROWSER_EXECUTABLE)
  }
  args.push('--public-dir=' + path.join(dir, 'public'))
  const r = spawnSync(process.execPath, args, {cwd:root, stdio:'inherit'})
  if (r.error) throw r.error
  process.exitCode = r.status ?? 1
}
