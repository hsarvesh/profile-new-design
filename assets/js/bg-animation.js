/**
 * Interactive Mouse-Reactive Background Animation
 * Randomly selects a different preset from all 10 options on every page load/refresh.
 * Optional query overrides: ?bg=<preset> or ?bg-preview=1
 */
(function () {
  'use strict';

  const PRESETS = {
    neural: {
      name: 'Neural Constellation',
      desc: 'AI nodes connected by glowing synapses that illuminate and link to your cursor.'
    },
    spotlight: {
      name: 'Aurora Spotlight',
      desc: 'Smooth indigo-cyan radial aura trailing the cursor with drifting luminous embers.'
    },
    particles: {
      name: 'Magnetic Field',
      desc: 'Micro-particles that swirl, energize to cyan, and spring back as your mouse moves.'
    },
    grid: {
      name: 'Cyber Grid & Ripples',
      desc: 'Architectural dot matrix that warps near the cursor and emits ripples on motion.'
    },
    waves: {
      name: 'Flowing Aurora Waves',
      desc: 'Layered glowing silk ribbons whose flow and intensity respond to cursor movement.'
    },
    flow: {
      name: 'Vector Flow Field',
      desc: 'Luminous hairline trails gliding along curved streamlines bent by your cursor.'
    },
    starfield: {
      name: '3D Starfield Parallax',
      desc: 'Depth-layered starfield whose 3D perspective tilts and speeds up with mouse motion.'
    },
    hex: {
      name: 'Hexagonal Mesh',
      desc: 'Subtle honeycomb matrix whose cells ignite in cyan-indigo glow under your cursor.'
    },
    orbit: {
      name: 'Orbital Gravity',
      desc: 'Drifting micro-satellites that pull into luminous orbits around the moving cursor.'
    },
    sparks: {
      name: 'Bioluminescent Trail',
      desc: 'Clean dark backdrop that paints a glowing ribbon and delicate sparks along mouse motion.'
    }
  };

  const PRESET_KEYS = Object.keys(PRESETS);
  const STORAGE_KEY = 'sarvesh_bg_preset';
  const SESSION_LAST_KEY = 'sarvesh_bg_last_random';

  const params = new URLSearchParams(window.location.search);
  const isPreview = params.get('bg-preview') === '1';
  const explicitBg = params.get('bg');

  function pickRandomPreset() {
    let last = null;
    try {
      last = window.sessionStorage.getItem(SESSION_LAST_KEY);
    } catch (_) {
      last = null;
    }
    const candidates = PRESET_KEYS.length > 1 && last
      ? PRESET_KEYS.filter((key) => key !== last)
      : PRESET_KEYS;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    try {
      window.sessionStorage.setItem(SESSION_LAST_KEY, chosen);
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
    return chosen;
  }

  let activePreset = explicitBg && (PRESETS[explicitBg] || explicitBg === 'off')
    ? explicitBg
    : (isPreview ? (localStorage.getItem(STORAGE_KEY) || pickRandomPreset()) : pickRandomPreset());

  // Create full-screen non-blocking canvas
  const canvas = document.createElement('canvas');
  canvas.id = 'bg-animation-canvas';
  canvas.dataset.bgPreset = activePreset;
  canvas.setAttribute('aria-hidden', 'true');
  window.__bgAnimation = {
    get current() {
      return activePreset;
    },
    presets: PRESET_KEYS
  };
  Object.assign(canvas.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    width: '100%',
    height: '100%',
    zIndex: '0',
    pointerEvents: 'none'
  });
  document.body.insertBefore(canvas, document.body.firstChild);

  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let time = 0;

  const mouse = {
    x: -9999,
    y: -9999,
    smoothX: window.innerWidth * 0.5,
    smoothY: window.innerHeight * 0.5,
    vx: 0,
    vy: 0,
    speed: 0,
    active: false
  };

  // Preset state containers
  let nodes = [];
  let embers = [];
  let magParticles = [];
  let ripples = [];
  let lastRippleTime = 0;
  let flowTracers = [];
  let stars = [];
  let hexCells = [];
  let orbiters = [];
  let trailPoints = [];
  let sparkParticles = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initPresetState();
  }

  function initPresetState() {
    const area = width * height;

    // 1. Neural Constellation nodes
    const nodeCount = Math.max(38, Math.min(95, Math.floor(area / 17000)));
    nodes = Array.from({ length: nodeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: 1.5 + Math.random() * 1.8,
      hue: Math.random() > 0.45 ? 'cyan' : 'indigo'
    }));

    // 2. Spotlight embers
    const emberCount = Math.max(28, Math.min(65, Math.floor(area / 24000)));
    embers = Array.from({ length: emberCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -0.15 - Math.random() * 0.35,
      r: 1 + Math.random() * 2.2,
      alpha: 0.15 + Math.random() * 0.35
    }));

    // 3. Magnetic particles
    const magCount = Math.max(70, Math.min(160, Math.floor(area / 10000)));
    magParticles = Array.from({ length: magCount }, () => {
      const ox = Math.random() * width;
      const oy = Math.random() * height;
      return {
        ox,
        oy,
        x: ox,
        y: oy,
        vx: 0,
        vy: 0,
        r: 1.4 + Math.random() * 2,
        driftPhase: Math.random() * Math.PI * 2,
        energy: 0
      };
    });

    // 4. Ripples
    ripples = [];

    // 6. Vector Flow Field tracers
    const tracerCount = Math.max(85, Math.min(180, Math.floor(area / 9500)));
    flowTracers = Array.from({ length: tracerCount }, () => {
      const x = Math.random() * width;
      const y = Math.random() * height;
      return {
        x,
        y,
        px: x,
        py: y,
        speed: 1.1 + Math.random() * 1.4,
        hue: Math.random() > 0.4 ? 'cyan' : 'indigo',
        life: Math.random() * 140
      };
    });

    // 7. 3D Starfield
    const starCount = Math.max(120, Math.min(260, Math.floor(area / 6500)));
    stars = Array.from({ length: starCount }, () => ({
      x: (Math.random() - 0.5) * width * 1.6,
      y: (Math.random() - 0.5) * height * 1.6,
      z: Math.random() * 900 + 80,
      hue: Math.random() > 0.35 ? 'cyan' : 'indigo'
    }));

    // 8. Hexagonal Mesh
    const hexR = 34;
    const hexW = Math.sqrt(3) * hexR;
    const hexH = 1.5 * hexR;
    hexCells = [];
    const cols = Math.ceil(width / hexW) + 2;
    const rows = Math.ceil(height / hexH) + 2;
    for (let row = -1; row < rows; row++) {
      for (let col = -1; col < cols; col++) {
        const cx = col * hexW + (row % 2 ? hexW / 2 : 0);
        const cy = row * hexH;
        hexCells.push({ cx, cy, r: hexR - 2, glow: 0 });
      }
    }

    // 9. Orbital Gravity
    const orbCount = Math.max(42, Math.min(85, Math.floor(area / 19000)));
    orbiters = Array.from({ length: orbCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 1.2,
      vy: (Math.random() - 0.5) * 1.2,
      r: 1.5 + Math.random() * 2.2,
      trail: [],
      hue: Math.random() > 0.45 ? 'cyan' : 'indigo'
    }));

    // 10. Trail & sparks
    trailPoints = [];
    sparkParticles = [];
  }

  function drawNeural() {
    const linkDist = 145;
    const mouseDist = 195;

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      n.x += n.vx;
      n.y += n.vy;

      if (n.x < 0 || n.x > width) n.vx *= -1;
      if (n.y < 0 || n.y > height) n.vy *= -1;

      if (mouse.active) {
        const dx = mouse.x - n.x;
        const dy = mouse.y - n.y;
        const d = Math.hypot(dx, dy);
        if (d < mouseDist && d > 1) {
          const pull = (1 - d / mouseDist) * 0.018;
          n.x += dx * pull;
          n.y += dy * pull;
        }
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < linkDist) {
          const alpha = (1 - d / linkDist) * 0.24;
          ctx.strokeStyle = `rgba(99, 102, 241, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      if (mouse.active) {
        const md = Math.hypot(mouse.x - a.x, mouse.y - a.y);
        if (md < mouseDist) {
          const alpha = (1 - md / mouseDist) * 0.6;
          ctx.strokeStyle = `rgba(6, 182, 212, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      let glow = 0.45;
      let radius = n.r;
      if (mouse.active) {
        const md = Math.hypot(mouse.x - n.x, mouse.y - n.y);
        if (md < mouseDist) {
          const boost = 1 - md / mouseDist;
          glow += boost * 0.55;
          radius += boost * 1.8;
        }
      }
      ctx.fillStyle = n.hue === 'cyan'
        ? `rgba(6, 182, 212, ${glow.toFixed(3)})`
        : `rgba(129, 140, 248, ${glow.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(n.x, n.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (mouse.active) {
      const grad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 130);
      grad.addColorStop(0, 'rgba(6, 182, 212, 0.14)');
      grad.addColorStop(1, 'rgba(6, 182, 212, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 130, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSpotlight() {
    const cx = mouse.smoothX;
    const cy = mouse.smoothY;

    const outerRadius = Math.max(width, height) * 0.36;
    const g1 = ctx.createRadialGradient(cx, cy, 0, cx, cy, outerRadius);
    g1.addColorStop(0, 'rgba(6, 182, 212, 0.22)');
    g1.addColorStop(0.35, 'rgba(99, 102, 241, 0.13)');
    g1.addColorStop(1, 'rgba(8, 11, 17, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, width, height);

    const ox = cx - mouse.vx * 3.5;
    const oy = cy - mouse.vy * 3.5;
    const g2 = ctx.createRadialGradient(ox, oy, 0, ox, oy, outerRadius * 0.55);
    g2.addColorStop(0, 'rgba(99, 102, 241, 0.18)');
    g2.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      e.x += e.vx;
      e.y += e.vy;
      if (e.y < -10) {
        e.y = height + 10;
        e.x = Math.random() * width;
      }
      if (e.x < 0) e.x = width;
      if (e.x > width) e.x = 0;

      const d = Math.hypot(cx - e.x, cy - e.y);
      const proximity = Math.max(0, 1 - d / 260);
      if (d < 160 && d > 1 && mouse.active) {
        e.x -= ((cx - e.x) / d) * proximity * 1.1;
        e.y -= ((cy - e.y) / d) * proximity * 1.1;
      }
      const alpha = e.alpha + proximity * 0.55;
      ctx.fillStyle = proximity > 0.3
        ? `rgba(6, 182, 212, ${Math.min(1, alpha).toFixed(3)})`
        : `rgba(148, 163, 184, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + proximity * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles() {
    const repelRadius = 165;
    for (let i = 0; i < magParticles.length; i++) {
      const p = magParticles[i];
      const homeX = p.ox + Math.sin(time * 0.015 + p.driftPhase) * 14;
      const homeY = p.oy + Math.cos(time * 0.013 + p.driftPhase) * 14;

      if (mouse.active) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const d = Math.hypot(dx, dy);
        if (d < repelRadius && d > 0.5) {
          const force = 1 - d / repelRadius;
          const angle = Math.atan2(dy, dx);
          p.vx += Math.cos(angle) * force * 2.1 - Math.sin(angle) * force * 0.9;
          p.vy += Math.sin(angle) * force * 2.1 + Math.cos(angle) * force * 0.9;
          p.energy = Math.min(1, p.energy + force * 0.25);
        }
      }

      p.vx += (homeX - p.x) * 0.035;
      p.vy += (homeY - p.y) * 0.035;
      p.vx *= 0.86;
      p.vy *= 0.86;
      p.x += p.vx;
      p.y += p.vy;
      p.energy *= 0.96;

      const r = Math.round(99 + (6 - 99) * p.energy);
      const g = Math.round(102 + (182 - 102) * p.energy);
      const b = Math.round(241 + (212 - 241) * p.energy);
      const alpha = 0.28 + p.energy * 0.65;

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + p.energy * 1.8, 0, Math.PI * 2);
      ctx.fill();

      if (p.energy > 0.15) {
        ctx.strokeStyle = `rgba(6, 182, 212, ${(p.energy * 0.45).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.5, p.y - p.vy * 2.5);
        ctx.stroke();
      }
    }
  }

  function drawGrid() {
    const spacing = 46;
    const warpRadius = 180;

    const now = performance.now();
    if (mouse.active && mouse.speed > 7 && now - lastRippleTime > 120) {
      ripples.push({ x: mouse.x, y: mouse.y, r: 8, maxR: 220, alpha: 0.45 });
      lastRippleTime = now;
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 3.8;
      rp.alpha *= 0.965;
      if (rp.r >= rp.maxR || rp.alpha < 0.02) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(6, 182, 212, ${rp.alpha.toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    const cols = Math.ceil(width / spacing) + 1;
    const rows = Math.ceil(height / spacing) + 1;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        let x = col * spacing;
        let y = row * spacing;
        let boost = 0;

        if (mouse.active) {
          const dx = x - mouse.x;
          const dy = y - mouse.y;
          const d = Math.hypot(dx, dy);
          if (d < warpRadius && d > 0.1) {
            const factor = 1 - d / warpRadius;
            const push = factor * 14;
            x += (dx / d) * push;
            y += (dy / d) * push;
            boost = factor;
          }
        }

        const radius = 1.2 + boost * 2.1;
        const alpha = 0.16 + boost * 0.7;
        ctx.fillStyle = boost > 0.25
          ? `rgba(6, 182, 212, ${alpha.toFixed(3)})`
          : `rgba(99, 102, 241, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawWaves() {
    const waveCount = 5;
    const cursorNormX = mouse.smoothX / Math.max(1, width);
    const cursorNormY = mouse.smoothY / Math.max(1, height);
    const energy = Math.min(1.8, 1 + mouse.speed * 0.025);

    for (let w = 0; w < waveCount; w++) {
      const baseY = height * (0.28 + w * 0.12) + (cursorNormY - 0.5) * (40 + w * 12);
      const amp = (28 + w * 8) * energy;
      const freq = 0.0032 + w * 0.0007;
      const speed = time * (0.022 + w * 0.004);
      const isCyan = w % 2 === 0;

      ctx.beginPath();
      for (let x = 0; x <= width; x += 14) {
        const distToMouse = mouse.active ? Math.exp(-Math.pow((x - mouse.x) / 220, 2)) : 0;
        const mousePull = distToMouse * (mouse.y - baseY) * 0.22;
        const y =
          baseY +
          Math.sin(x * freq + speed + cursorNormX * 3) * amp +
          Math.cos(x * freq * 0.5 - speed * 0.7) * (amp * 0.45) +
          mousePull;

        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      const alpha = 0.16 + (w === 2 ? 0.12 : 0) + (mouse.active ? 0.06 : 0);
      ctx.strokeStyle = isCyan
        ? `rgba(6, 182, 212, ${alpha.toFixed(3)})`
        : `rgba(99, 102, 241, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.6 + (w % 2) * 0.6;
      ctx.stroke();
    }
  }

  function drawFlow() {
    for (let i = 0; i < flowTracers.length; i++) {
      const t = flowTracers[i];
      t.px = t.x;
      t.py = t.y;

      let angle =
        Math.sin(t.x * 0.0035 + time * 0.006) * Math.PI * 0.9 +
        Math.cos(t.y * 0.0035 - time * 0.005) * Math.PI * 0.7;

      let boost = 0;
      if (mouse.active) {
        const dx = t.x - mouse.x;
        const dy = t.y - mouse.y;
        const d = Math.hypot(dx, dy);
        if (d < 220 && d > 1) {
          boost = 1 - d / 220;
          const swirlAngle = Math.atan2(dy, dx) + Math.PI * 0.45;
          angle = angle * (1 - boost * 0.75) + swirlAngle * (boost * 0.75);
        }
      }

      const spd = t.speed * (1 + boost * 2.2);
      t.x += Math.cos(angle) * spd;
      t.y += Math.sin(angle) * spd;
      t.life += 1;

      if (t.x < 0 || t.x > width || t.y < 0 || t.y > height || t.life > 160) {
        t.x = Math.random() * width;
        t.y = Math.random() * height;
        t.px = t.x;
        t.py = t.y;
        t.life = 0;
        continue;
      }

      const alpha = 0.18 + boost * 0.62;
      ctx.strokeStyle = (boost > 0.25 || t.hue === 'cyan')
        ? `rgba(6, 182, 212, ${alpha.toFixed(3)})`
        : `rgba(99, 102, 241, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.2 + boost * 1.4;
      ctx.beginPath();
      ctx.moveTo(t.px, t.py);
      ctx.lineTo(t.x, t.y);
      ctx.stroke();
    }
  }

  function drawStarfield() {
    const cx = width * 0.5 + (mouse.smoothX - width * 0.5) * 0.35;
    const cy = height * 0.5 + (mouse.smoothY - height * 0.5) * 0.35;
    const speed = 2.2 + Math.min(10, mouse.speed * 0.25);

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const prevZ = s.z;
      s.z -= speed;
      if (s.z <= 12) {
        s.x = (Math.random() - 0.5) * width * 1.6;
        s.y = (Math.random() - 0.5) * height * 1.6;
        s.z = 950;
        continue;
      }

      const sx = (s.x / s.z) * 420 + cx;
      const sy = (s.y / s.z) * 420 + cy;
      const px = (s.x / prevZ) * 420 + cx;
      const py = (s.y / prevZ) * 420 + cy;

      if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;

      const depth = 1 - s.z / 980;
      const alpha = Math.min(0.95, 0.15 + depth * 0.8);
      ctx.strokeStyle = s.hue === 'cyan'
        ? `rgba(6, 182, 212, ${alpha.toFixed(3)})`
        : `rgba(129, 140, 248, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 0.8 + depth * 1.9;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }
  }

  function drawHex() {
    for (let i = 0; i < hexCells.length; i++) {
      const h = hexCells[i];
      let target = 0.04;
      if (mouse.active) {
        const d = Math.hypot(mouse.x - h.cx, mouse.y - h.cy);
        if (d < 175) {
          target = (1 - d / 175) * 0.75;
        }
      }
      h.glow += (target - h.glow) * 0.16;

      if (h.glow < 0.03) continue;

      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const angle = (Math.PI / 3) * k - Math.PI / 6;
        const vx = h.cx + h.r * Math.cos(angle);
        const vy = h.cy + h.r * Math.sin(angle);
        if (k === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();

      ctx.strokeStyle = h.glow > 0.28
        ? `rgba(6, 182, 212, ${(h.glow * 0.85).toFixed(3)})`
        : `rgba(99, 102, 241, ${(h.glow * 0.7).toFixed(3)})`;
      ctx.lineWidth = 1 + h.glow * 0.8;
      ctx.stroke();

      if (h.glow > 0.18) {
        ctx.fillStyle = `rgba(6, 182, 212, ${(h.glow * 0.12).toFixed(3)})`;
        ctx.fill();
      }
    }
  }

  function drawOrbit() {
    const attractorX = mouse.active ? mouse.x : width * 0.5 + Math.cos(time * 0.012) * 120;
    const attractorY = mouse.active ? mouse.y : height * 0.5 + Math.sin(time * 0.015) * 80;

    for (let i = 0; i < orbiters.length; i++) {
      const o = orbiters[i];
      const dx = attractorX - o.x;
      const dy = attractorY - o.y;
      const d = Math.hypot(dx, dy);

      if (d > 24) {
        const pull = mouse.active ? 0.085 : 0.015;
        const nx = dx / d;
        const ny = dy / d;
        // Gravity + perpendicular orbital tangent
        o.vx += nx * pull - ny * pull * 0.85;
        o.vy += ny * pull + nx * pull * 0.85;
      }

      o.vx *= 0.985;
      o.vy *= 0.985;
      const maxSpd = mouse.active ? 5.2 : 2.2;
      const spd = Math.hypot(o.vx, o.vy);
      if (spd > maxSpd) {
        o.vx = (o.vx / spd) * maxSpd;
        o.vy = (o.vy / spd) * maxSpd;
      }

      o.x += o.vx;
      o.y += o.vy;
      if (o.x < -30) o.x = width + 30;
      if (o.x > width + 30) o.x = -30;
      if (o.y < -30) o.y = height + 30;
      if (o.y > height + 30) o.y = -30;

      o.trail.push({ x: o.x, y: o.y });
      if (o.trail.length > 10) o.trail.shift();

      if (o.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(o.trail[0].x, o.trail[0].y);
        for (let k = 1; k < o.trail.length; k++) {
          ctx.lineTo(o.trail[k].x, o.trail[k].y);
        }
        ctx.strokeStyle = o.hue === 'cyan'
          ? 'rgba(6, 182, 212, 0.25)'
          : 'rgba(99, 102, 241, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      ctx.fillStyle = o.hue === 'cyan' ? 'rgba(6, 182, 212, 0.78)' : 'rgba(129, 140, 248, 0.78)';
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSparks() {
    if (mouse.active && mouse.speed > 0.8) {
      trailPoints.push({ x: mouse.x, y: mouse.y, life: 1 });
      if (trailPoints.length > 36) trailPoints.shift();

      const spawnCount = Math.min(4, Math.ceil(mouse.speed / 8));
      for (let s = 0; s < spawnCount; s++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 0.6 + Math.random() * 2.2;
        sparkParticles.push({
          x: mouse.x,
          y: mouse.y,
          vx: Math.cos(angle) * spd + mouse.vx * 0.1,
          vy: Math.sin(angle) * spd + mouse.vy * 0.1,
          r: 1.2 + Math.random() * 2,
          life: 1,
          hue: Math.random() > 0.4 ? 'cyan' : 'indigo'
        });
      }
    }

    // Fade and draw ribbon trail
    for (let i = trailPoints.length - 1; i >= 0; i--) {
      trailPoints[i].life -= 0.032;
      if (trailPoints[i].life <= 0) trailPoints.splice(i, 1);
    }

    if (trailPoints.length > 1) {
      for (let i = 1; i < trailPoints.length; i++) {
        const a = trailPoints[i - 1];
        const b = trailPoints[i];
        const ratio = i / trailPoints.length;
        ctx.strokeStyle = `rgba(6, 182, 212, ${(b.life * ratio * 0.75).toFixed(3)})`;
        ctx.lineWidth = 1.5 + ratio * 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    // Update and draw sparks
    for (let i = sparkParticles.length - 1; i >= 0; i--) {
      const sp = sparkParticles[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vx *= 0.96;
      sp.vy *= 0.96;
      sp.life -= 0.025;
      if (sp.life <= 0) {
        sparkParticles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = sp.hue === 'cyan'
        ? `rgba(6, 182, 212, ${(sp.life * 0.85).toFixed(3)})`
        : `rgba(129, 140, 248, ${(sp.life * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r * sp.life, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const RENDERERS = {
    neural: drawNeural,
    spotlight: drawSpotlight,
    particles: drawParticles,
    grid: drawGrid,
    waves: drawWaves,
    flow: drawFlow,
    starfield: drawStarfield,
    hex: drawHex,
    orbit: drawOrbit,
    sparks: drawSparks
  };

  function tick() {
    time += 1;
    mouse.smoothX += ((mouse.active ? mouse.x : width * 0.5) - mouse.smoothX) * 0.09;
    mouse.smoothY += ((mouse.active ? mouse.y : height * 0.5) - mouse.smoothY) * 0.09;
    mouse.speed *= 0.9;
    mouse.vx *= 0.9;
    mouse.vy *= 0.9;

    ctx.clearRect(0, 0, width, height);

    const drawFn = RENDERERS[activePreset];
    if (drawFn) drawFn();

    rafId = window.requestAnimationFrame(tick);
  }

  // Event listeners
  window.addEventListener('mousemove', (e) => {
    const nx = e.clientX;
    const ny = e.clientY;
    if (mouse.active) {
      mouse.vx = nx - mouse.x;
      mouse.vy = ny - mouse.y;
      mouse.speed = Math.hypot(mouse.vx, mouse.vy);
    }
    mouse.x = nx;
    mouse.y = ny;
    mouse.active = true;
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches[0]) {
      mouse.x = e.touches[0].clientX;
      mouse.y = e.touches[0].clientY;
      mouse.active = true;
      mouse.speed = 10;
    }
  }, { passive: true });

  window.addEventListener('mouseleave', () => {
    mouse.active = false;
  });

  window.addEventListener('click', (e) => {
    if (activePreset === 'grid') {
      ripples.push({ x: e.clientX, y: e.clientY, r: 10, maxR: 280, alpha: 0.65 });
    }
  }, { passive: true });

  window.addEventListener('resize', resize);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && !rafId) {
      rafId = window.requestAnimationFrame(tick);
    }
  });

  // Preview Switcher UI (shown only when ?bg-preview=1)
  function mountPreviewUI() {
    if (!isPreview) return;

    const panel = document.createElement('div');
    panel.id = 'bg-animation-picker';
    Object.assign(panel.style, {
      position: 'fixed',
      left: '16px',
      bottom: '16px',
      zIndex: '2000',
      maxWidth: '520px',
      background: 'rgba(15, 23, 42, 0.92)',
      backdropFilter: 'blur(14px)',
      WebkitBackdropFilter: 'blur(14px)',
      border: '1px solid rgba(6, 182, 212, 0.35)',
      borderRadius: '14px',
      padding: '12px 14px',
      color: '#f3f4f6',
      fontFamily: "'Inter', 'Outfit', sans-serif",
      fontSize: '13px',
      boxShadow: '0 12px 32px rgba(0, 0, 0, 0.55)'
    });

    const title = document.createElement('div');
    title.innerHTML = '<strong style="color:#06b6d4;letter-spacing:0.4px;">Background Animation Preview (10 Options)</strong><div id="bg-picker-desc" style="color:#94a3b8;font-size:12px;margin-top:4px;line-height:1.4;"></div>';
    panel.appendChild(title);

    const btnRow = document.createElement('div');
    Object.assign(btnRow.style, {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '6px',
      marginTop: '10px'
    });

    const buttons = {};
    const keys = [...Object.keys(PRESETS), 'off'];

    function refreshButtons() {
      const descEl = panel.querySelector('#bg-picker-desc');
      if (descEl) {
        descEl.textContent = activePreset === 'off'
          ? 'Animation paused (static background).'
          : `${PRESETS[activePreset].name}: ${PRESETS[activePreset].desc}`;
      }
      keys.forEach((key) => {
        const b = buttons[key];
        const selected = key === activePreset;
        b.style.background = selected
          ? 'linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)'
          : 'rgba(255, 255, 255, 0.06)';
        b.style.borderColor = selected ? 'transparent' : 'rgba(255, 255, 255, 0.14)';
        b.style.color = selected ? '#ffffff' : '#cbd5e1';
      });
    }

    keys.forEach((key, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = key === 'off' ? 'Off' : `${idx + 1}. ${PRESETS[key].name}`;
      Object.assign(btn.style, {
        padding: '5px 9px',
        borderRadius: '8px',
        border: '1px solid rgba(255, 255, 255, 0.14)',
        fontSize: '11.5px',
        fontWeight: '600',
        cursor: 'pointer',
        transition: 'all 0.2s ease'
      });
      btn.addEventListener('click', () => {
        activePreset = key;
        canvas.dataset.bgPreset = key;
        try {
          localStorage.setItem(STORAGE_KEY, key);
        } catch (_) {}
        refreshButtons();
      });
      buttons[key] = btn;
      btnRow.appendChild(btn);
    });

    panel.appendChild(btnRow);

    const hint = document.createElement('div');
    hint.textContent = 'Move your mouse across the page to test each effect, then tell me which number/name you prefer.';
    Object.assign(hint.style, {
      marginTop: '8px',
      fontSize: '11px',
      color: '#64748b'
    });
    panel.appendChild(hint);

    document.body.appendChild(panel);
    refreshButtons();
  }

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  resize();
  mountPreviewUI();
  if (!reducedMotion || isPreview) {
    rafId = window.requestAnimationFrame(tick);
  }
})();
