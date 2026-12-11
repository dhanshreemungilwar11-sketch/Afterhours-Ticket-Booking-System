import { HEX } from './palette';

/*
  Draws one vortex card as a poster onto a 2D canvas. The 3D scene uses it as a texture,
  and the open card view draws the same thing at full size, so both always match.

  Three layouts (after the reference): a headline band across the top, a sideways band
  down the left, or a caption on the photo. Frames are red, cream, ember or sand.
  Without a photo (still loading, or blocked), the photo area gets a dark, quiet
  gradient instead, so the poster still reads.
*/

export const CARD_SIZE = { width: 1024, height: 768 };
const RADIUS = 36;
const DISPLAY = '"Big Shoulders Display Variable", "Arial Narrow", sans-serif';
const TEXT = '"Onest Variable", system-ui, sans-serif';

export const FRAME_COLOURS = {
  red: { fill: '#C22F2B', ink: '#FFFFFF' },
  cream: { fill: '#EDE6DA', ink: '#0B0B0B' },
  ember: { fill: '#E4572E', ink: '#0B0B0B' },
  sand: { fill: '#C2B497', ink: '#0B0B0B' },
};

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

/** Stand-in for a photo that hasn't loaded: dark, with a soft light in the category colour. */
function drawStandIn(ctx, item, x, y, w, h) {
  const base = ctx.createLinearGradient(x, y, x, y + h);
  base.addColorStop(0, '#1a1a1a');
  base.addColorStop(1, '#070707');
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  const accent = HEX[item.accent] ?? HEX.orange;
  const cx = x + w * 0.62;
  const cy = y + h * 0.4;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.6);
  glow.addColorStop(0, `${accent}66`);
  glow.addColorStop(1, `${accent}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);
}

function drawPhoto(ctx, item, image, x, y, w, h, r) {
  ctx.save();
  roundedRect(ctx, x, y, w, h, r);
  ctx.clip();
  if (image) drawCover(ctx, image, x, y, w, h);
  else drawStandIn(ctx, item, x, y, w, h);
  ctx.restore();
}

/** Largest font size (down to `min`) at which every line fits in `maxWidth`. */
function fitLines(ctx, lines, weight, family, size, min, maxWidth) {
  let s = size;
  const fits = () => lines.every((line) => ctx.measureText(line).width <= maxWidth);
  ctx.font = `${weight} ${s}px ${family}`;
  while (s > min && !fits()) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${family}`;
  }
  return s;
}

/** Splits a short line into two balanced lines when it has three or more words. */
function twoLines(text) {
  const words = text.split(' ');
  if (words.length < 3) return [text];
  const split = Math.ceil(words.length / 2);
  return [words.slice(0, split).join(' '), words.slice(split).join(' ')];
}

/** The small label: a ring dot and the category name. */
function drawLabel(ctx, text, colour, right, top, withShadow = false) {
  ctx.font = `700 30px ${DISPLAY}`;
  ctx.textBaseline = 'middle';
  const width = ctx.measureText(text).width;
  const x = right - width;
  ctx.save();
  if (withShadow) {
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 12;
  }
  ctx.fillStyle = colour;
  ctx.fillText(text, x, top);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(x - 22, top, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawCard(ctx, item, image) {
  const { width: w, height: h } = CARD_SIZE;
  const frame = FRAME_COLOURS[item.frame] ?? FRAME_COLOURS.cream;
  ctx.clearRect(0, 0, w, h);

  roundedRect(ctx, 0, 0, w, h, RADIUS);
  ctx.fillStyle = frame.fill;
  ctx.fill();
  ctx.textBaseline = 'alphabetic';

  if (item.layout === 'band') {
    const band = h * 0.3;
    drawPhoto(ctx, item, image, 26, band, w - 52, h - band - 26, 18);
    const lines = twoLines(item.line);
    const size = fitLines(ctx, lines, 800, DISPLAY, 96, 52, w * 0.62);
    ctx.fillStyle = frame.ink;
    lines.forEach((line, i) => ctx.fillText(line, 40, 40 + size * 0.86 * (i + 1)));
    drawLabel(ctx, item.label, frame.ink, w - 44, 70);
    return;
  }

  if (item.layout === 'side') {
    const band = w * 0.24;
    drawPhoto(ctx, item, image, band, 26, w - band - 26, h - 52, 18);
    const lines = twoLines(item.line.toUpperCase());
    ctx.save();
    ctx.translate(46, h - 46);
    ctx.rotate(-Math.PI / 2);
    const size = fitLines(ctx, lines, 900, DISPLAY, 104, 50, h - 92);
    ctx.fillStyle = frame.ink;
    // Rotated lines read bottom to top; the first line sits nearest the photo.
    lines.forEach((line, i) => ctx.fillText(line, 0, size * 0.86 * (i + 1) - 10 + (2 - lines.length) * size * 0.43));
    ctx.restore();
    drawLabel(ctx, item.label, '#FFFFFF', w - 60, 76, true);
    return;
  }

  // caption: photo fills the frame, text on the photo
  drawPhoto(ctx, item, image, 18, 18, w - 36, h - 36, 22);
  ctx.save();
  roundedRect(ctx, 18, 18, w - 36, h - 36, 22);
  ctx.clip();
  const shade = ctx.createLinearGradient(0, h * 0.4, 0, h);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.85)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  const lines = twoLines(item.line);
  const size = fitLines(ctx, lines, 800, DISPLAY, 108, 56, w * 0.6);
  ctx.fillStyle = '#FFFFFF';
  lines.forEach((line, i) => ctx.fillText(line, 56, h - 56 - (lines.length - 1 - i) * size * 0.88));
  drawLabel(ctx, item.label, '#FFFFFF', w - 52, 66, true);
}

/** Loads a photo for drawing on a canvas (CORS-enabled, so WebGL may use it). */
export function loadPhoto(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}
