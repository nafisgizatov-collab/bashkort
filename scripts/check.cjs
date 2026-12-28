const fs = require('node:fs')
const assert = require('node:assert/strict')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
process.chdir(path.join(__dirname,'..'))
const read = f=>fs.readFileSync(f,'utf8')
for (const name of ['yan-story','yan-art','yan-motion','yan-review','release-review']) {
  const dir='.agents/skills/'+name
  assert(read(dir+'/SKILL.md').includes('name: '+name),name)
  assert(read(dir+'/agents/openai.yaml').includes('display_name:'),name)
  assert(read('AGENTS.md').includes(dir+'/SKILL.md'),name)
}
const html = read('Yanhurat.html')
assert(html.includes(read('treasures.js')))
const sheets=JSON.parse(html.match(/window\.treasureSheets=(\[[^<]+\])<\/script>/)[1])
for(const [i,file] of ['treasures.png','treasures-2.png'].entries()){
 assert(sheets[i]==='data:image/png;base64,'+fs.readFileSync(file).toString('base64'),file)
}
assert(!html.includes('window.familyPhotos='),'Семейные фотографии должны оставаться локальными')
for (const file of ['app.js','library.js','characters.js','scripts/episode.cjs','scripts/sources.cjs']) {
  execFileSync(process.execPath,['--check',file])
}
for (const file of ['library.js','app.js','style.css']) assert(html.includes(read(file).replaceAll('art.svg', 'data:image/svg+xml;base64,'+fs.readFileSync('art.svg').toString('base64'))),file)
assert(html.includes(read('characters.js')))
const portraits = JSON.parse(html.match(/window\.castImages=(\{[^<]+\})<\/script>/)[1])
for(const [file,data] of Object.entries(portraits)) assert.equal(data.split(',')[1],fs.readFileSync(file).toString('base64'),file)
for(let i=4;i<=9;i++) assert(portraits['characters/'+i+'.png'])
for(const file of ['characters/cast-v02.png','episodes/01-almagastar/board-v01.png','template/index.jsx','template/episode.md']) assert(fs.statSync(file).size>0,file)
const lock = require('../package-lock.json')
for(const cpu of ['arm64','x64']) assert(lock.packages['node_modules/@remotion/compositor-darwin-'+cpu],cpu)
console.log('OK · 5 навыков, каталог персонажей, библиотека, шаблон, зависимости macOS')
