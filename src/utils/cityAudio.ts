// Procedural Web Audio API soundscape for Vice/Coastal City (zero external MP3/404 dependencies)

export class ProceduralCityAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oceanFilter: BiquadFilterNode | null = null;
  private trafficGain: GainNode | null = null;
  private padGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private isMuted = true;
  private initialized = false;
  private lfoInterval: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.initialized && this.ctx && this.ctx.state !== 'closed') {
      return this.ctx;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.2;
    compressor.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(compressor);

    // 1. Coastal Surf / Ocean Breeze (Audible Pink-ish Noise Buffer)
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      output[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.1848) * 0.22));
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    const oceanFilter = ctx.createBiquadFilter();
    oceanFilter.type = 'lowpass';
    oceanFilter.frequency.value = 540;
    oceanFilter.Q.value = 0.85;

    const oceanGain = ctx.createGain();
    oceanGain.gain.value = 0.34;
    noiseSrc.connect(oceanFilter);
    oceanFilter.connect(oceanGain);
    oceanGain.connect(master);
    noiseSrc.start();

    // 2. Distant Boulevard Urban Hum (audible on laptop & mobile speakers)
    const trafficOsc = ctx.createOscillator();
    trafficOsc.type = 'triangle';
    trafficOsc.frequency.value = 110;
    const trafficFilter = ctx.createBiquadFilter();
    trafficFilter.type = 'lowpass';
    trafficFilter.frequency.value = 260;
    const trafficGain = ctx.createGain();
    trafficGain.gain.value = 0.07;
    trafficOsc.connect(trafficFilter);
    trafficFilter.connect(trafficGain);
    trafficGain.connect(master);
    trafficOsc.start();

    // 3. Warm Vice Sunset / Night Synth Pad (Dmaj9 chord spanning 147Hz..587Hz)
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 1350;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.15;
    padFilter.connect(padGain);
    padGain.connect(master);

    [146.83, 220.0, 277.18, 329.63, 440.0, 587.33].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (idx - 2.5) * 5;
      const voiceGain = ctx.createGain();
      voiceGain.gain.value = idx >= 4 ? 0.38 : 0.7;
      osc.connect(voiceGain);
      voiceGain.connect(padFilter);
      osc.start();
    });

    // 4. Speed-Reactive Sports Car Engine Purr
    const engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 68;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 380;
    const engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);
    engineOsc.start();

    this.ctx = ctx;
    this.masterGain = master;
    this.oceanFilter = oceanFilter;
    this.trafficGain = trafficGain;
    this.padGain = padGain;
    this.engineOsc = engineOsc;
    this.engineGain = engineGain;
    this.initialized = true;

    // Gentle ocean wave swell modulation
    let wavePhase = 0;
    this.lfoInterval = window.setInterval(() => {
      if (!this.ctx || !this.oceanFilter || this.isMuted) return;
      wavePhase += 0.14;
      const cutoff = 480 + Math.sin(wavePhase) * 240;
      this.oceanFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.25);
    }, 150);

    return ctx;
  }

  private applyMasterRamp(muted: boolean) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = muted ? 0 : 0.85;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(target, now + (muted ? 0.15 : 0.3));
  }

  private playActivationChime() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    [587.33, 880.0].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t0 = now + i * 0.08;
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.14, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.26);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.28);
    });
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (!muted) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        void ctx
          .resume()
          .then(() => {
            if (!this.isMuted) {
              this.applyMasterRamp(false);
              this.playActivationChime();
            }
          })
          .catch(() => {
            // Ignore autoplay restriction errors if browser blocks audio
          });
      } else {
        this.applyMasterRamp(false);
        this.playActivationChime();
      }
      return;
    }

    this.applyMasterRamp(true);
  }

  public playIgnition() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const trigger = () => {
      if (!this.ctx || this.isMuted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(72, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.32);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.72);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
      osc.connect(gain);
      gain.connect(this.masterGain ?? this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.8);
    };
    if (ctx.state === 'suspended') {
      void ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  }

  public updateTelemetry(speedKmh: number, isNight: number, isDriving: boolean) {
    if (!this.ctx || !this.initialized || this.isMuted) return;
    const now = this.ctx.currentTime;
    if (this.engineOsc && this.engineGain) {
      const normalized = Math.min(1, speedKmh / 180);
      const targetFreq = 66 + normalized * 112;
      const targetVol = isDriving ? 0.03 + normalized * 0.09 : 0;
      this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
      this.engineGain.gain.setTargetAtTime(targetVol, now, 0.12);
    }
    if (this.padGain && this.trafficGain) {
      this.padGain.gain.setTargetAtTime(0.14 + isNight * 0.06, now, 0.4);
      this.trafficGain.gain.setTargetAtTime(0.075 - isNight * 0.025, now, 0.4);
    }
  }

  public dispose() {
    if (this.lfoInterval !== null) {
      clearInterval(this.lfoInterval);
      this.lfoInterval = null;
    }
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
    }
    this.ctx = null;
    this.masterGain = null;
    this.oceanFilter = null;
    this.trafficGain = null;
    this.padGain = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.initialized = false;
  }
}
