import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Raycaster,
  RingGeometry,
  Scene,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { CARD_SIZE, drawCard } from './cardTexture';
import { HEX } from './palette';
import { SPIRAL, cardPlacement } from './spiral';

/*
  The 3D vortex: category cards on a spiral, converging on a glowing centre.

  Plain Three.js, kept apart from React. React creates one VortexScene and talks to it
  through a few methods (setProgress, setAccent, setDimmed, setActive, resize, dispose).
  Scroll progress arrives through setProgress, so scrolling never re-renders React.

  Performance: one shared card geometry, one texture per card drawn once, no shadows
  or post-processing, pixel ratio capped, nothing allocated inside the frame loop, and
  the loop stops whenever the hero is off screen or the tab is hidden.
*/

const CARD_W = 2.4;
const CARD_H = 3.2;
const DUST = 420;
const TUNNEL_END = -SPIRAL.depthStep * SPIRAL.visibleAhead;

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

/** A gently curved card: the edges bend away from the viewer. */
function cardGeometry() {
  const geometry = new PlaneGeometry(CARD_W, CARD_H, 24, 1);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i += 1) {
    const u = position.getX(i) / (CARD_W / 2);
    position.setZ(i, -0.2 * u * u);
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
    this.layout = 1;
    this.pointer = new Vector2(10, 10);
    this.pointerDirty = false;
    this.down = null;
    this.raycaster = new Raycaster();
    this.projected = new Vector3();
    this.accent = new Color(HEX[items[0]?.accent] ?? HEX.violet);
    this.accentTarget = this.accent.clone();
    this.labelEl = null;
    this.disposed = false;

    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = SRGBColorSpace;

    this.scene = new Scene();
    this.scene.fog = new Fog(HEX.ink, 9, 30);
    this.camera = new PerspectiveCamera(45, 1, 0.1, 80);
    this.camera.position.set(0, 0, 7.5);
    this.camera.lookAt(0, 0, -12);

    this.buildCentre();
    this.buildDust();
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
    const centre = new Group();
    centre.position.set(0, 0, TUNNEL_END - 2);

    this.halo = new Sprite(
      new SpriteMaterial({ map: this.glowMap, color: this.accent, blending: AdditiveBlending, depthWrite: false, fog: false, opacity: 0.9 }),
    );
    this.halo.scale.set(26, 26, 1);
    this.core = new Sprite(
      new SpriteMaterial({ map: this.glowMap, color: new Color(HEX.cream), blending: AdditiveBlending, depthWrite: false, fog: false }),
    );
    this.core.scale.set(5, 5, 1);
    this.pinkGlow = new Sprite(
      new SpriteMaterial({ map: this.glowMap, color: new Color(HEX.pink), blending: AdditiveBlending, depthWrite: false, fog: false, opacity: 0.35 }),
    );
    this.pinkGlow.scale.set(16, 12, 1);
    this.pinkGlow.position.set(3, -2, -1);
    this.violetGlow = new Sprite(
      new SpriteMaterial({ map: this.glowMap, color: new Color(HEX.violet), blending: AdditiveBlending, depthWrite: false, fog: false, opacity: 0.45 }),
    );
    this.violetGlow.scale.set(20, 14, 1);
    this.violetGlow.position.set(-4, 2, -2);

    this.rings = [2.4, 4.2, 6.4].map((radius, i) => {
      const ring = new Mesh(
        new RingGeometry(radius, radius + 0.03 + i * 0.01, 128, 1, 0, Math.PI * (1.3 + i * 0.25)),
        new MeshBasicMaterial({ color: HEX.cream, transparent: true, opacity: 0.32 - i * 0.07, blending: AdditiveBlending, depthWrite: false, fog: false, side: DoubleSide }),
      );
      ring.scale.y = SPIRAL.squash + 0.15;
      ring.rotation.z = i * 1.7;
      return ring;
    });

    centre.add(this.violetGlow, this.pinkGlow, this.halo, this.core, ...this.rings);
    this.centre = centre;
    this.scene.add(centre);
  }

  buildDust() {
    const positions = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const r = 1.2 + Math.random() * 9;
      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = Math.sin(angle) * r * 0.7;
      positions[i * 3 + 2] = 6 - Math.random() * 36;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    this.dust = new Points(
      geometry,
      new PointsMaterial({ color: HEX.cream, size: 0.045, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false }),
    );
    this.scene.add(this.dust);
  }

  buildCards() {
    this.cardGeometry = cardGeometry();
    this.edgeGeometry = new PlaneGeometry(CARD_W * 1.12, CARD_H * 1.1);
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

      const edge = new Mesh(
        this.edgeGeometry,
        new MeshBasicMaterial({
          map: this.glowMap,
          color: new Color(HEX[item.accent] ?? HEX.violet),
          transparent: true,
          opacity: 0,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      );
      edge.position.z = -0.25;
      edge.scale.set(1.5, 1.35, 1);

      const group = new Group();
      group.add(edge, mesh);
      this.scene.add(group);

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
    // Narrow screens: pull the spiral towards the middle and shrink the cards so they stay in view.
    this.layout = Math.min(1, Math.max(0.24, (width / height) / 1.7));
    this.cardScale = mobile ? 0.64 : Math.max(0.8, this.layout);
    // Wide screens: step back a little and shift the whole picture right, clear of the headline.
    const wide = width >= 1024;
    this.cameraZ = wide ? 8.6 : mobile ? 8.4 : 7.5;
    if (wide) this.camera.setViewOffset(width, height, -width * 0.08, 0, width, height);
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
    for (const hit of hits) {
      const { index } = hit.object.userData;
      if (this.cards[index].material.opacity > 0.4) return index;
    }
    return -1;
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
    this.accent.lerp(this.accentTarget, ease(4));
    this.halo.material.color.copy(this.accent);

    if (this.pointerDirty && !this.dimmed) {
      this.pointerDirty = false;
      this.setHovered(this.pick());
    }

    const drift = this.reducedMotion ? 0 : 1;
    const t = this.time;
    const layout = this.layout;
    const scale = this.cardScale ?? 1;

    for (let i = 0; i < this.cards.length; i += 1) {
      const card = this.cards[i];
      const place = cardPlacement(i, this.progress);
      card.hover += ((i === this.hovered ? 1 : 0) - card.hover) * ease(10);
      const h = card.hover;
      const front = Math.max(0, 1 - Math.abs(i - this.progress)); // 1 for the card in front

      card.group.position.set(
        place.x * layout,
        place.y + Math.sin(t * 0.8 + i * 1.3) * 0.05 * drift,
        place.z + h * 0.6,
      );
      card.group.rotation.set(Math.sin(t * 0.6 + i) * 0.03 * drift, place.rotY * (1 - h), place.rotZ * (1 - h));
      card.group.scale.setScalar(scale * (1 + h * 0.05));
      card.material.opacity = place.opacity * (1 - this.dimAmount * 0.75);
      card.group.visible = place.opacity > 0.01;
      card.edge.material.opacity = (0.18 + front * 0.35 + h * 0.5) * place.opacity * (1 - this.dimAmount);
    }

    // Centre: slow turning rings and a soft pulse.
    this.rings.forEach((ring, i) => {
      ring.rotation.z += dt * (0.05 + i * 0.03) * (i % 2 ? -1 : 1) * (drift || 0.2);
    });
    const pulse = 1 + Math.sin(t * 1.4) * 0.04 * drift;
    this.halo.scale.set(26 * pulse, 26 * pulse, 1);

    // Dust drifts towards the viewer and wraps round.
    if (drift) {
      const positions = this.dust.geometry.attributes.position;
      for (let i = 0; i < DUST; i += 1) {
        let z = positions.getZ(i) + dt * 1.2;
        if (z > 7) z -= 36;
        positions.setZ(i, z);
      }
      positions.needsUpdate = true;
    }
    this.dust.rotation.z += dt * 0.02 * drift;

    // Gentle camera parallax with the pointer (desktop only).
    if (drift && this.pointer.x < 5) {
      this.camera.position.x += (this.pointer.x * 0.35 - this.camera.position.x) * ease(3);
      this.camera.position.y += (this.pointer.y * 0.2 - this.camera.position.y) * ease(3);
    }
    this.camera.lookAt(0, 0, -12);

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
    this.projected.set(0, (CARD_H / 2) * group.scale.y + 0.25, 0).applyMatrix4(group.matrixWorld).project(this.camera);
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
