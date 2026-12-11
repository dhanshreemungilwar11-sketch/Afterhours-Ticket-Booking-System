import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { CARD_SIZE, drawCard, drawFrame } from './cardTexture';
import { HEX } from './palette';
import { ringPlacement } from './ring';

/*
  The 3D vortex: category cards on a ring around a bright light with rays.

  Plain Three.js, kept apart from React. React creates one VortexScene and talks to it
  through a few methods (setProgress, setAccent, setDimmed, setActive, resize, dispose).
  Scroll progress arrives through setProgress, so scrolling never re-renders React.

  Performance: one shared card geometry, one texture per card drawn once, no shadows
  or post-processing, pixel ratio capped, nothing allocated inside the frame loop, and
  the loop stops whenever the hero is off screen or the tab is hidden.
*/

const CARD_W = 1.5;
const CARD_H = 1.12;

/**
 * Starburst for the centre light, like a bright lamp seen through a lens: many fine
 * streaks of different lengths, a few long spikes, all fading out from the middle.
 */
function raysTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.translate(size / 2, size / 2);
  ctx.globalCompositeOperation = 'lighter';
  const streak = (angle, length, width, alpha) => {
    const x = Math.cos(angle) * length;
    const y = Math.sin(angle) * length;
    const g = ctx.createLinearGradient(0, 0, x, y);
    g.addColorStop(0, `rgba(255,244,232,${alpha})`);
    g.addColorStop(0.35, `rgba(255,214,190,${alpha * 0.45})`);
    g.addColorStop(1, 'rgba(255,200,170,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(x, y);
    ctx.stroke();
  };
  for (let i = 0; i < 140; i += 1) {
    streak(Math.random() * Math.PI * 2, size * (0.12 + Math.random() * 0.22), 0.6 + Math.random() * 1.1, 0.25 + Math.random() * 0.45);
  }
  for (let i = 0; i < 10; i += 1) {
    streak((i / 10) * Math.PI * 2 + Math.random() * 0.2, size * (0.36 + Math.random() * 0.12), 1.4, 0.7);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Soft round glow (white; tinted per sprite). */
function glowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A faint ring round the light, like lens glare. */
function glareRingTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.36, size / 2, size / 2, size * 0.5);
  g.addColorStop(0, 'rgba(255,220,200,0)');
  g.addColorStop(0.5, 'rgba(255,220,200,0.5)');
  g.addColorStop(1, 'rgba(255,220,200,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A gently curved card: the edges bend away from the viewer. */
function cardGeometry() {
  const geometry = new PlaneGeometry(CARD_W, CARD_H, 24, 1);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i += 1) {
    const u = position.getX(i) / (CARD_W / 2);
    position.setZ(i, -0.24 * u * u);
  }
  position.needsUpdate = true;
  return geometry;
}

export class VortexScene {
  constructor(canvas, { items, reducedMotion = false, onHover, onSelect, onError }) {
    this.canvas = canvas;
    this.items = items;
    this.reducedMotion = reducedMotion;
    this.onHover = onHover;
    this.onSelect = onSelect;
    this.onError = onError;

    this.target = 0;
    this.progress = 0;
    this.hovered = -1;
    this.dimmed = false;
    this.dimAmount = 0;
    this.running = false;
    this.frame = 0;
    this.time = 0;
    this.last = 0;
    this.pointer = new Vector2(10, 10);
    this.pointerDirty = false;
    this.down = null;
    this.raycaster = new Raycaster();
    this.projected = new Vector3();
    this.accent = new Color(HEX[items[0]?.accent] ?? HEX.orange);
    this.accentTarget = this.accent.clone();
    this.labelEl = null;
    this.disposed = false;

    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = SRGBColorSpace;

    this.scene = new Scene();
    this.scene.fog = new Fog(HEX.ink, 9, 22);
    this.camera = new PerspectiveCamera(45, 1, 0.1, 80);
    this.camera.position.set(0, 0, 9);
    this.camera.lookAt(0, 0, 0);

    // The ring is tipped slightly towards the viewer, so it reads as 3D.
    this.ring = new Group();
    this.ring.rotation.set(-0.16, 0.2, 0);
    this.scene.add(this.ring);

    this.buildCentre();
    this.buildCards();

    this.tick = this.tick.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerLeave = this.handlePointerLeave.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleContextLost = this.handleContextLost.bind(this);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerleave', this.handlePointerLeave);
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
  }

  /* ---------- building ---------- */

  buildCentre() {
    this.glowMap = glowTexture();
    this.raysMap = raysTexture();
    this.glareMap = glareRingTexture();
    const additive = { blending: AdditiveBlending, depthWrite: false, fog: false, transparent: true };
    const sprite = (map, color, opacity, size) => {
      const s = new Sprite(new SpriteMaterial({ map, color: new Color(color), opacity, ...additive }));
      s.scale.set(size, size, 1);
      return s;
    };

    // One lamp in the middle, as in the reference: a dim warm wash over the dark,
    // a soft peach halo, a white-hot core, a starburst and a faint glare ring.
    this.ambient = sprite(this.glowMap, '#6b2412', 0.55, 13);
    this.halo = sprite(this.glowMap, '#ffc8a8', 0.65, 3.6);
    this.core = sprite(this.glowMap, '#ffffff', 1, 1.25);
    this.hot = sprite(this.glowMap, '#ffffff', 0.9, 0.55);
    this.rays = sprite(this.raysMap, '#ffffff', 0.85, 6.2);
    this.glare = sprite(this.glareMap, '#ffd8c4', 0.18, 2.4);

    const centre = new Group();
    centre.position.z = -0.6;
    centre.add(this.ambient, this.rays, this.halo, this.glare, this.core, this.hot);
    this.centre = centre;
    this.scene.add(centre);
  }

  buildCards() {
    this.cardGeometry = cardGeometry();
    const frameCanvas = document.createElement('canvas');
    frameCanvas.width = CARD_SIZE.width;
    frameCanvas.height = CARD_SIZE.height;
    drawFrame(frameCanvas.getContext('2d'));
    this.frameMap = new CanvasTexture(frameCanvas);
    this.frameMap.colorSpace = SRGBColorSpace;
    this.paper = new Color(HEX.cream);
    this.ember = new Color(HEX.orange);
    this.cards = this.items.map((item, index) => {
      const canvas = document.createElement('canvas');
      canvas.width = CARD_SIZE.width;
      canvas.height = CARD_SIZE.height;
      const ctx = canvas.getContext('2d');
      const variant = Math.floor(index / 4);
      drawCard(ctx, item, null, variant);

      const texture = new CanvasTexture(canvas);
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

      const material = new MeshBasicMaterial({ map: texture, transparent: true, side: DoubleSide });
      const mesh = new Mesh(this.cardGeometry, material);
      mesh.userData.index = index;

      // Frame behind the card: paper white, turning ember for the current card.
      const edge = new Mesh(
        this.cardGeometry,
        new MeshBasicMaterial({ map: this.frameMap, color: this.paper.clone(), transparent: true, side: DoubleSide }),
      );
      edge.position.z = -0.004;

      const group = new Group();
      group.add(edge, mesh);
      this.ring.add(group);

      const card = { group, mesh, edge, material, texture, ctx, hover: 0, image: null };
      this.loadPhoto(card, item, variant);
      return card;
    });
    this.meshes = this.cards.map((card) => card.mesh);
    // Text on the cards uses the brand fonts: redraw once they're ready.
    document.fonts?.ready.then(() => {
      if (this.disposed) return;
      this.cards.forEach((card, i) => {
        drawCard(card.ctx, this.items[i], card.image, Math.floor(i / 4));
        card.texture.needsUpdate = true;
      });
    });
  }

  loadPhoto(card, item, variant) {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => {
      if (this.disposed) return;
      card.image = image;
      drawCard(card.ctx, item, image, variant);
      card.texture.needsUpdate = true;
    };
    // On error the card keeps its abstract art: nothing else to do.
    image.src = item.photo;
  }

  /* ---------- public API ---------- */

  /** Progress in cards (0 = first card in front). */
  setProgress(progress) {
    this.target = progress;
    if (this.reducedMotion) this.progress = progress;
  }

  setAccent(hex) {
    this.accentTarget.set(hex);
  }

  /** Dim the cards while a preview is open over them. */
  setDimmed(dimmed) {
    this.dimmed = dimmed;
    if (dimmed) this.setHovered(-1);
  }

  /** Element that follows the hovered card (moved directly, no React render). */
  setHoverLabel(element) {
    this.labelEl = element;
  }

  /** Start or stop the frame loop (off screen, hidden tab). */
  setActive(active) {
    if (active === this.running || this.disposed) return;
    this.running = active;
    if (active) {
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.tick);
    } else {
      cancelAnimationFrame(this.frame);
    }
  }

  resize(width, height) {
    if (!width || !height) return;
    const mobile = width < 768;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    // Narrow screens: step back and shrink the ring so it stays in view.
    // Wide screens: shift the picture right, clear of the text on the left.
    const wide = width >= 1024;
    const scale = mobile ? 0.66 : Math.min(1, Math.max(0.75, width / height / 1.6));
    this.ring.scale.setScalar(scale);
    this.centre.scale.setScalar(Math.max(0.7, scale));
    this.cameraZ = mobile ? 10.5 : 9;
    if (wide) this.camera.setViewOffset(width, height, -width * 0.05, height * 0.05, width, height);
    else if (mobile) this.camera.setViewOffset(width, height, -width * 0.14, 0, width, height);
    else this.camera.clearViewOffset();
    this.camera.position.z = this.cameraZ;
    this.camera.updateProjectionMatrix();
    if (!this.running) this.render();
  }

  dispose() {
    this.disposed = true;
    this.setActive(false);
    const c = this.canvas;
    c.removeEventListener('pointermove', this.handlePointerMove);
    c.removeEventListener('pointerleave', this.handlePointerLeave);
    c.removeEventListener('pointerdown', this.handlePointerDown);
    c.removeEventListener('pointerup', this.handlePointerUp);
    c.removeEventListener('webglcontextlost', this.handleContextLost);
    this.scene.traverse((object) => {
      if (object.material) {
        object.material.map?.dispose();
        object.material.dispose();
      }
      object.geometry?.dispose();
    });
    this.glowMap.dispose();
    this.glareMap.dispose();
    this.frameMap.dispose();
    this.raysMap.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  /* ---------- input ---------- */

  handlePointerMove(event) {
    if (event.pointerType === 'touch') return; // no hover on touch screens
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    this.pointerDirty = true;
  }

  handlePointerLeave() {
    this.pointer.set(10, 10);
    this.pointerDirty = true;
  }

  handlePointerDown(event) {
    this.down = { x: event.clientX, y: event.clientY };
  }

  handlePointerUp(event) {
    if (!this.down || this.dimmed) return;
    const moved = Math.hypot(event.clientX - this.down.x, event.clientY - this.down.y);
    this.down = null;
    if (moved > 8) return; // a drag or scroll, not a click
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    const index = this.pick();
    if (index >= 0) this.onSelect?.(index);
  }

  handleContextLost(event) {
    event.preventDefault();
    this.setActive(false);
    this.onError?.(new Error('WebGL context lost'));
  }

  /** Index of the visible card under the pointer, or -1. */
  pick() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.meshes, false);
    return hits.length > 0 ? hits[0].object.userData.index : -1;
  }

  setHovered(index) {
    if (index === this.hovered) return;
    this.hovered = index;
    this.canvas.style.cursor = index >= 0 ? 'pointer' : '';
    this.onHover?.(index);
  }

  /* ---------- frame loop ---------- */

  tick(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    this.update(dt);
    this.render();
    this.frame = requestAnimationFrame(this.tick);
  }

  update(dt) {
    const ease = (rate) => 1 - Math.exp(-dt * rate);
    this.progress += (this.target - this.progress) * ease(this.reducedMotion ? 30 : 5);
    this.dimAmount += ((this.dimmed ? 1 : 0) - this.dimAmount) * ease(8);

    if (this.pointerDirty && !this.dimmed) {
      this.pointerDirty = false;
      this.setHovered(this.pick());
    }

    const drift = this.reducedMotion ? 0 : 1;
    const t = this.time;
    const total = this.cards.length;

    for (let i = 0; i < total; i += 1) {
      const card = this.cards[i];
      const place = ringPlacement(i, this.progress, total);
      card.hover += ((i === this.hovered ? 1 : 0) - card.hover) * ease(10);
      const h = card.hover;
      const keep = 1 - h; // hovered cards straighten up to face the viewer

      card.group.position.set(place.x, place.y + Math.sin(t * 0.7 + i * 1.3) * 0.04 * drift, place.z + h * 0.6);
      card.group.rotation.set(place.rotX * keep, place.rotY * keep, place.rotZ * keep);
      card.group.scale.setScalar(place.scale * (1 + h * 0.06));
      const light = Math.min(1, place.brightness + h * 0.3) * (1 - this.dimAmount * 0.65);
      card.material.opacity = place.opacity;
      card.material.color.setScalar(light);
      card.edge.material.color.copy(this.paper).lerp(this.ember, Math.max(place.emphasis, h)).multiplyScalar(light);
    }

    // The light: rays turn slowly, the halo breathes.
    this.rays.material.rotation += dt * 0.04 * (drift || 0.25);

    this.ring.rotation.z = Math.sin(t * 0.25) * 0.02 * drift;

    // Gentle camera parallax with the pointer (desktop only).
    if (drift && this.pointer.x < 5) {
      this.camera.position.x += (this.pointer.x * 0.3 - this.camera.position.x) * ease(3);
      this.camera.position.y += (this.pointer.y * 0.2 - this.camera.position.y) * ease(3);
    }
    this.camera.lookAt(0, 0, 0);

    this.positionLabel();
  }

  /** Keeps the hover label just above the hovered card. */
  positionLabel() {
    if (!this.labelEl) return;
    if (this.hovered < 0) {
      this.labelEl.style.opacity = '0';
      return;
    }
    const { group } = this.cards[this.hovered];
    this.projected.set(0, CARD_H / 2 + 0.2, 0).applyMatrix4(group.matrixWorld).project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    const x = ((this.projected.x + 1) / 2) * rect.width;
    const y = ((1 - this.projected.y) / 2) * rect.height;
    this.labelEl.style.opacity = '1';
    this.labelEl.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
