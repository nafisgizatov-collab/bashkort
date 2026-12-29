// node scripts/stanzas.cjs episodes/NN-title/reading-v01.json
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {createHash} = require('node:crypto')
const {readPCM16} = require('./pauses.cjs')
const hash = data => createHash('sha256').update(data).digest('hex')

function assemble(plan, approvedReport) {
  assert(plan && /\.json$/i.test(plan), 'Provide a reading plan (.json)')
  const base = path.dirname(plan)
  const output = plan.replace(/\.json$/i,'.wav')
  const report = output + '.json'
  assert(!fs.existsSync(output) && !fs.existsSync(report), 'Choose a new version')
  const {takes,gapsMs} = JSON.parse(fs.readFileSync(plan,'utf8').replace(/^\uFEFF/,''))
  const poem = fs.readFileSync(path.join(base,'poem.txt'),'utf8').trim()
  const stanzas = poem.split(/\r?\n(?:[ \t]*\r?\n)+/)
  assert(poem && Array.isArray(takes) && takes.length === stanzas.length, 'One take per stanza')
  assert(Array.isArray(gapsMs) && gapsMs.length === takes.length-1, 'One gap between adjacent stanzas')
  const chunks = [], timeline = []
  let rate, channels, cursor = 0, line = 1
  for (const [i,file] of takes.entries()) {
    const wav = fs.readFileSync(path.resolve(base,file))
    const audio = readPCM16(wav)
    if (!i) ({rate,channels} = audio)
    assert(audio.rate === rate && audio.channels === channels, 'Different PCM formats')
    const gapMs = i === takes.length-1 ? 0 : gapsMs[i]
    assert(Number.isSafeInteger(gapMs) && gapMs >= 0, 'Use nonnegative integer milliseconds')
    const gapFrames = Math.round(gapMs * rate / 1000)
    const start = cursor
    cursor += audio.frames
    assert((cursor+gapFrames)*audio.stride <= 0xffffffff-36, 'Recording too long')
    const last = line + stanzas[i].split(/\r?\n/).length - 1
    timeline.push({stanza:i+1,lines:[line,last],file,sha256:hash(wav),
      startSeconds:start/rate,endSeconds:cursor/rate,gapMs,gapFrames})
    line = last + 1
    chunks.push(audio.data,Buffer.alloc(gapFrames*audio.stride))
    cursor += gapFrames
  }
  if (approvedReport) {
    const accepted = JSON.parse(fs.readFileSync(approvedReport,'utf8'))
    assert.deepEqual(timeline.map(t=>t.sha256), accepted.timeline.map(t=>t.sha256),
      'Stanza audio or order differs from the accepted reading')
  }
  const size = cursor*channels*2
  const header = Buffer.alloc(44)
  header.write('RIFF',0)
  header.writeUInt32LE(size+36,4)
  header.write('WAVEfmt ',8)
  header.writeUInt32LE(16,16)
  header.writeUInt16LE(1,20)
  header.writeUInt16LE(channels,22)
  header.writeUInt32LE(rate,24)
  header.writeUInt32LE(rate*channels*2,28)
  header.writeUInt16LE(channels*2,32)
  header.writeUInt16LE(16,34)
  header.write('data',36)
  header.writeUInt32LE(size,40)
  const recording = Buffer.concat([header,...chunks])
  const info = {sha256:hash(recording),rate,channels,durationSeconds:cursor/rate,timeline}
  fs.writeFileSync(output,recording,{flag:'wx'})
  fs.writeFileSync(report,JSON.stringify(info,null,2)+'\n',{flag:'wx'})
  return info
}
if (require.main === module) console.log(assemble(process.argv[2],process.argv[3]))
module.exports = {assemble}
