import { AgeId } from '../models/ageConfig';

/**
 * Background tunes, played live with the Web Audio API (no audio files to download).
 * Each age has its own eight-bar loop. Notes are MIDI numbers, eight steps to the bar.
 */
interface Tune {
  bpm: number;
  /** One chord per bar; the first note is also the bass note. */
  chords: number[][];
  /** Eight steps per bar, `0` is a rest. */
  melody: number[][];
  lead: OscillatorType;
  /** Seconds a melody note rings. */
  ring: number;
  /** Steps in the bar with a drum hit. */
  kick: number[];
  hat: number[];
  arpeggio: boolean;
}

const STEPS_PER_BAR = 8;
const LOOKAHEAD_SECONDS = 0.3;
const SCHEDULER_MS = 100;
const MASTER_VOLUME = 0.32;

const tunes: Record<AgeId, Tune> = {
  // hand drums and a thumb piano
  dawn: {
    bpm: 84,
    chords: [
      [50, 57, 66],
      [43, 59, 62],
      [47, 59, 66],
      [45, 57, 64],
      [50, 57, 66],
      [43, 59, 62],
      [45, 57, 64],
      [50, 57, 66],
    ],
    melody: [
      [74, 0, 78, 0, 81, 0, 78, 76],
      [74, 0, 71, 0, 74, 0, 0, 0],
      [71, 0, 74, 0, 78, 0, 76, 74],
      [76, 0, 0, 0, 69, 0, 71, 0],
      [74, 0, 78, 0, 81, 0, 83, 81],
      [78, 0, 76, 0, 74, 0, 0, 0],
      [71, 0, 74, 76, 78, 0, 76, 0],
      [74, 0, 0, 0, 0, 0, 0, 0],
    ],
    lead: 'sine',
    ring: 0.9,
    kick: [0, 3, 6],
    hat: [],
    arpeggio: false,
  },
  // mellow late-evening city beat
  city: {
    bpm: 78,
    chords: [
      [41, 57, 60, 64],
      [40, 55, 59, 62],
      [38, 57, 60, 65],
      [36, 55, 59, 64],
      [41, 57, 60, 64],
      [40, 55, 59, 62],
      [45, 55, 60, 64],
      [43, 55, 59, 62],
    ],
    melody: [
      [76, 0, 0, 72, 0, 69, 0, 0],
      [74, 0, 0, 71, 0, 67, 0, 0],
      [72, 0, 69, 0, 65, 0, 69, 0],
      [71, 0, 0, 0, 67, 0, 0, 0],
      [76, 0, 0, 77, 0, 76, 0, 72],
      [74, 0, 71, 0, 0, 67, 0, 0],
      [72, 0, 76, 0, 81, 0, 79, 0],
      [79, 0, 0, 74, 0, 0, 0, 0],
    ],
    lead: 'triangle',
    ring: 0.8,
    kick: [0, 5],
    hat: [2, 4, 6],
    arpeggio: false,
  },
  // wide open and quiet
  frontier: {
    bpm: 66,
    chords: [
      [45, 57, 60, 64],
      [41, 57, 60, 65],
      [36, 55, 60, 64],
      [43, 55, 59, 62],
      [45, 57, 60, 64],
      [41, 57, 60, 65],
      [43, 55, 59, 62],
      [45, 57, 60, 64],
    ],
    melody: [
      [69, 0, 0, 0, 76, 0, 0, 0],
      [72, 0, 0, 0, 0, 0, 69, 0],
      [67, 0, 0, 0, 76, 0, 0, 74],
      [74, 0, 0, 0, 0, 0, 0, 0],
      [69, 0, 0, 0, 76, 0, 77, 0],
      [81, 0, 0, 0, 77, 0, 0, 0],
      [79, 0, 0, 74, 0, 0, 71, 0],
      [72, 0, 0, 0, 0, 0, 0, 0],
    ],
    lead: 'sine',
    ring: 2,
    kick: [0],
    hat: [],
    arpeggio: false,
  },
  // shimmering arpeggios under a slow lead
  space: {
    bpm: 96,
    chords: [
      [37, 61, 64, 68],
      [45, 61, 64, 69],
      [40, 59, 64, 68],
      [47, 59, 63, 66],
      [37, 61, 64, 68],
      [45, 61, 64, 69],
      [40, 59, 64, 68],
      [47, 59, 63, 66],
    ],
    melody: [
      [80, 0, 0, 0, 0, 0, 83, 0],
      [81, 0, 0, 0, 76, 0, 0, 0],
      [83, 0, 0, 0, 0, 0, 80, 0],
      [78, 0, 0, 0, 0, 0, 0, 0],
      [80, 0, 0, 0, 85, 0, 0, 0],
      [88, 0, 0, 0, 0, 0, 85, 0],
      [83, 0, 0, 0, 80, 0, 0, 0],
      [78, 0, 0, 0, 75, 0, 0, 0],
    ],
    lead: 'triangle',
    ring: 1.6,
    kick: [0, 4],
    hat: [],
    arpeggio: true,
  },
  // hopeful and floating, in E
  stars: {
    bpm: 92,
    chords: [
      [40, 56, 59, 66],
      [45, 57, 61, 64],
      [37, 56, 59, 64],
      [47, 57, 59, 66],
      [40, 56, 59, 66],
      [45, 57, 61, 64],
      [42, 57, 61, 64],
      [47, 57, 59, 66],
    ],
    melody: [
      [76, 0, 0, 80, 0, 0, 83, 0],
      [81, 0, 0, 80, 0, 76, 0, 0],
      [75, 0, 0, 76, 0, 0, 80, 0],
      [78, 0, 0, 0, 0, 0, 71, 0],
      [76, 0, 0, 80, 0, 0, 88, 0],
      [85, 0, 0, 83, 0, 81, 0, 0],
      [80, 0, 0, 81, 0, 0, 78, 0],
      [76, 0, 0, 0, 0, 0, 0, 0],
    ],
    lead: 'triangle',
    ring: 1.6,
    kick: [0, 4],
    hat: [2, 6],
    arpeggio: true,
  },
  // slow and weightless, chords that never quite come home
  beyond: {
    bpm: 58,
    chords: [
      [38, 57, 61, 64],
      [46, 57, 62, 65],
      [43, 57, 59, 66],
      [36, 55, 59, 66],
      [38, 57, 61, 64],
      [46, 57, 62, 65],
      [40, 55, 59, 66],
      [45, 55, 59, 64],
    ],
    melody: [
      [81, 0, 0, 0, 78, 0, 85, 0],
      [84, 0, 0, 0, 0, 0, 77, 0],
      [78, 0, 0, 0, 74, 0, 81, 0],
      [79, 0, 0, 0, 0, 0, 0, 0],
      [81, 0, 0, 0, 78, 0, 88, 0],
      [86, 0, 0, 84, 0, 0, 81, 0],
      [79, 0, 0, 0, 78, 0, 0, 0],
      [76, 0, 0, 0, 0, 0, 0, 0],
    ],
    lead: 'sine',
    ring: 2.6,
    kick: [0],
    hat: [4],
    arpeggio: true,
  },
};

