/**
 * Optional, purely synthetic Web Audio ambient deep-space drone.
 * Default state is strictly MUTED; only created and resumed when the user explicitly toggles sound on.
 */
export interface AmbientAudioController {
  setEnabled: (enabled: boolean) => void;
  dispose: () => void;
}

export function createAmbientSpaceAudio(): AmbientAudioController {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let oscillators: OscillatorNode[] = [];
  let lfo: OscillatorNode | null = null;
  let disposed = false;

  const ensureContext = () => {
    if (ctx || disposed) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, ctx.currentTime);
    filter.Q.setValueAtTime(1.2, ctx.currentTime);

    // Subtle fifth + octave pad (55 Hz A1, 82.41 Hz E2, 110 Hz A2)
    const freqs = [55, 82.41, 110];
    oscillators = freqs.map((freq, idx) => {
      const osc = ctx!.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, ctx!.currentTime);
      osc.detune.setValueAtTime((idx - 1) * 4, ctx!.currentTime);

      const g = ctx!.createGain();
      g.gain.setValueAtTime(idx === 0 ? 0.55 : 0.16, ctx!.currentTime);
      osc.connect(g);
      g.connect(filter);
      osc.start();
      return osc;
    });

    lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.08, ctx.currentTime);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(65, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);
  };

  return {
    setEnabled(enabled: boolean) {
      if (disposed) return;
      if (enabled) {
        ensureContext();
        if (!ctx || !masterGain) return;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.linearRampToValueAtTime(0.075, ctx.currentTime + 0.9);
      } else if (ctx && masterGain) {
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      }
    },
    dispose() {
      disposed = true;
      for (const osc of oscillators) {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Ignore already stopped oscillators
        }
      }
      oscillators = [];
      if (lfo) {
        try {
          lfo.stop();
          lfo.disconnect();
        } catch {
          // Ignore
        }
        lfo = null;
      }
      if (ctx) {
        void ctx.close();
        ctx = null;
      }
      masterGain = null;
    },
  };
}
