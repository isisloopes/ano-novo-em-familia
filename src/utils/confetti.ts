import confetti from 'canvas-confetti';

const FESTIVE_COLORS = ['#FACC15', '#FEF08A', '#F59E0B', '#FFFFFF', '#38BDF8', '#F472B6', '#A78BFA'];

export function fireConfetti(intensity: 'small' | 'medium' | 'big' = 'medium') {
  try {
    if (intensity === 'small') {
      confetti({
        particleCount: 36,
        spread: 60,
        origin: { y: 0.65 },
        colors: FESTIVE_COLORS,
        disableForReducedMotion: true,
      });
    } else if (intensity === 'medium') {
      confetti({
        particleCount: 75,
        spread: 85,
        origin: { y: 0.6 },
        colors: FESTIVE_COLORS,
        disableForReducedMotion: true,
      });
    } else {
      confetti({
        particleCount: 90,
        angle: 60,
        spread: 70,
        origin: { x: 0, y: 0.65 },
        colors: FESTIVE_COLORS,
        disableForReducedMotion: true,
      });
      confetti({
        particleCount: 90,
        angle: 120,
        spread: 70,
        origin: { x: 1, y: 0.65 },
        colors: FESTIVE_COLORS,
        disableForReducedMotion: true,
      });
    }
  } catch {
    // ignore in headless or unsupported environments
  }
}
