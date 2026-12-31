// Two reusable mono buffers keep the effects local and free of network latency.
function makeBuffers(ctx: AudioContext) {
  const rate = ctx.sampleRate
  const noise = ctx.createBuffer(1, rate, rate)
  const room = ctx.createBuffer(1, 9 * rate, rate)
  const grain = noise.getChannelData(0)
  const air = room.getChannelData(0)
  for (let i = 0; i < grain.length; i++) grain[i] = Math.random() * 2 - 1

  // A low, slowly breathing room tone with occasional soft candle sputters.
  const midCut = 1 - Math.exp(-6500 / rate)
  const lowCut = 1 - Math.exp(-880 / rate)
  const decay = Math.exp(-95 / rate)
  let mid = 0, low = 0, ember = 0
  for (let i = 0; i < air.length; i++) {
    mid += midCut * (Math.random() * 2 - 1 - mid)
    low += lowCut * (mid - low)
    ember *= decay
    if (Math.random() < 1.3 / rate) ember = Math.random() * 0.068
    const edge = Math.min(1, i / 512, (air.length - 1 - i) / 512)
    air[i] = edge * (low * (0.065 + 0.013 * Math.sin(i * 1.8 / rate)) + mid * ember)
  }
  return { noise, room }
}

export class LetterSound {
  private ctx: AudioContext | undefined
  private buffers: ReturnType<typeof makeBuffers> | undefined
  private output: GainNode | undefined
  private ambience: AudioBufferSourceNode | undefined
  private revision = 0
  private lastTouch = -Infinity
  private alternating = false

  // Call directly in the sound button's click handler to preserve user activation.
  async setEnabled(enabled: boolean): Promise<boolean> {
    const revision = ++this.revision
    if (!enabled) {
      this.mute()
      return false
    }
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        this.output = undefined
        this.ambience = undefined
        this.ctx = new AudioContext()
        this.buffers = undefined
      }
      const ctx = this.ctx
      if (ctx.state !== 'running') await ctx.resume()
      if (revision !== this.revision) return !!this.output
      if (ctx.state !== 'running') {
        this.mute()
        return false
      }
      if (this.output) return true

      this.buffers ??= makeBuffers(ctx)
      this.output = ctx.createGain()
      this.output.gain.value = 0
      this.output.gain.setTargetAtTime(0.85, ctx.currentTime, 0.015)
      this.output.connect(ctx.destination)
      const room = ctx.createBufferSource()
      room.buffer = this.buffers.room
      room.loop = true
      room.connect(this.output)
      room.start()
      this.ambience = room
      return true
    } catch {
      if (revision === this.revision) this.mute()
      return !!this.output
    }
  }

  private mute() {
    if (!this.output || !this.ctx) return
    const now = this.ctx.currentTime
    const old = this.output
    old.gain.setTargetAtTime(0, now, 0.005)
    // Each enable gets a fresh bus so old tails cannot leak into the next listen.
    if (this.ambience) {
      this.ambience.onended = () => old.disconnect()
      this.ambience.stop(now + 0.04)
    } else {
      old.disconnect()
    }
    this.ambience = undefined
    this.output = undefined
    this.lastTouch = -Infinity
  }

  dispose() {
    this.revision++
    this.mute()
    if (this.ctx && this.ctx.state !== 'closed') void this.ctx.close().catch(() => {})
    this.ctx = undefined
    this.buffers = undefined
  }

  // A damped resonance for the clock mechanism, wax impacts and bell partials.
  private tone(delay: number, length: number, hz: number, level: number) {
    const ctx = this.ctx
    if (!ctx || !this.output || ctx.state !== 'running') return
    const t = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(level, t + Math.min(length / 15, 0.008))
    gain.gain.exponentialRampToValueAtTime(0.00001, t + length)
    osc.connect(gain).connect(this.output)
    osc.start(t)
    osc.stop(t + length)
  }

  // Sweeping the centre frequency follows the pressure and speed of each fold.
  private friction(delay: number, length: number, from: number, to: number, level: number, rise = 0.08) {
    const ctx = this.ctx
    if (!ctx || !this.output || !this.buffers || ctx.state !== 'running') return
    const t = ctx.currentTime + delay
    const src = ctx.createBufferSource()
    const band = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    src.buffer = this.buffers.noise
    band.type = 'bandpass'
    band.Q.value = 0.85
    band.frequency.setValueAtTime(from, t)
    band.frequency.exponentialRampToValueAtTime(to, t + length)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(level, t + length * rise)
    gain.gain.linearRampToValueAtTime(level * 0.4, t + length * 0.63)
    gain.gain.exponentialRampToValueAtTime(0.00001, t + length)
    src.connect(band).connect(gain).connect(this.output)
    src.start(t, Math.random() * (src.buffer.duration - length), length)
  }

  tick() {
    this.alternating = !this.alternating
    this.friction(0, 0.018, 3050, 1400, 0.065)
    this.tone(0.003, 0.048, this.alternating ? 1060 : 890, 0.018)
  }

  chime() {
    this.friction(0, 0.07, 2400, 560, 0.085)
    // Slightly detuned and inharmonic modes of a single struck bell.
    this.tone(0, 5.8, 227, 0.047)
    this.tone(0, 5.1, 451, 0.086)
    this.tone(0, 4.4, 452.3, 0.031)
    this.tone(0, 3.2, 541, 0.023)
    this.tone(0, 2.8, 907, 0.026)
    this.tone(0, 1.5, 1238, 0.012)
    this.tone(0, 0.82, 1881, 0.004)
  }

  handle(strength = 0.5) {
    if (!this.ctx || !this.output || this.ctx.currentTime - this.lastTouch < 0.115) return
    this.lastTouch = this.ctx.currentTime
    const pressure = Math.min(1, Math.max(0, strength))
    this.friction(0, 0.18, 650 + Math.random() * 450, 1800, 0.026 + pressure * 0.075, 0.3)
  }

  crack() {
    this.friction(0, 0.034, 4800, 1250, 0.31, 0.015)
    this.tone(0, 0.082, 370, 0.11)
    this.friction(0.031, 0.055, 3300, 700, 0.17)
    this.friction(0.084, 0.036, 4900, 2100, 0.085)
    this.friction(0.145, 0.072, 2400, 1450, 0.052)
  }

  flap() {
    this.friction(0, 0.09, 3000, 1350, 0.085)
    this.friction(0.03, 0.48, 420, 1600, 0.125, 0.34)
    this.friction(0.32, 0.16, 1750, 600, 0.073)
  }

  slide() {
    this.friction(0, 0.63, 1100, 2000, 0.087, 0.29)
    this.friction(0.16, 0.55, 3200, 850, 0.042, 0.42)
    this.friction(0.52, 0.19, 1200, 450, 0.085)
  }

  unfold() {
    this.friction(0, 0.29, 950, 3100, 0.092, 0.24)
    this.friction(0.12, 0.08, 3600, 900, 0.1)
    this.friction(0.17, 0.43, 1550, 360, 0.106, 0.3)
  }
}
