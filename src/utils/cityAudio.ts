// Procedural Web Audio API Coastal Synthwave / Chill Music Engine (zero external MP3/404 dependencies)

interface ChordVoicing {
  bass: number;
  pad: number[];
  arp: number[];
}

// Warm Vice Coastal progression: Dmaj9 -> Bm9 -> Gmaj7 -> A6
const COASTAL_PROGRESSION: ChordVoicing[] = [
  {
    bass: 73.42, // D2
    pad: [146.83, 220.0, 277.18, 329.63], // D3, A3, C#4, E4
    arp: [293.66, 369.99, 440.0, 554.37, 659.25, 554.37, 440.0, 369.99],
  },
  {
    bass: 61.74, // B1
    pad: [123.47, 185.0, 220.0, 277.18], // B2, F#3, A3, C#4
    arp: [246.94, 293.66, 369.99, 440.0, 554.37, 440.0, 369.99, 293.66],
  },
  {
    bass: 98.0, // G2
    pad: [196.0, 246.94, 293.66, 369.99], // G3, B3, D4, F#4
    arp: [293.66, 369.99, 392.0, 493.88, 587.33, 493.88, 392.0, 369.99],
  },
  {
    bass: 110.0, // A2
    pad: [164.81, 220.0, 277.18, 369.99], // E3, A3, C#4, F#4
    arp: [277.18, 329.63, 440.0, 554.37, 659.25, 554.37, 440.0, 329.63],
  },
];

const EIGHTH_NOTE_MS = 326; // ~92 BPM relaxed coastal groove

