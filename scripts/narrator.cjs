// Verify the approved narrator clip. Only --restore may download missing data.
const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')
const fast = process.argv.includes('--fast')
const profile = fast ? require('../narrator/fast.json') : require('../narrator/default.json')
const root = path.resolve(__dirname, '..')
const file = path.join(root, profile.audio)
const {source} = profile

function verify(bytes) {
  if (createHash('sha256').update(bytes).digest('hex') !== profile.sha256) {
    throw new Error('SHA-256 не совпадает с профилем. Образец не заменён.')
  }
}

async function restore() {
  const cached = path.join(root, 'out/omnivoice-lab/ba03', source.row + '.wav')
  if (fs.existsSync(cached)) return fs.readFileSync(cached)
  const query = new URLSearchParams({
    dataset: source.dataset, config: 'default', split: source.split,
    offset: String(source.row), length: '1'
  })
  const response = await fetch('https://datasets-server.huggingface.co/rows?' + query,
    {signal: AbortSignal.timeout(30000)})
  if (!response.ok) throw new Error('Каталог недоступен, HTTP ' + response.status)
  const item = (await response.json()).rows?.[0]?.row
  if (item?.id !== source.id || item.clip_audio_sha256 !== profile.sha256) {
    throw new Error('Состав каталога изменился. Нужна запись ' + source.id)
  }
  const url = new URL(item.audio[0].src)
  if (url.origin !== 'https://datasets-server.huggingface.co') throw new Error('Неожиданный источник')
  const audio = await fetch(url, {signal: AbortSignal.timeout(30000)})
  if (!audio.ok) throw new Error('Аудио недоступно, HTTP ' + audio.status)
  return Buffer.from(await audio.arrayBuffer())
}

async function main() {
  if (process.argv.includes('--lab')) {
    if (!fast) throw new Error('Для проверки быстрого чтения укажите --fast --lab')
    for (const key of ['adapter', 'tokens']) {
      const local = profile.lab[key]
      const digest = createHash('sha256').update(fs.readFileSync(path.join(root, local))).digest('hex')
      if (digest !== profile.lab[key + '_sha256']) throw new Error('Не совпадает SHA-256 ' + local)
      console.log(local, 'SHA-256 совпадает')
    }
  }
  if (!fs.existsSync(file)) {
    if (!process.argv.includes('--restore')) throw new Error('Нет записи. Выполните node scripts/narrator.cjs ' + (fast ? '--fast ' : '') + '--restore')
    const bytes = await restore()
    verify(bytes)
    fs.writeFileSync(file, bytes, {flag: 'wx'})
  }
  verify(fs.readFileSync(file))
  console.log(profile.name, '№', source.row, profile.audio, 'SHA-256 совпадает')
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
