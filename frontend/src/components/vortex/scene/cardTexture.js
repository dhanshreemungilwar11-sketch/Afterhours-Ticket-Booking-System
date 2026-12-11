import { HEX, ON_ACCENT } from './palette';

/*
  Draws one vortex card onto a 2D canvas, which the 3D scene uses as a texture.
  Text is drawn once here, not every frame. Without a photo (still loading, or it
  failed) the card gets abstract art in its category colour, so it never looks empty.
*/

export const CARD_SIZE = { width: 768, height: 1024 };
const PAD = 56;
const RADIUS = 44;

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCover(ctx, image, w, h) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const dw = image.naturalWidth * scale;
  const dh = image.naturalHeight * scale;
  ctx.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

/** Abstract art for a card without a photo: a glow and rings, placed differently per card. */
function drawArt(ctx, accent, variant, w, h) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, HEX.inkRaised);
  bg.addColorStop(1, HEX.ink);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const spots = [
    [0.78, 0.22],
    [0.2, 0.3],
    [0.62, 0.48],
  ];
  const [sx, sy] = spots[variant % spots.length];
  const glow = ctx.createRadialGradient(sx * w, sy * h, 0, sx * w, sy * h, w * 0.85);
  glow.addColorStop(0, `${accent}EE`);
  glow.addColorStop(0.45, `${accent}55`);
  glow.addColorStop(1, `${accent}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = `${HEX.cream}26`;
  ctx.lineWidth = 3;
  for (let i = 1; i <= 7; i += 1) {
    ctx.beginPath();
    ctx.arc(sx * w, sy * h, i * 70, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Largest font size (down to `min`) at which `text` fits in `maxWidth`. */
function fitFont(ctx, text, weight, family, size, min, maxWidth) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (s > min && ctx.measureText(text).width > maxWidth) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${family}`;
  }
  return s;
}

export function drawCard(ctx, item, image, variant = 0) {
  const { width: w, height: h } = CARD_SIZE;
  const accent = HEX[item.accent] ?? HEX.violet;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  roundedRect(ctx, 0, 0, w, h, RADIUS);
  ctx.clip();

  if (image) {
    drawCover(ctx, image, w, h);
    const tint = ctx.createLinearGradient(0, 0, w, h * 0.5);
    tint.addColorStop(0, `${accent}40`);
    tint.addColorStop(1, `${accent}00`);
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);
  } else {
    drawArt(ctx, accent, variant, w, h);
  }

  // Dark fade at the bottom so the text always reads, photo or not.
  const shade = ctx.createLinearGradient(0, h * 0.42, 0, h);
  shade.addColorStop(0, `${HEX.ink}00`);
  shade.addColorStop(1, `${HEX.ink}F2`);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  // Category pill
  ctx.font = '600 30px "Onest Variable", system-ui, sans-serif';
  const pillW = ctx.measureText(item.label).width + 44;
  roundedRect(ctx, PAD, PAD, pillW, 56, 28);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = ON_ACCENT[item.accent] ?? HEX.ink;
  ctx.textBaseline = 'middle';
  ctx.fillText(item.label, PAD + 22, PAD + 29);

  // Title and line
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = HEX.cream;
  const size = fitFont(ctx, item.label, 800, '"Unbounded Variable", system-ui, sans-serif', 92, 48, w - PAD * 2);
  ctx.fillText(item.label, PAD, h - PAD - 66);
  ctx.font = '500 36px "Onest Variable", system-ui, sans-serif';
  ctx.fillStyle = `${HEX.cream}D9`;
  ctx.fillText(item.line, PAD, h - PAD - 66 + Math.max(50, size * 0.62));

  ctx.restore();

  // Thin edge
  roundedRect(ctx, 1.5, 1.5, w - 3, h - 3, RADIUS);
  ctx.strokeStyle = `${HEX.cream}30`;
  ctx.lineWidth = 3;
  ctx.stroke();
}
