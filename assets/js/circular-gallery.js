/*
 * Circular Gallery, adapted to plain JavaScript from React Bits.
 * https://reactbits.dev/components/circular-gallery
 * Copyright (c) 2026 David Haz
 * MIT + Commons Clause License Condition v1.0.
 * Full license: ../vendor/REACT-BITS-LICENSE.txt
 */

const grid = document.querySelector('#screens .shots');
if (grid) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mod = (n, m) => ((n % m) + m) % m;
  const pad = n => String(n).padStart(2, '0');
  let active = null;
  let generation = 0;
  let near = false;
  let library = null;

  const items = [...grid.children].map(el => {
    const img = el.querySelector('img');
    const cap = el.querySelector('.shot-cap');
    return { img, caption: cap ? cap.textContent : '', alt: img.alt };
  });

  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('Gallery image could not be loaded'));
      im.src = src;
    });
  }

  async function init() {
    if (active || reduced.matches || !near) return;
    const token = ++generation;
    let gl = null;
    const canvas = document.createElement('canvas');
    try {
      const attrs = { alpha: true, antialias: true, premultipliedAlpha: false };
      try { gl = canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs); } catch (_) {}
      if (!gl) return;
      if (!library) library = import('../vendor/ogl-1.0.11.min.js');
      const [ogl, images] = await Promise.all([
        library,
        Promise.all(items.map(item => loadImage(item.img.src)))
      ]);
      if (token !== generation || reduced.matches) {
        const lose = gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
        return;
      }
      active = build(ogl, canvas, images);
    } catch (_) {
      const lose = gl && gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      // The original, corrected grid remains available.
    }
  }

  function build(ogl, canvas, images) {
    const { Camera, Mesh, Plane, Program, Renderer, Texture, Transform } = ogl;
    const n = items.length;
    const root = node('div', 'circular-gallery');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-roledescription', 'carousel');
    root.setAttribute('aria-label', 'Pizza Hut app screens');

    const stage = node('div', 'cg-stage');
    stage.tabIndex = 0;
    stage.setAttribute('aria-label', 'Image gallery. Use the left and right arrow keys to change screens.');
    canvas.className = 'cg-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    stage.appendChild(canvas);
    root.appendChild(stage);

    const footer = node('div', 'cg-footer');
    const stack = node('div', 'cg-captions');
    stack.id = 'pizza-gallery-caption';
    stack.setAttribute('aria-live', 'polite');
    stack.setAttribute('aria-atomic', 'true');
    stage.setAttribute('aria-describedby', stack.id);

    const layers = [node('div', 'cg-caption'), node('div', 'cg-caption')];
    layers.forEach(l => { l.setAttribute('aria-hidden', 'true'); stack.appendChild(l); });

    const controls = node('div', 'cg-controls');
    const prev = node('button', 'cg-button');
    const next = node('button', 'cg-button');
    prev.type = next.type = 'button';
    prev.setAttribute('aria-label', 'Previous screen');
    next.setAttribute('aria-label', 'Next screen');
    prev.appendChild(arrow(false));
    next.appendChild(arrow(true));
    const counter = node('span', 'cg-counter');
    counter.setAttribute('aria-hidden', 'true');
    controls.append(prev, counter, next);
    footer.append(stack, controls);
    root.appendChild(footer);
    const hint = node('p', 'cg-hint', 'Drag or swipe to explore the screens');
    hint.setAttribute('aria-hidden', 'true');
    root.appendChild(hint);

    function arrow(right) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('width', '20');
      svg.setAttribute('height', '20');
      svg.setAttribute('aria-hidden', 'true');
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', right ? 'M4 12h15m-6-6 6 6-6 6' : 'M20 12H5m6-6-6 6 6 6');
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', 'currentColor');
      p.setAttribute('stroke-width', '1.7');
      p.setAttribute('stroke-linecap', 'round');
      p.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(p);
      return svg;
    }

    grid.before(root);
    grid.hidden = true;

    let renderer, camera, scene, geometry;
    const abort = new AbortController();
    const signal = abort.signal;
    let destroyed = false, raf = 0, lastTime = 0, visible = true;
    let ro = null, io = null, wheelTimer = 0;
    let current = 0, target = 0, selected = -1, layer = 0;
    let width = 1, height = 1, spacingPx = 1, unitsPerPx = 1;
    let meds = [], textures = [], drag = null;

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(raf);
      clearTimeout(wheelTimer);
      abort.abort();
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      grid.hidden = false;
      root.remove();
      const gl = renderer && renderer.gl;
      if (gl) {
        const lose = gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
      }
      if (active && active.destroy === destroy) active = null;
    }

    try {
      renderer = new Renderer({
        canvas, webgl: canvas.getContext('webgl2') ? 2 : 1,
        alpha: true, antialias: true, dpr: Math.min(window.devicePixelRatio || 1, 2)
      });
      const gl = renderer.gl;
      gl.clearColor(0, 0, 0, 0);
      camera = new Camera(gl, { fov: 45 });
      camera.position.z = 20;
      scene = new Transform();
      geometry = new Plane(gl, { widthSegments: 16, heightSegments: 24 });

      textures = images.map(image => {
        const t = new Texture(gl, { image, generateMipmaps: false, minFilter: gl.LINEAR, magFilter: gl.LINEAR });
        return t;
      });

      const vertex = [
        'precision highp float;',
        'attribute vec3 position;',
        'attribute vec2 uv;',
        'uniform mat4 modelViewMatrix;',
        'uniform mat4 projectionMatrix;',
        'uniform float uTime;',
        'uniform float uSpeed;',
        'varying vec2 vUv;',
        'void main() {',
        '  vUv = uv;',
        '  vec3 p = position;',
        '  p.z = (sin(p.x * 4.0 + uTime) * 1.5 + cos(p.y * 2.0 + uTime) * 1.5) * uSpeed;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
        '}'
      ].join('\n');
      const fragment = [
        'precision highp float;',
        'uniform vec2 uPlaneSizes;',
        'uniform sampler2D tMap;',
        'uniform float uBorderRadius;',
        'uniform float uFocus;',
        'varying vec2 vUv;',
        'float roundedBoxSDF(vec2 p, vec2 b, float r) {',
        '  vec2 d = abs(p) - b + vec2(r);',
        '  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;',
        '}',
        'void main() {',
        '  vec4 color = texture2D(tMap, vUv);',
        '  float radius = min(uPlaneSizes.x, uPlaneSizes.y) * uBorderRadius;',
        '  float d = roundedBoxSDF((vUv - 0.5) * uPlaneSizes, uPlaneSizes * 0.5, radius);',
        '  float aa = uPlaneSizes.x * 0.006;',
        '  float alpha = 1.0 - smoothstep(-aa, aa, d);',
        '  float edge = 1.0 - smoothstep(0.0, aa + 0.025, abs(d + 0.018));',
        '  vec3 rgb = mix(color.rgb, vec3(0.96, 0.93, 0.87), edge * 0.24);',
        '  rgb *= mix(0.78, 1.0, uFocus);',
        '  gl_FragColor = vec4(rgb, alpha);',
        '}'
      ].join('\n');

      // Two copies keep the circular gallery filled on wide screens.
      for (let i = 0; i < n * 2; i++) {
        const index = i % n;
        const im = images[index];
        const program = new Program(gl, {
          vertex, fragment,
          depthTest: false, depthWrite: false, transparent: true,
          uniforms: {
            tMap: { value: textures[index] },
            uPlaneSizes: { value: [1, 1] },
            uSpeed: { value: 0 },
            uTime: { value: 0 },
            uBorderRadius: { value: 0.085 },
            uFocus: { value: 1 }
          }
        });
        const mesh = new Mesh(gl, { geometry, program });
        mesh.setParent(scene);
        meds.push({ mesh, program, index, slot: i, aspect: im.naturalWidth / im.naturalHeight });
      }
    } catch (err) {
      destroy();
      const lose = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (lose) {
        const ext = lose.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
      }
      throw err;
    }

    let viewport = { width: 1, height: 1 };
    let bend = 1.6;

    function setCaption(index) {
      if (index === selected) return;
      const first = selected === -1;
      selected = index;
      if (!first) layer = 1 - layer;
      const el = layers[layer];
      el.replaceChildren();
      const text = items[index].caption;
      el.appendChild(node('p', 'cg-caption-text', text));
      el.appendChild(node('span', 'visually-hidden', items[index].alt));
      layers.forEach((l, i) => {
        l.classList.toggle('is-active', i === layer);
        l.setAttribute('aria-hidden', i === layer ? 'false' : 'true');
      });
      counter.textContent = pad(index + 1) + ' / ' + pad(n);
      root.dataset.index = String(index);
    }

    function resize() {
      if (destroyed) return;
      width = Math.max(1, stage.clientWidth);
      height = Math.max(1, stage.clientHeight);
      renderer.setSize(width, height);
      camera.perspective({ aspect: width / height });
      const vh = 2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.z;
      viewport = { width: vh * width / height, height: vh };
      unitsPerPx = vh / height;
      const mobile = width < 600;
      bend = mobile ? 0.18 : (width < 900 ? 1.0 : 1.6);
      const maxAspect = Math.max(...meds.map(m => m.aspect));
      const imageH = Math.min(height * (mobile ? 0.91 : 0.84), (width * (mobile ? 0.68 : 0.31)) / maxAspect);
      spacingPx = imageH * maxAspect + (mobile ? 22 : Math.max(30, width * 0.035));
      for (const m of meds) {
        const h = imageH * unitsPerPx;
        m.mesh.scale.set(h * m.aspect, h, 1);
        m.program.uniforms.uPlaneSizes.value = [h * m.aspect, h];
      }
      wake();
    }

    function render(now) {
      raf = 0;
      if (destroyed || !visible || document.hidden) { lastTime = 0; return; }
      const dt = lastTime ? Math.min(64, now - lastTime) : 16.67;
      lastTime = now;
      const ease = drag && drag.axis === 'x' ? 0.28 : 0.12;
      current += (target - current) * (1 - Math.pow(1 - ease, dt / 16.67));
      if (Math.abs(target - current) < 0.0005) current = target;

      const H = viewport.width / 2;
      const B = Math.abs(bend);
      const R = (H * H + B * B) / (2 * B);
      const length = meds.length;
      let stillMoving = current !== target;
      for (const m of meds) {
        const offset = mod(m.slot - current + length / 2, length) - length / 2;
        const x = offset * spacingPx * unitsPerPx;
        const effectiveX = Math.min(Math.abs(x), H);
        const arc = R - Math.sqrt(Math.max(0, R * R - effectiveX * effectiveX));
        m.mesh.position.x = x;
        m.mesh.position.y = -arc + (bend * unitsPerPx * 28);
        m.mesh.rotation.z = -Math.sign(x) * Math.asin(Math.min(1, effectiveX / R));
        m.program.uniforms.uFocus.value = 1 - Math.min(1, Math.abs(offset)) * 0.75;
        m.program.uniforms.uSpeed.value = Math.max(-0.12, Math.min(0.12, (target - current) * 0.12));
        m.program.uniforms.uTime.value = now * 0.001;
      }
      setCaption(mod(Math.round(current), n));
      renderer.render({ scene, camera });
      if (stillMoving) wake();
      else lastTime = 0;
    }

    function wake() {
      if (!raf && !destroyed && visible && !document.hidden) raf = requestAnimationFrame(render);
    }
    function step(dir) {
      target = Math.round(target) + dir;
      wake();
    }

    prev.addEventListener('click', () => step(-1), { signal });
    next.addEventListener('click', () => step(1), { signal });
    root.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'Home') { e.preventDefault(); target = Math.round(target / n) * n; wake(); }
      else if (e.key === 'End') {
        e.preventDefault();
        const base = Math.round(target) - mod(Math.round(target), n);
        target = base + n - 1;
        wake();
      }
    }, { signal });

    stage.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (drag) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: current, initial: Math.round(target), axis: null, lastX: e.clientX, time: performance.now(), velocity: 0 };
    }, { signal });

    stage.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.axis) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dy) >= Math.abs(dx)) { drag = null; return; }
        drag.axis = 'x';
        stage.classList.add('is-dragging');
        try { stage.setPointerCapture(e.pointerId); } catch (_) {}
      }
      e.preventDefault();
      const now = performance.now();
      drag.velocity = (e.clientX - drag.lastX) / Math.max(1, now - drag.time);
      drag.lastX = e.clientX;
      drag.time = now;
      target = drag.start - dx / spacingPx;
      wake();
    }, { signal });

    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      stage.classList.remove('is-dragging');
      if (d.axis !== 'x') return;
      const dx = e.clientX - d.x;
      if (e.type === 'pointercancel') {
        target = Math.round(target);
      } else {
        const velocity = performance.now() - d.time < 100 ? d.velocity : 0;
        target = Math.round(target - Math.max(-1, Math.min(1, velocity)) * 0.35);
        if (Math.abs(dx) > 35 && target === d.initial) target = d.initial + (dx < 0 ? 1 : -1);
      }
      try { if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId); } catch (_) {}
      wake();
    }
    stage.addEventListener('pointerup', endDrag, { signal });
    stage.addEventListener('pointercancel', endDrag, { signal });
    stage.addEventListener('lostpointercapture', e => { if (drag && drag.axis === 'x') endDrag(e); }, { signal });

    stage.addEventListener('wheel', e => {
      if (e.ctrlKey) return;
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2;
      const shifted = e.shiftKey && Math.abs(e.deltaY) > 0 && Math.abs(e.deltaX) === 0;
      // Vertical scrolling always continues through the page.
      if (!horizontal && !shifted) return;
      e.preventDefault();
      let delta = horizontal ? e.deltaX : e.deltaY;
      if (e.deltaMode === 1) delta *= 16;
      else if (e.deltaMode === 2) delta *= width;
      const movement = Math.max(-spacingPx, Math.min(spacingPx, delta)) / spacingPx;
      target += movement;
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => {
        target = Math.round(target);
        wake();
      }, 130);
      wake();
    }, { signal, passive: false });

    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      if (!destroyed) { ++generation; destroy(); }
    }, { signal });

    ro = new ResizeObserver(resize);
    ro.observe(stage);
    io = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) wake();
      else { cancelAnimationFrame(raf); raf = 0; lastTime = 0; }
    });
    io.observe(stage);
    document.addEventListener('visibilitychange', wake, { signal });
    setCaption(0);
    resize();
    return { destroy };
  }

  function start() {
    near = true;
    init();
  }
  if ('IntersectionObserver' in window) {
    const lazy = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        lazy.disconnect();
        start();
      }
    }, { rootMargin: '900px 0px' });
    lazy.observe(grid.parentElement);
  } else start();

  reduced.addEventListener('change', () => {
    ++generation;
    if (active) active.destroy();
    if (!reduced.matches) init();
  });
}
