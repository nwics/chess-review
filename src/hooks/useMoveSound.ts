import { useCallback, useRef } from "react";
import type { FrameMove } from "@/lib/review/types";

/** Short synthesized wooden clicks, so no audio files are needed. */
export function useMoveSound(enabled: boolean) {
  const context = useRef<AudioContext | null>(null);

  return useCallback(
    (move?: FrameMove) => {
      if (!enabled || !move || typeof AudioContext === "undefined") return;
      // Browsers block sound until the first click or key press.
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      const ctx = (context.current ??= new AudioContext());
      void ctx.resume();
      const knock = (delay: number, frequency: number, volume: number) => {
        const t = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(frequency, t);
        osc.frequency.exponentialRampToValueAtTime(frequency / 2.5, t + 0.07);
        gain.gain.setValueAtTime(volume, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.1);
      };
      knock(0, move.captured ? 520 : 340, move.captured ? 0.4 : 0.28);
      if (move.captured) knock(0.03, 260, 0.3);
      if (move.castle) knock(0.1, 340, 0.28);
      if (move.check) knock(0.08, 880, 0.16);
    },
    [enabled],
  );
}
