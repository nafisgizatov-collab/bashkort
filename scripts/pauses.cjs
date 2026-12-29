// Clean speech only. All channels share the same edit points.
const fs = require('node:fs')
const assert = require('node:assert/strict')

function readPCM16(wav) {
  const tag = i => wav.toString('ascii', i, i + 4)
  assert(tag(0) === 'RIFF' && tag(8) === 'WAVE' && wav.readUInt32LE(4) + 8 === wav.length, 'Invalid WAV')
  let fmt, data
  for (let i = 12; i < wav.length;) {
    const n = wav.readUInt32LE(i + 4)
    assert(i + 8 + n <= wav.length, 'Truncated WAV')
    if (tag(i) === 'fmt ') fmt = wav.subarray(i + 8, i + 8 + n)
    if (tag(i) === 'data') {
      assert(!data, 'Multiple data chunks')
      data = wav.subarray(i + 8, i + 8 + n)
    }
    i += 8 + n + n % 2
  }
  assert(fmt && data?.length && fmt.readUInt16LE(0) === 1 && fmt.readUInt16LE(14) === 16, 'Expected PCM16 WAV')
  const rate = fmt.readUInt32LE(4), channels = fmt.readUInt16LE(2), stride = channels * 2
  const frames = data.length / stride
  assert([1, 2].includes(channels) && rate >= 8000 && rate <= 192000 &&
    fmt.readUInt16LE(12) === stride && Number.isInteger(frames), 'Invalid audio format')
  return {fmt,data,rate,channels,stride,frames}
}

function compact(wav, protect = []) {
  const {fmt,data,rate,channels,stride,frames} = readPCM16(wav)
  for (const [a,b] of protect) assert(a >= 0 && b > a && b <= frames / rate, 'Invalid protected interval')
  const sample = i => data.readInt16LE(i * 2)
  const block = Math.round(rate * .01)
  const fade = Math.round(rate * .008)
  const quiet = i => {
    const end = Math.min(i + block, frames)
    for (let c = 0; c < channels; c++) {
      let sum = 0
      for (let j = i; j < end; j++) {
        const x = sample(j * channels + c) / 32768
        if (Math.abs(x) > .012) return false
        sum += x * x
      }
      if (sum > (end - i) * .004 ** 2) return false
    }
    return true
  }
  let peak = 0
  for (let i = 0; i < frames * channels; i++) peak = Math.max(peak, Math.abs(sample(i)))
  assert(peak >= 3277, 'Too quiet for safe detection. Check recording level.')
  const parts = [], edits = [], skipped = []
  let cursor = 0, removed = 0
  for (let i = 0; i < frames;) {
    if (!quiet(i)) { i += block; continue }
    const start = i
    while (i < frames && quiet(i)) i += block
    const end = Math.min(frames, i)
    const duration = (end - start) / rate
    if (duration < .70) continue
    const gap = {start: start / rate, end: end / rate}
    if (protect.some(([a,b]) => a < gap.end && b > gap.start)) {
      skipped.push(gap)
      continue
    }
    // Keep both margins. Longer internal pauses retain more of their original rhythm.
    const keep = start === 0 ? .20 : end === frames ? .40 : Math.min(.68, .48 + .20 * (duration - .70))
    const cut = end - start - Math.round(keep * rate)
    const left = start + Math.floor((end - start - cut - fade) / 2)
    const right = left + cut
    const join = Buffer.alloc(fade * stride)
    for (let j = 0; j < fade * channels; j++) {
      const t = Math.floor(j / channels) / (fade - 1)
      join.writeInt16LE(Math.round((1-t)*sample(left*channels+j) + t*sample(right*channels+j)), j*2)
    }
    parts.push(data.subarray(cursor * stride, left * stride), join)
    edits.push({...gap, leftFrame:left, rightFrame:right, joinSeconds:(left-removed)/rate, removedSeconds:cut/rate})
    removed += cut
    cursor = right + fade
  }
  parts.push(data.subarray(cursor * stride))
  const report = {rate, channels, fadeFrames:fade, before:frames/rate, after:(frames-removed)/rate, protect, skipped, edits}
  if (!removed) return {audio:wav, report}
  // Rebuild the header so stale timestamps and cue chunks cannot survive an edit.
  const header = Buffer.alloc(44)
  header.write('RIFF')
  header.writeUInt32LE(36 + (frames-removed)*stride, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  fmt.copy(header, 20, 0, 16)
  header.write('data', 36)
  header.writeUInt32LE((frames-removed)*stride, 40)
  return {audio:Buffer.concat([header,...parts]), report}
}

if (require.main === module) {
  const [src, dst, ...ranges] = process.argv.slice(2)
  assert(src && /\.wav$/i.test(dst), 'node scripts/pauses.cjs raw.wav take.wav [start-end ...]')
  const protect = ranges.map(s => {
    assert(/^\d+(\.\d+)?-\d+(\.\d+)?$/.test(s), 'Use seconds, e.g. 2.3-3.1')
    return s.split('-').map(Number)
  })
  const {audio,report} = compact(fs.readFileSync(src), protect)
  const log = dst + '.json'
  assert(!fs.existsSync(log) && !fs.existsSync(dst), 'Choose a new take name')
  fs.writeFileSync(dst, audio, {flag:'wx'})
  fs.writeFileSync(log, JSON.stringify({src,dst,...report},null,2)+'\n', {flag:'wx'})
  console.log(report.before, '→', report.after, 's', report.edits.length, 'edits', log)
}
module.exports = {compact,readPCM16}