export class ProceduralCityAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private delayFeedback: GainNode | null = null;
  private isMuted = true;
  private initialized = false;
  private stepInterval: number | null = null;
  private stepIndex = 0;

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

    // Gentle mastering compressor for smooth listening across laptop & mobile speakers
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 20;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.25;
    compressor.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(compressor);

    const musicBus = ctx.createGain();
    musicBus.gain.value = 0.85;
    musicBus.connect(master);

    // Warm lowpass bus for lush synth pads
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 1150;
    padFilter.Q.value = 0.7;
    padFilter.connect(musicBus);

    // Subtle stereo-style echo delay for Rhodes/pluck melody sparkle
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.326;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1600;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.28;
    const delayWet = ctx.createGain();
    delayWet.gain.value = 0.24;

    delay.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delay);
    delayFilter.connect(delayWet);
    delayWet.connect(musicBus);

    this.ctx = ctx;
    this.masterGain = master;
    this.musicBus = musicBus;
    this.padFilter = padFilter;
    this.delayFeedback = delayFeedback;
    this.initialized = true;

    // Store delay node on filter target via helper closure in step scheduler
    this.scheduleLoop(delay);

    return ctx;
  }

  private scheduleLoop(echoNode: DelayNode) {
    if (this.stepInterval !== null) {
      clearInterval(this.stepInterval);
    }

    this.stepIndex = 0;
    this.stepInterval = window.setInterval(() => {
      if (!this.ctx || !this.musicBus || !this.padFilter || this.isMuted) return;
      if (this.ctx.state !== 'running') return;

      const stepInBar = this.stepIndex % 8;
      const barIndex = Math.floor(this.stepIndex / 8) % COASTAL_PROGRESSION.length;
      const chord = COASTAL_PROGRESSION[barIndex];
      const now = this.ctx.currentTime;

      // 1. Lush warm chord pad swelled once per bar (2.6s)
      if (stepInBar === 0) {
        this.triggerChordPad(chord.pad, now, (EIGHTH_NOTE_MS * 8) / 1000);
      }

      // 2. Warm rounded sub-bass groove on beats 1, 2-and, 3, and gentle turnaround on 4-and
      if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4 || stepInBar === 6) {
        const bassFreq = stepInBar === 6 ? chord.bass * 1.5 : chord.bass;
        const dur = stepInBar === 0 || stepInBar === 4 ? 0.56 : 0.32;
        this.triggerBassNote(bassFreq, now, dur, stepInBar === 0 ? 0.2 : 0.14);
      }

      // 3. Soft Rhodes/bell coastal arpeggio melody with gentle echo
      const arpPattern = [0, 2, 1, 3, 4, 2, 5, 3];
      const noteFreq = chord.arp[arpPattern[stepInBar] % chord.arp.length];
      const velocity = stepInBar % 2 === 0 ? 0.085 : 0.06;
      this.triggerPluckNote(noteFreq, now, 0.42, velocity, echoNode);

      // 4. Gentle warm soft kick pulse on beats 1 & 3 (musical lo-fi groove, zero harshness)
      if (stepInBar === 0 || stepInBar === 4) {
        this.triggerSoftKick(now);
      }

      this.stepIndex = (this.stepIndex + 1) % (COASTAL_PROGRESSION.length * 8);
    }, EIGHTH_NOTE_MS);
  }

  private triggerChordPad(freqs: number[], startTime: number, durationSec: number) {
    if (!this.ctx || !this.padFilter) return;
    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.padFilter) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.detune.setValueAtTime((idx - 1.5) * 4.5, startTime);

      const env = this.ctx.createGain();
      const peak = idx === 0 ? 0.065 : 0.045;
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peak, startTime + 0.55);
      env.gain.setValueAtTime(peak * 0.85, startTime + durationSec - 0.5);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec + 0.25);

      osc.connect(env);
      env.connect(this.padFilter);
      osc.start(startTime);
      osc.stop(startTime + durationSec + 0.3);
    });
  }

  private triggerBassNote(freq: number, startTime: number, durationSec: number, level: number) {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, startTime);
    filter.frequency.exponentialRampToValueAtTime(160, startTime + durationSec);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicBus);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.04);
  }

  private triggerPluckNote(
    freq: number,
    startTime: number,
    durationSec: number,
    level: number,
    echoNode: DelayNode
  ) {
    if (!this.ctx || !this.musicBus) return;
    const oscMain = this.ctx.createOscillator();
    oscMain.type = 'sine';
    oscMain.frequency.setValueAtTime(freq, startTime);

    const oscHarm = this.ctx.createOscillator();
    oscHarm.type = 'triangle';
    oscHarm.frequency.setValueAtTime(freq * 2, startTime);

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(0.22, startTime);
    harmGain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.14);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    oscMain.connect(env);
    oscHarm.connect(harmGain);
    harmGain.connect(env);

    env.connect(this.musicBus);
    env.connect(echoNode);

    oscMain.start(startTime);
    oscHarm.start(startTime);
    oscMain.stop(startTime + durationSec + 0.04);
    oscHarm.stop(startTime + durationSec + 0.04);
  }

  private triggerSoftKick(startTime: number) {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(108, startTime);
    osc.frequency.exponentialRampToValueAtTime(46, startTime + 0.14);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(0.18, startTime + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.2);

    osc.connect(env);
    env.connect(this.musicBus);
    osc.start(startTime);
    osc.stop(startTime + 0.22);
  }

  private applyMasterRamp(muted: boolean) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = muted ? 0 : 0.88;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(target, now + (muted ? 0.18 : 0.35));
  }

  private playWelcomeChord() {
    if (!this.ctx || !this.musicBus || this.isMuted) return;
    const now = this.ctx.currentTime;
    const chord = COASTAL_PROGRESSION[0];
    this.triggerChordPad(chord.pad, now, 2.5);
    this.triggerBassNote(chord.bass, now, 0.56, 0.18);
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
              this.playWelcomeChord();
            }
          })
          .catch(() => {
            // Ignore autoplay restriction errors if browser blocks audio
          });
      } else {
        this.applyMasterRamp(false);
        this.playWelcomeChord();
      }
      return;
    }

    this.applyMasterRamp(true);
  }

  // Retained as a clean no-op so vehicle boarding does not play mechanical engine SFX
  public playIgnition() {
    // Mechanical car/engine SFX intentionally removed in favor of pure background music
  }

  public updateTelemetry(_speedKmh: number, isNight: number, _isDriving: boolean) {
    if (!this.ctx || !this.initialized || this.isMuted) return;
    const now = this.ctx.currentTime;
    if (this.padFilter) {
      // Gently warm up the synth pad filter during Vice Night scenes
      const targetCutoff = 1280 - isNight * 280;
      this.padFilter.frequency.setTargetAtTime(targetCutoff, now, 0.45);
    }
    if (this.delayFeedback) {
      this.delayFeedback.gain.setTargetAtTime(0.26 + isNight * 0.08, now, 0.45);
    }
  }

  public dispose() {
    if (this.stepInterval !== null) {
      clearInterval(this.stepInterval);
      this.stepInterval = null;
    }
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
    }
    this.ctx = null;
    this.masterGain = null;
    this.musicBus = null;
    this.padFilter = null;
    this.delayFeedback = null;
    this.initialized = false;
  }
}
