'use strict';
/* Digi Mode seasonal layer. Loaded only while the admin Christmas setting is active. */
(() => {
  if (document.documentElement.dataset.season !== 'christmas') return;

  const pathname = window.location.pathname.toLowerCase();
  if (pathname !== '/' && !pathname.endsWith('/index.html')) return;
  document.body.classList.add('xmas-home');
  const hero = document.querySelector('.hero-section');


  if(matchMedia('(prefers-reduced-motion: reduce), (max-width: 760px)').matches||navigator.connection?.saveData)return;
  const motionEnabled = true;
  document.body.classList.add('xmas-motion-on');
  const layer = document.createElement('div');
  layer.className = 'xmas-layer';
  layer.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  canvas.className = 'xmas-snow';
  layer.append(canvas);
  document.body.append(layer);

  if (hero) {
    const heroSnow = document.createElement('canvas');
    heroSnow.className = 'xmas-hero-snow';
    heroSnow.setAttribute('aria-hidden', 'true');
    hero.prepend(heroSnow);
  }

  const glow = document.createElement('span');
  glow.className = 'xmas-lantern-glow';
  glow.setAttribute('aria-hidden', 'true');
  document.querySelector('.hero-section')?.append(glow);

  const placeOrnament = (host, className = '') => {
    if (!host || host.querySelector(':scope > .xmas-card-ornament')) return;
    const badge = document.createElement('span');
    badge.className = `xmas-card-ornament ${className}`.trim();
    const image = document.createElement('img');
    image.src = '/assets/images/christmas-hat-3d.svg';
    image.alt = '';
    image.draggable = false;
    image.setAttribute('aria-hidden', 'true');
    badge.append(image);
    host.append(badge);
  };
  const decorateHome = () => {
    document.querySelectorAll('.cat-strip-card, .pillar-item, #featuredProducts .product-card, .shop-update-card, .brand-badge').forEach(card =>
      placeOrnament(card, 'xmas-card-ornament--card'));
  };
  decorateHome();
  const cardObserver = new MutationObserver(decorateHome);
  cardObserver.observe(document.body, { childList: true, subtree: true });

  canvas.hidden = false;

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;
  const heroCtx = hero?.querySelector('.xmas-hero-snow')?.getContext('2d', { alpha: true });
  const heroCanvas = hero?.querySelector('.xmas-hero-snow');
  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let frame = 0;
  let lastTime = 0;
  let elapsed = 0;
  let disposed = false;
  const random = (min, max) => min + Math.random() * (max - min);
  const makeParticle = (initial = false) => {
    const depth = Math.random();
    const crystalline = Math.random() < .28;
    return {
      x: random(0, width),
      y: initial ? random(0, height) : random(-height * .12, -8),
      depth,
      radius: crystalline ? random(3.1, 5.2) : .65 + depth * 2.45,
      speed: .22 + depth * .9 + (crystalline ? .12 : 0),
      drift: random(5, 29),
      phase: random(0, Math.PI * 2),
      rotation: random(0, Math.PI * 2),
      spin: random(-.28, .28),
      alpha: crystalline ? random(.43, .78) : random(.26, .76),
      crystalline,
    };
  };

  const resize = () => {
    const previousWidth = width;
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (heroCanvas && heroCtx && hero) {
      heroCanvas.width = Math.round(hero.clientWidth * dpr);
      heroCanvas.height = Math.round(hero.clientHeight * dpr);
      heroCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const areaCount = Math.round(width * height / 7600);
    const count = Math.min(190, Math.max(width < 640 ? 62 : 96, areaCount));
    if (!previousWidth || !particles.length) particles = Array.from({ length: count }, () => makeParticle(true));
    else {
      particles.length = Math.min(particles.length, count);
      while (particles.length < count) particles.push(makeParticle(true));
      particles.forEach(p => { p.x = (p.x / previousWidth) * width; });
    }
    particles.sort((a, b) => a.depth - b.depth);
    if (!motionEnabled) drawStatic();
  };

  const drawCrystal = (target, p, offsetY = 0) => {
    target.save();
    target.translate(p.x, p.y - offsetY);
    target.rotate(p.rotation);
    target.strokeStyle = `rgba(225, 239, 248, ${p.alpha * .9})`;
    target.shadowColor = 'rgba(185, 212, 229, .78)';
    target.shadowBlur = p.depth > .66 ? 5 : 2;
    target.lineWidth = .78;
    target.lineCap = 'round';
    for (let arm = 0; arm < 6; arm++) {
      target.rotate(Math.PI / 3);
      target.beginPath();
      target.moveTo(0, 0);
      target.lineTo(0, p.radius * 2.3);
      target.moveTo(0, p.radius * 1.12);
      target.lineTo(-p.radius * .48, p.radius * 1.62);
      target.moveTo(0, p.radius * 1.12);
      target.lineTo(p.radius * .48, p.radius * 1.62);
      target.stroke();
    }
    target.restore();
  };

  const drawParticle = (target, p, offsetY = 0) => {
    target.globalAlpha = p.alpha;
    if (p.crystalline) drawCrystal(target, p, offsetY);
    else {
      target.fillStyle = p.depth > .74 ? '#f5f7fa' : '#dce8ef';
      target.shadowColor = p.depth > .68 ? 'rgba(235,246,255,.48)' : 'transparent';
      target.shadowBlur = p.depth > .68 ? 3 : 0;
      target.beginPath();
      target.ellipse(p.x, p.y - offsetY, p.radius, p.radius * .88, p.rotation, 0, Math.PI * 2);
      target.fill();
      target.shadowBlur = 0;
    }
    target.globalAlpha = 1;
  };

  const drawStatic = () => {
    ctx.clearRect(0, 0, width, height);
    if (heroCtx && heroCanvas && hero) heroCtx.clearRect(0, 0, hero.clientWidth, hero.clientHeight);
    const heroTop = hero?.getBoundingClientRect().top ?? -Infinity;
    const heroBottom = hero ? heroTop + hero.clientHeight : -Infinity;
    for (const p of particles) {
      drawParticle(ctx, p);
      if (heroCtx && p.y >= heroTop && p.y <= heroBottom) drawParticle(heroCtx, p, heroTop);
    }
    ctx.globalAlpha = 1;
  };

  const render = now => {
    if (disposed) return;
    if (!lastTime) lastTime = now;
    const dt = Math.min((now - lastTime) / 16.67, 2.2);
    lastTime = now;
    elapsed += dt * .012;
    ctx.clearRect(0, 0, width, height);
    if (heroCtx && heroCanvas && hero) heroCtx.clearRect(0, 0, hero.clientWidth, hero.clientHeight);
    const heroTop = hero?.getBoundingClientRect().top ?? -Infinity;
    const heroBottom = hero ? heroTop + hero.clientHeight : -Infinity;
    for (const p of particles) {
      p.y += p.speed * dt;
      p.x += (Math.sin(elapsed + p.phase) * .32 + .18) * dt;
      p.x += Math.sin((p.y / Math.max(height, 1)) * Math.PI * 2 + p.phase) * p.drift * .003 * dt;
      p.rotation += p.spin * .012 * dt;
      if (p.y > height + 10 || p.x > width + 12 || p.x < -12) Object.assign(p, makeParticle());
      drawParticle(ctx, p);
      if (heroCtx && p.y >= heroTop && p.y <= heroBottom) drawParticle(heroCtx, p, heroTop);
    }
    ctx.globalAlpha = 1;
    frame = requestAnimationFrame(render);
  };

  const start = () => {
    if (disposed || document.hidden || frame || !motionEnabled) return;
    lastTime = 0;
    frame = requestAnimationFrame(render);
  };
  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
  };
  const visibility = () => document.hidden ? stop() : start();
  const cleanup = () => {
    disposed = true;
    stop();
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('pagehide', cleanup);
    cardObserver.disconnect();
    layer.remove();
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', cleanup, { once: true });
  start();
})();
