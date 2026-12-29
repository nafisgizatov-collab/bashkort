const assert = require('node:assert/strict')
const {compact} = require('./pauses.cjs')

function fixture(channels, gap) {
  const stride = 2 * channels
  const bytes = stride * (16000 + gap)
  const wav = Buffer.alloc(44 + bytes)
  wav.write('RIFF')
  wav.writeUInt32LE(bytes + 36, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(channels, 22)
  wav.writeUInt32LE(8000, 24)
  wav.writeUInt32LE(8000 * stride, 28)
  wav.writeUInt16LE(stride, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(bytes, 40)
  for (let i = 0; i < 16000 + gap; i++) {
    if (i < 8000 || i >= 8000 + gap) wav.writeInt16LE(5000 + i % 2000, 44 + i*stride + stride-2)
  }
  return wav
}

for (const channels of [1,2]) {
  const short = fixture(channels, 5520)
  assert.deepEqual(compact(short).audio, short)
  const raw = fixture(channels, 8000)
  const {audio,report} = compact(raw)
  assert.equal(report.after, 2.54)
  assert.equal(report.edits.length, 1)
  assert.deepEqual(compact(raw, [[1.9,2.1]]).audio, raw)
  assert.deepEqual(compact(audio).audio, audio)
  const n = channels * 16000
  assert.deepEqual(audio.subarray(44,44+n), raw.subarray(44,44+n))
  assert.deepEqual(audio.subarray(-n), raw.subarray(-n))
  raw.writeInt16LE(600,44 + 12000*channels*2)
  assert.deepEqual(compact(raw).audio,raw)
  assert.throws(() => compact(raw, [[2,1]]))
  assert.throws(() => compact(raw.subarray(0,-1)))
}
