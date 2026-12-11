import { HEX } from './palette';

/*
  Draws one vortex card onto a 2D canvas, which the 3D scene uses as a texture.
  Landscape, with a transparent border for the frame the scene draws behind it, a small label top-right and
  the card's line in large type bottom-left. Text is drawn once here, not every frame.
  Without a photo (still loading, or it failed) the card gets glow-and-rings art in
  its category colour, so it never looks empty.
*/

export const CARD_SIZE = { width: 1024, height: 768 };
const FRAME = 14;
const RADIUS = 34;
const PAD = 48;
const DISPLAY = '"Big Shoulders Display Variable", "Arial Narrow", sans-serif';
const TEXT = '"Onest Variable", system-ui, sans-serif';

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCover(ctx, image, x, y, w, h) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const dw = image.naturalWidth * scale;
  const dh = image.naturalHeight * scale;
  ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

/** Abstract art for a card without a photo: a glow and rings, placed differently per card. */
function drawArt(ctx, accent, variant, x, y, w, h) {
  ctx.fillStyle = HEX.inkRaised;
  ctx.fillRect(x, y, w, h);
  const spots = [
    [0.72, 0.3],
    [0.3, 0.35],
    [0.55, 0.55],
  ];
  const [sx, sy] = spots[variant % spots.length];
  const cx = x + sx * w;
  const cy = y + sy * h;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.7);
  glow.addColorStop(0, `${accent}DD`);
  glow.addColorStop(0.4, `${accent}44`);
  glow.addColorStop(1, `${accent}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = `${HEX.cream}22`;
  ctx.lineWidth = 2.5;
  for (let i = 1; i <= 9; i += 1) {
    ctx.beginPath();
    ctx.arc(cx, cy, i * 64, 0, Math.PI * 2);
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
  const accent = HEX[item.accent] ?? HEX.orange;
  ctx.clearRect(0, 0, w, h);

  // The frame is left transparent: the scene puts a frame behind each card
  // (paper white, ember for the current card), so it can change colour without redrawing.

  // Picture area
  const ix = FRAME;
  const iy = FRAME;
  const iw = w - FRAME * 2;
  const ih = h - FRAME * 2;
  ctx.save();
  roundedRect(ctx, ix, iy, iw, ih, RADIUS - FRAME / 2);
  ctx.clip();
  if (image) drawCover(ctx, image, ix, iy, iw, ih);
  else drawArt(ctx, accent, variant, ix, iy, iw, ih);

  // Dark fade at the bottom so the text always reads
  const shade = ctx.createLinearGradient(0, ih * 0.35, 0, h);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.88)');
  ctx.fillStyle = shade;
  ctx.fillRect(ix, iy, iw, ih);
  ctx.restore();

  // Label pill, top right: paper white with a dot in the category colour
  ctx.font = `600 30px ${TEXT}`;
  const textW = ctx.measureText(item.label).width;
  const pillW = textW + 74;
  const px = w - FRAME - PAD + 8 - pillW;
  const py = FRAME + PAD - 16;
  roundedRect(ctx, px, py, pillW, 54, 27);
  ctx.fillStyle = HEX.cream;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px + 28, py + 27, 8, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = HEX.ink;
  ctx.textBaseline = 'middle';
  ctx.fillText(item.label, px + 46, py + 28);

  // The line, large, bottom left, wrapped onto up to two lines
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = HEX.cream;
  const words = item.line.split(' ');
  const split = Math.ceil(words.length / 2);
  const lines = words.length > 2 ? [words.slice(0, split).join(' '), words.slice(split).join(' ')] : [item.line];
  const longest = lines.reduce((a, b) => (b.length > a.length ? b : a));
  const size = fitFont(ctx, longest, 800, DISPLAY, 128, 64, iw * 0.7);
  lines.forEach((text, i) => {
    ctx.fillText(text, FRAME + PAD, h - FRAME - PAD - (lines.length - 1 - i) * size * 0.9);
  });
}

/** White rounded rectangle the size of a card, used as the frame behind it (tinted by the scene). */
export function drawFrame(ctx) {
  const { width: w, height: h } = CARD_SIZE;
  ctx.clearRect(0, 0, w, h);
  roundedRect(ctx, 0, 0, w, h, RADIUS);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
}
