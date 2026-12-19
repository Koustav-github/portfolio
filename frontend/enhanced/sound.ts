/**
 * The enhanced site's sound, synthesised as it plays: a low room tone, air
 * that moves with the scroll, the hiss of hot metal, and struck chrome.
 * It exists only once someone turns it on.
 */
export function createSound() {
  const ctx = new AudioContext();
  const master = new GainNode(ctx, { gain: 0 });
  const limit = new DynamicsCompressorNode(ctx, { threshold: -14, ratio: 6 });
  master.connect(limit).connect(ctx.destination);
  master.gain.linearRampToValueAtTime(0.8, ctx.currentTime + 1.2);

  const noise = new AudioBuffer({ length: ctx.sampleRate * 2, sampleRate: ctx.sampleRate });
  const white = noise.getChannelData(0);
  for (let i = 0; i < white.length; i++) white[i] = Math.random() * 2 - 1;

  // a large, dark room
  const room = new AudioBuffer({ length: ctx.sampleRate * 3, numberOfChannels: 2, sampleRate: ctx.sampleRate });
  for (let c = 0; c < 2; c++) {
    const d = room.getChannelData(c);
    let low = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length;
      low += (Math.random() * 2 - 1 - low) * (0.5 - 0.4 * t); // the tail loses its highs first
      d[i] = low * (1 - t) ** 3;
    }
  }
  const hall = new ConvolverNode(ctx, { buffer: room });
  const wet = new GainNode(ctx, { gain: 0.5 });
  hall.connect(wet).connect(master);

  // room tone
  const tone = new GainNode(ctx, { gain: 0.05 });
  const dull = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 240 });
  dull.connect(tone);
  tone.connect(master);
  tone.connect(hall);
  for (const [frequency, detune] of [[55, -4], [55, 5], [82.4, 0], [110, 3]]) {
    const o = new OscillatorNode(ctx, { type: "triangle", frequency, detune });
    o.connect(dull);
    o.start();
  }

  // a noise loop through a filter, silent until something turns it up
  const hiss = (type: BiquadFilterType, frequency: number, Q: number) => {
    const source = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
    const filter = new BiquadFilterNode(ctx, { type, frequency, Q });
    const gain = new GainNode(ctx, { gain: 0 });
    source.connect(filter).connect(gain);
    gain.connect(master);
    gain.connect(hall);
    source.start();
    return { filter, gain };
  };
  const air = hiss("bandpass", 300, 0.8);
  const heat = hiss("highpass", 5200, 0.4);
  const gather = hiss("bandpass", 180, 4);

  const to = (p: AudioParam, value: number, ease = 0.09) => p.setTargetAtTime(value, ctx.currentTime, ease);

  return {
    /** Every frame. `rush` is how fast the page or the pointer moves; all run 0 to 1. */
    update(rush: number, hot: number, held: number) {
      to(air.gain.gain, rush * 0.16);
      to(air.filter.frequency, 260 + rush * 1100);
      to(heat.gain.gain, hot * 0.035, 0.03);
      to(gather.gain.gain, held * 0.3);
      to(gather.filter.frequency, 140 + held * 620, 0.4);
      to(dull.frequency, 240 + rush * 260 + held * 420, 0.3);
    },
    /** Dust let go. */
    burst() {
      const t = ctx.currentTime;
      const s = new AudioBufferSourceNode(ctx, { buffer: noise });
      const f = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 5000 });
      const g = new GainNode(ctx, { gain: 0.34 });
      f.frequency.exponentialRampToValueAtTime(120, t + 1.3);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
      s.connect(f).connect(g);
      g.connect(master);
      g.connect(hall);
      s.start(t);
      s.stop(t + 1.6);
      const thump = new OscillatorNode(ctx, { frequency: 95 });
      const tg = new GainNode(ctx, { gain: 0.5 });
      thump.frequency.exponentialRampToValueAtTime(34, t + 0.45);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      thump.connect(tg).connect(master);
      thump.start(t);
      thump.stop(t + 0.75);
    },
    /** Struck metal. The partials are a bar's, which is why it doesn't sound like a note. */
    ring(force: number) {
      const t = ctx.currentTime;
      [1, 2.76, 5.4, 8.93].forEach((ratio, i) => {
        const o = new OscillatorNode(ctx, { frequency: 310 * ratio * (1 + (Math.random() - 0.5) * 0.004) });
        const g = new GainNode(ctx, { gain: (0.07 * force) / (i + 1) });
        const long = 2.6 / (i + 1);
        g.gain.exponentialRampToValueAtTime(0.0001, t + long);
        o.connect(g);
        g.connect(master);
        g.connect(hall);
        o.start(t);
        o.stop(t + long);
      });
    },
    rest(on: boolean) {
      if (on && ctx.state === "running") ctx.suspend();
      else if (!on && ctx.state === "suspended") ctx.resume();
    },
    stop() {
      master.gain.cancelScheduledValues(ctx.currentTime);
      to(master.gain, 0, 0.08);
      setTimeout(() => ctx.close(), 400);
    },
  };
}

export type Sound = ReturnType<typeof createSound>;
