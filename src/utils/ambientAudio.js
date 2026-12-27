const CHORDS = [
  [174.61, 220.0, 261.63, 329.63, 392.0],
  [130.81, 196.0, 246.94, 293.66, 329.63],
  [220.0, 261.63, 329.63, 392.0, 493.88],
  [196.0, 246.94, 293.66, 349.23, 440.0],
]

export class AmbientAudio {
  constructor() {
    this.ctx = null
    this.master = null
    this.enabled = false
    this.timer = null
    this.step = 0
  }

  async toggle() {
    if (!this.ctx) this._init()
    if (this.ctx.state === 'suspended') await this.ctx.resume()
    this.enabled = !this.enabled
    const now = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setValueAtTime(this.master.gain.value, now)
    this.master.gain.linearRampToValueAtTime(this.enabled ? 0.16 : 0.0, now + 1.1)
    if (this.enabled) {
      this._schedulePulse()
    } else if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
    return this.enabled
  }

  _init() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    this.ctx = new AudioCtx()
    this.master = this.ctx.createGain()
    this.master.gain.value = 0

    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 950
    filter.Q.value = 0.7

    this.padGain = this.ctx.createGain()
    this.padGain.gain.value = 0.45
    this.padGain.connect(filter)
    filter.connect(this.master)
    this.master.connect(this.ctx.destination)

    this.oscs = [130.81, 196.0, 261.63, 329.63].map((freq, idx) => {
      const osc = this.ctx.createOscillator()
      const g = this.ctx.createGain()
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle'
      osc.frequency.value = freq
      osc.detune.value = (idx - 1.5) * 4.5
      g.gain.value = 0.18 / (idx + 1)
      osc.connect(g)
      g.connect(this.padGain)
      osc.start()
      return osc
    })
  }

  _schedulePulse() {
    if (this.timer) clearInterval(this.timer)
    this._playChime()
    this.timer = setInterval(() => {
      if (this.enabled) this._playChime()
    }, 3400)
  }

  _playChime() {
    if (!this.ctx || !this.enabled) return
    const chord = CHORDS[Math.floor(this.step / 3) % CHORDS.length]
    const freq = chord[this.step % chord.length] * (this.step % 2 === 0 ? 2 : 1)
    this.step++

    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.18)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.8)

    osc.connect(gain)
    gain.connect(this.master)
    osc.start(now)
    osc.stop(now + 4.0)
  }

  dispose() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    if (this.ctx) {
      this.ctx.close().catch(() => {})
      this.ctx = null
    }
  }
}
