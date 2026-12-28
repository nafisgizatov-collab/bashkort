'use strict'
// Local inspection only. No account access, network requests or uploads.
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const community = 'https://vk.ru/bashkort.mult'
async function preview([movie, review, caption, cover]) {
  if (!movie || !review) throw Error('node scripts/vk-preview.cjs серия.mp4 приёмка.md [подпись.txt] [обложка.png]')
  if (!/\.mp4$/i.test(movie) || !/\.md$/i.test(review)) throw Error('Проверьте форматы MP4 и Markdown')
  const hash = crypto.createHash('sha256')
  for await (const chunk of fs.createReadStream(movie)) hash.update(chunk)
  const sha256 = hash.digest('hex')
  const report = fs.readFileSync(review,'utf8')
  const entries = report.matchAll(/^[ \t]*(?:[-*] )?(?:MP4[ \t]+)?SHA-?256[ \t]*:?[ \t]*`?([a-f0-9]{64})\b/gim)
  const hashes = [...new Set(Array.from(entries,m=>m[1].toLowerCase()))]
  if (hashes.length !== 1 || hashes[0] !== sha256) throw Error('Нет однозначного совпадения SHA-256 мастера с отчётом')
  if (cover && (!/\.(png|jpe?g)$/i.test(cover) || !fs.statSync(cover).isFile() || !fs.statSync(cover).size)) throw Error('Проверьте обложку')
  if (caption && !/\.txt$/i.test(caption)) throw Error('Для подписи нужен текстовый файл TXT')
  return {
    community, movie:path.basename(movie), sha256, review:path.basename(review),
    caption:caption ? fs.readFileSync(caption,'utf8').trim() : null,
    cover:cover ? path.basename(cover) : null,
    status:'Локальный черновик. Хеш совпадает. Заключение о приёмке, права VK и разрешение на выпуск не проверялись.'
  }
}
preview(process.argv.slice(2)).then(result=>console.log(JSON.stringify(result,null,2)))
  .catch(error=>{console.error(error.message);process.exitCode=1})
