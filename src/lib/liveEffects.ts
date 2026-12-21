let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playPointSound(delta: number, isCelebration = false): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (delta < 0) {
      playTone(ctx, 330, 0, 0.11, 'triangle', 0.06);
      playTone(ctx, 247, 0.08, 0.15, 'triangle', 0.06);
      return;
    }
    if (isCelebration || delta >= 5) {
      playTone(ctx, 523.25, 0, 0.12, 'triangle', 0.08);
      playTone(ctx, 659.25, 0.07, 0.12, 'triangle', 0.08);
      playTone(ctx, 783.99, 0.14, 0.14, 'triangle', 0.08);
      playTone(ctx, 1046.5, 0.21, 0.26, 'sine', 0.09);
      return;
    }
    playTone(ctx, 523.25, 0, 0.09, 'sine', 0.07);
    playTone(ctx, 659.25 + (delta > 1 ? 125 : 0), 0.06, 0.14, 'sine', 0.07);
  } catch {
    // Ignore audio context errors
  }
}

export function playTimerCompleteSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, 880, 0, 0.18, 'triangle', 0.09);
    playTone(ctx, 880, 0.24, 0.18, 'triangle', 0.09);
    playTone(ctx, 1174.66, 0.48, 0.35, 'sine', 0.1);
  } catch {
    // Ignore audio context errors
  }
}

export function playPickerTickSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, 620, 0, 0.04, 'sine', 0.035);
  } catch {
    // Ignore audio context errors
  }
}

export function playPickerWinnerSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, 587.33, 0, 0.11, 'triangle', 0.08);
    playTone(ctx, 739.99, 0.09, 0.11, 'triangle', 0.08);
    playTone(ctx, 880, 0.18, 0.25, 'sine', 0.09);
  } catch {
    // Ignore audio context errors
  }
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  alpha: number;
}

const CONFETTI_COLORS = ['#f4f4f5', '#d4d4d8', '#a1a1aa', '#71717a', '#ffffff', '#e4e4e7'];

export function launchConfettiBurst(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const canvas = document.createElement('canvas');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '9999';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  const originX = canvas.width / 2;
  const originY = canvas.height * 0.28;
  const particles: ConfettiParticle[] = Array.from({ length: 70 }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
    const speed = 5 + Math.random() * 10;
    return {
      x: originX + (Math.random() - 0.5) * 140,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      size: 5 + Math.random() * 6,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
      alpha: 1,
    };
  });

  let frame = 0;
  const animate = () => {
    frame += 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let alive = false;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28;
      p.vx *= 0.99;
      p.rotation += p.vRot;
      if (frame > 45) {
        p.alpha = Math.max(0, p.alpha - 0.028);
      }
      if (p.alpha > 0 && p.y < canvas.height + 40) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
        ctx.restore();
      }
    }

    if (alive && frame < 120) {
      requestAnimationFrame(animate);
    } else {
      canvas.remove();
    }
  };

  requestAnimationFrame(animate);
}