const toFrequency = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

interface Voice {
  midi: number;
  time: number;
  length: number;
  volume: number;
  type: OscillatorType;
  attack?: number;
  echo?: boolean;
}

export class MusicEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private echo: DelayNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: number | undefined;
  private step = 0;
  private nextStepTime = 0;
  private age: AgeId = 'dawn';

  /** Switch tune; the new one starts from its first bar. */
  setAge(age: AgeId): void {
    if (age !== this.age) {
      this.age = age;
      this.step = 0;
    }
  }

  /** Must be called from a user gesture the first time, or the browser blocks it. */
  start(): void {
    if (this.timer !== undefined || typeof AudioContext === 'undefined') {
      return;
    }
    const ctx = this.ctx ?? this.createContext();
    ctx.resume();
    this.master?.gain.cancelScheduledValues(ctx.currentTime);
    this.master?.gain.setTargetAtTime(MASTER_VOLUME, ctx.currentTime, 0.8);
    this.nextStepTime = ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), SCHEDULER_MS) as unknown as number;
  }

  stop(): void {
    if (this.timer === undefined || !this.ctx) {
      return;
    }
    clearInterval(this.timer);
    this.timer = undefined;
    this.master?.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
  }

  dispose(): void {
    this.stop();
    this.ctx?.close();
    this.ctx = null;
  }

  private createContext(): AudioContext {
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);

    this.echo = ctx.createDelay(1);
    this.echo.delayTime.value = 0.36;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.35;
    const wet = ctx.createGain();
    wet.gain.value = 0.4;
    this.echo.connect(feedback).connect(this.echo);
    this.echo.connect(wet).connect(this.master);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  private schedule(): void {
    if (!this.ctx) {
      return;
    }
    // after a throttled background tab, skip ahead instead of playing a burst of late notes
    this.nextStepTime = Math.max(this.nextStepTime, this.ctx.currentTime);
    while (this.nextStepTime < this.ctx.currentTime + LOOKAHEAD_SECONDS) {
      this.playStep(tunes[this.age], this.nextStepTime);
      this.nextStepTime += 30 / tunes[this.age].bpm;
      this.step = (this.step + 1) % (STEPS_PER_BAR * tunes[this.age].chords.length);
    }
  }

  private playStep(tune: Tune, time: number): void {
    const bar = Math.floor(this.step / STEPS_PER_BAR);
    const beat = this.step % STEPS_PER_BAR;
    const chord = tune.chords[bar];
    const barLength = (30 / tune.bpm) * STEPS_PER_BAR;

    if (beat === 0) {
      chord.slice(1).forEach((midi) => {
        this.note({ midi, time, length: barLength, volume: 0.05, type: 'triangle', attack: 0.5 });
      });
      this.note({ midi: chord[0], time, length: barLength * 0.7, volume: 0.2, type: 'sine' });
    }
    if (tune.arpeggio) {
      const midi = chord[1 + (beat % (chord.length - 1))] + (beat % 4 === 3 ? 12 : 0);
      this.note({ midi, time, length: 0.35, volume: 0.05, type: 'sawtooth', echo: true });
    }
    const melodyNote = tune.melody[bar][beat];
    if (melodyNote) {
      this.note({
        midi: melodyNote,
        time,
        length: tune.ring,
        volume: 0.13,
        type: tune.lead,
        echo: true,
      });
    }
    if (tune.kick.includes(beat)) {
      this.kick(time, beat === 0 ? 0.3 : 0.16);
    }
    if (tune.hat.includes(beat)) {
      this.hat(time);
    }
  }

  private note({ midi, time, length, volume, type, attack = 0.012, echo = false }: Voice): void {
    if (!this.ctx || !this.master || !this.echo) {
      return;
    }
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = toFrequency(midi);
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    osc.connect(filter).connect(gain).connect(this.master);
    if (echo) {
      gain.connect(this.echo);
    }
    osc.start(time);
    osc.stop(time + length + 0.05);
  }

  private kick(time: number, volume: number): void {
    if (!this.ctx || !this.master) {
      return;
    }
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(130, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.12);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.25);
    osc.connect(gain).connect(this.master);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  private hat(time: number): void {
    if (!this.ctx || !this.master) {
      return;
    }
    const source = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    source.buffer = this.noise;
    filter.type = 'highpass';
    filter.frequency.value = 7000;
    gain.gain.setValueAtTime(0.045, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(time);
  }
}
