/**
 * ScholarFlow AI - Web Audio API Synthesis Engine
 * Provides offline algorithmic pink noise and acoustic cues for Pomodoro and gamification.
 * No external audio files or network requests required (NFR-1).
 */

class ScholarAudioEngine {
  constructor() {
    this.ctx = null;
    this.pinkNoiseNode = null;
    this.pinkNoiseGain = null;
    this.isPinkNoisePlaying = false;
    this.noiseVolume = 0.25;
  }

  // Lazy-initialize AudioContext on first user interaction to comply with browser autoplay policies
  initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * Generates continuous algorithmic Pink Noise (1/f power spectrum)
   * Uses Paul Kellet's refined filter technique on a looped AudioBuffer for maximum CPU efficiency.
   */
  startPinkNoise(volume = 0.25) {
    this.initContext();
    if (this.isPinkNoisePlaying) return;

    this.noiseVolume = volume;
    const bufferSize = this.ctx.sampleRate * 5; // 5-second seamless loop buffer
    const buffer = this.ctx.createBuffer(2, bufferSize, this.ctx.sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const output = buffer.getChannelData(channel);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
        b6 = white * 0.115926;
      }
    }

    this.pinkNoiseNode = this.ctx.createBufferSource();
    this.pinkNoiseNode.buffer = buffer;
    this.pinkNoiseNode.loop = true;

    this.pinkNoiseGain = this.ctx.createGain();
    // Smooth ramp-in
    this.pinkNoiseGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    this.pinkNoiseGain.gain.exponentialRampToValueAtTime(this.noiseVolume, this.ctx.currentTime + 1.2);

    this.pinkNoiseNode.connect(this.pinkNoiseGain);
    this.pinkNoiseGain.connect(this.ctx.destination);

    this.pinkNoiseNode.start(0);
    this.isPinkNoisePlaying = true;
  }

  stopPinkNoise(immediate = false) {
    if (!this.isPinkNoisePlaying && !this.pinkNoiseNode) return;
    this.isPinkNoisePlaying = false;

    const node = this.pinkNoiseNode;
    const gain = this.pinkNoiseGain;
    this.pinkNoiseNode = null;
    this.pinkNoiseGain = null;

    if (!node || !gain || !this.ctx) return;

    const now = this.ctx.currentTime;
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);

      if (immediate) {
        // Clickless instant cut (~25ms) so timer completion chime completely overrules pink noise
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.025);
        node.stop(now + 0.03);
        setTimeout(() => {
          try { node.disconnect(); gain.disconnect(); } catch (_) {}
        }, 60);
      } else {
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
        node.stop(now + 0.65);
        setTimeout(() => {
          try { node.disconnect(); gain.disconnect(); } catch (_) {}
        }, 700);
      }
    } catch (e) {
      try { node.stop(); node.disconnect(); } catch (_) {}
    }
  }

  /**
   * Immediately cuts any playing pink noise and plays an unmistakable resonant completion chime.
   */
  playTimerEndChime(mode = 'focus') {
    this.initContext();
    // Overrule pink noise immediately
    this.stopPinkNoise(true);

    const now = this.ctx.currentTime + 0.03;
    const strikes = mode === 'focus'
      ? [
          { freq: 587.33, delay: 0.00, dur: 1.6, vol: 0.35 }, // D5
          { freq: 783.99, delay: 0.22, dur: 1.8, vol: 0.35 }, // G5
          { freq: 1046.50, delay: 0.44, dur: 2.6, vol: 0.40 } // C6
        ]
      : [
          { freq: 523.25, delay: 0.00, dur: 1.5, vol: 0.32 }, // C5
          { freq: 659.25, delay: 0.24, dur: 2.2, vol: 0.35 }  // E5
        ];

    strikes.forEach(({ freq, delay, dur, vol }) => {
      const start = now + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const overtone = this.ctx.createOscillator();
      const overtoneGain = this.ctx.createGain();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2.0, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      overtoneGain.gain.setValueAtTime(0.0001, start);
      overtoneGain.gain.linearRampToValueAtTime(vol * 0.28, start + 0.012);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.5);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      gain.connect(this.ctx.destination);
      overtoneGain.connect(this.ctx.destination);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + dur + 0.05);
      overtone.stop(start + dur + 0.05);
    });
  }

  setPinkNoiseVolume(volume) {
    this.noiseVolume = Math.max(0, Math.min(1, volume));
    if (this.pinkNoiseGain && this.isPinkNoisePlaying && this.ctx) {
      this.pinkNoiseGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.pinkNoiseGain.gain.linearRampToValueAtTime(this.noiseVolume, this.ctx.currentTime + 0.1);
    }
  }

  /**
   * Synthesizes a focused meditative bell chime (Pomodoro start/finish)
   */
  playBell(freq = 528, duration = 2.5) {
    this.initContext();
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Harmonic richness: overtone
    const overtone = this.ctx.createOscillator();
    const overtoneGain = this.ctx.createGain();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2.76, now); // Metallic harmonic ratio

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    overtoneGain.gain.setValueAtTime(0.001, now);
    overtoneGain.gain.linearRampToValueAtTime(0.08, now + 0.015);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + (duration * 0.4));

    osc.connect(gain);
    overtone.connect(overtoneGain);
    gain.connect(this.ctx.destination);
    overtoneGain.connect(this.ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration);
    overtone.stop(now + duration);
  }

  /**
   * Gentle, mellow chime for short break start/end (432 Hz restorative frequency)
   */
  playBreakBell() {
    this.playBell(432, 2.0);
  }

  /**
   * Joyful ascending chord for task completion (+30 XP)
   */
  playTaskComplete() {
    this.initContext();
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 (Major triad)
    const now = this.ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const startTime = now + idx * 0.07;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.18, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.45);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.45);
    });
  }

  /**
   * Fanfare chime for Level Up / Major Assignment Finish (+100 XP)
   */
  playLevelUp() {
    this.initContext();
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.51]; // A major triumphant flourish
    const now = this.ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const startTime = now + idx * 0.08;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.22, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.6);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.65);
    });
  }
}

// Global audio singleton
window.scholarAudio = new ScholarAudioEngine();
