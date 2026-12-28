const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')
const {pipeline} = require('node:stream/promises')
const base = path.resolve(__dirname, '..')
const files = [
  ['almagastar', '2c7d9a534b003403f4077949f08b4733281cf2da0570f9c0ea43415fd8e82e70'],
  ['sitlektage', '3b76fa09ffa3d9881dccf9e276a9bc8c42fc319e27251bccd18863c8cb2546c0'],
  ['dictionary-1', '8f362875f4a504753ef4dbe7e5eb3d6c042e2349bdac75525eef0b344e840826']
]
const urls = [...fs.readFileSync(path.join(base,'library.js'),'utf8').matchAll(/"(https:\/\/kitap(?:tar)?\.bashkort\.org\/storage\/[^"]+?\.pdf)#page=/g)].map(m=>m[1])
const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex')
async function restore([name, hash], i) {
  const file = path.join(base, 'library', 'pdf', name+'.pdf')
  if (!fs.existsSync(file)) {
    const tmp = file+'.'+process.pid+'.partial'
    const res = await fetch(urls[i])
    if (!res.ok) throw Error(res.status+' '+urls[i])
    try {
      await pipeline(res.body,fs.createWriteStream(tmp,{flags:'wx'}))
      if (digest(tmp)!==hash) throw Error('Файл на сайте изменился. Проверьте издание '+name)
      fs.copyFileSync(tmp,file,fs.constants.COPYFILE_EXCL)
    } finally { fs.rmSync(tmp,{force:true}) }
  }
  if (digest(file)!==hash) throw Error('Проверьте локальный файл '+file)
  console.log('OK',name)
}
if (urls.length!==files.length) throw Error('Проверьте адреса PDF в library.js')
fs.mkdirSync(path.join(base,'library','pdf'),{recursive:true})
Promise.all(files.map(restore)).catch(e=>{console.error(e);process.exitCode=1})
