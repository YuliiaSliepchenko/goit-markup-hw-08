/* ITENAI Starfield: dependency-free Canvas 2D with mouse-reactive spectral color. */
(() => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const surfaces = [];
  for (const element of document.querySelectorAll('.home-header, .home-content > section, .footer-section')) {
    const style = getComputedStyle(element);
    const hasHeroPicture = element.classList.contains('hero-section--full-image');
    if (style.backgroundImage !== 'none' && !hasHeroPicture) continue;
    const layer = document.createElement('canvas');
    const context = layer.getContext('2d');
    if (!context) continue;
    layer.className = 'starfield-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.position = 'absolute';
    layer.hidden = true;
    if (style.position === 'static') element.classList.add('starfield-surface--static');
    element.classList.add('starfield-surface');
    element.prepend(layer);
    if (getComputedStyle(element).isolation !== 'isolate') {
      layer.remove();
      element.classList.remove('starfield-surface', 'starfield-surface--static');
      continue;
    }
    const lightBackground = element.matches('.home-content > .home-band:not(.home-band--dark)');
    surfaces.push({ element, layer, context, lightBackground });
  }
  if (!surfaces.length) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, active: false };
  const palette = [
    [151, 190, 240],
    [172, 208, 250],
    [137, 180, 234],
    [160, 201, 247],
  ];
  const studioPalette = [[158, 94, 243], [226, 107, 212], [98, 223, 252], [103, 117, 250]];
  const random = (a, b) => a + Math.random() * (b - a);
  const mix = (a, b, t) => a + (b - a) * t;
  let stars = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let frame = 0;
  let raf = 0;

  function resize() {
    width = document.documentElement.clientWidth;
    height = document.documentElement.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const density = width < 680 ? 0.00012 : 0.00018;
    const count = Math.min(330, Math.max(55, Math.round(width * height * density)));
    stars = Array.from({ length: count }, () => ({
      x: random(0, width),
      y: random(0, height),
      r: random(.35, 1.65),
      alpha: random(.15, .8),
      phase: random(0, 7),
      speed: random(.002, .014),
      hue: Math.floor(random(0, palette.length)),
      influence: 0,
      drift: random(.04, .3),
    }));
  }

  function paintSurfaces() {
    for (const { element, layer, context, lightBackground } of surfaces) {
      const bounds = element.getBoundingClientRect();
      // Use the same viewport boundary on both sides of a section join.
      const left = Math.max(0, bounds.left);
      const top = Math.max(0, bounds.top);
      const right = Math.min(width, bounds.right);
      const bottom = Math.min(height, bounds.bottom);
      layer.hidden = right <= left || bottom <= top;
      if (layer.hidden) continue;

      const sourceWidth = (right - left) * dpr;
      const sourceHeight = (bottom - top) * dpr;
      const pixelWidth = Math.ceil(sourceWidth);
      const pixelHeight = Math.ceil(sourceHeight);
      if (layer.width !== pixelWidth) layer.width = pixelWidth;
      if (layer.height !== pixelHeight) layer.height = pixelHeight;
      layer.style.left = `${left - bounds.left - element.clientLeft}px`;
      layer.style.top = `${top - bounds.top - element.clientTop}px`;
      layer.style.width = `${right - left}px`;
      layer.style.height = `${bottom - top}px`;
      context.clearRect(0, 0, pixelWidth, pixelHeight);
      if (lightBackground) {
        context.fillStyle = '#f6f1ff';
        context.fillRect(0, 0, pixelWidth, pixelHeight);
      }
      context.drawImage(canvas, left * dpr, top * dpr, sourceWidth, sourceHeight, 0, 0, pixelWidth, pixelHeight);
    }
  }

  function draw() {
    if (!reduced.matches) frame++;
    ctx.clearRect(0, 0, width, height);

    const radius = width < 680 ? 155 : 235;
    if (pointer.active) {
      const halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, radius * 1.5);
      halo.addColorStop(0, 'rgba(151, 190, 240, 0.22)');
      halo.addColorStop(0.5, 'rgba(172, 208, 250, 0.10)');
      halo.addColorStop(1, 'rgba(172, 208, 250, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);
    }

    for (const star of stars) {
      const dx = pointer.x - star.x;
      const dy = pointer.y - star.y;
      const distance = Math.hypot(dx, dy);
      const near = pointer.active ? Math.max(0, 1 - distance / radius) : 0;
      star.influence = mix(star.influence, near, near > star.influence ? .12 : .035);
      const twinkle = Math.sin(frame * star.speed + star.phase);
      let x = star.x + Math.sin(frame * .002 + star.phase) * star.drift * 5;
      let y = star.y + Math.cos(frame * .0015 + star.phase) * star.drift * 5;
      if (distance > 1 && near) {
        x -= dx / distance * near * 17;
        y -= dy / distance * near * 17;
      }

      const base = palette[star.hue];
      const excited = studioPalette[(star.hue + 2) % studioPalette.length];
      const color = base.map((value, i) => Math.round(mix(value, excited[i], star.influence))).join(',');
      const alpha = Math.min(1, (star.alpha + twinkle * .12) * (1 + star.influence * 1.2));
      if (star.influence > .07) {
        const glowRadius = star.influence * 12 + 5;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, glowRadius);
        glow.addColorStop(0, `rgba(${color},${.2 * star.influence})`);
        glow.addColorStop(1, `rgba(${color},0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = `rgba(${color},${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, star.r + star.influence * 1.65, 0, Math.PI * 2);
      ctx.fill();
    }

    paintSurfaces();
    if (!document.hidden && !reduced.matches) raf = requestAnimationFrame(draw);
  }

  function restart() {
    cancelAnimationFrame(raf);
    if (!document.hidden) draw();
  }

  function updatePointer({ clientX, clientY }) {
    pointer.x = clientX;
    pointer.y = clientY;
    pointer.active = true;
    if (reduced.matches) restart();
  }

  function clearPointer() {
    pointer.active = false;
    if (reduced.matches) restart();
  }

  addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch') updatePointer(event);
  }, { capture: true, passive: true });

  function updateTouch(event) {
    const touch = event.touches[0];
    if (touch) updatePointer(touch);
    else clearPointer();
  }

  // Passive touch events keep tracking the finger during native scrolling.
  for (const event of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
    addEventListener(event, updateTouch, { capture: true, passive: true });
  }

  document.documentElement.addEventListener('pointerleave', clearPointer);
  addEventListener('blur', clearPointer);
  addEventListener('resize', () => {
    resize();
    restart();
  });
  addEventListener('scroll', () => {
    if (reduced.matches) paintSurfaces();
  }, { passive: true });
  document.addEventListener('visibilitychange', restart);
  reduced.addEventListener?.('change', restart);
  resize();
  restart();
})();
