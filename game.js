((() => {
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  const overlay = document.querySelector('#overlay');
  const playButton = document.querySelector('#play');
  const playText = document.querySelector('#playText');
  const statusNode = document.querySelector('#status');
  const statusDot = document.querySelector('#statusDot');
  const remainingNode = document.querySelector('#remaining');
  const timerNode = document.querySelector('#timer');
  const editionNode = document.querySelector('#edition');
  const circuitTag = document.querySelector('#circuitTag');
  const historyList = document.querySelector('#historyList');
  const overlayIcon = document.querySelector('#overlayIcon');
  const overlayKicker = document.querySelector('#overlayKicker');
  const overlayTitle = document.querySelector('#overlayTitle');
  const overlayCopy = document.querySelector('#overlayCopy');
  const podiumList = document.querySelector('#podiumList');
  const soundToggle = document.querySelector('#soundToggle');
  const soundIcon = document.querySelector('#soundIcon');
  const soundLabel = document.querySelector('#soundLabel');
  const rerollTrack = document.querySelector('#rerollTrack');
  const themePills = document.querySelectorAll ? Array.from(document.querySelectorAll('.pill')) : [];

  const W = canvas.width;
  const H = canvas.height;
  const TRACK_LEFT = 24;
  const TRACK_RIGHT = 376;
  const TRACK_W = TRACK_RIGHT - TRACK_LEFT;
  const START_Y = 128;
  const FINISH_Y = 2380;
  const WORLD_H = FINISH_Y + 140;
const GRAVITY = 120; // Gravité pour des courses plus dynamiques
const MAX_SPEED = 400; // Limitation de vitesse pour une durée ~25s

  const PALETTES = [
    { core: '#ff4757', edge: '#ff7b8a', glow: 'rgba(255,71,87,0.45)' },
    { core: '#ffa502', edge: '#ffd066', glow: 'rgba(255,165,2,0.45)' },
    { core: '#2ed573', edge: '#7bed9f', glow: 'rgba(46,213,115,0.45)' },
    { core: '#1e90ff', edge: '#70a1ff', glow: 'rgba(30,144,255,0.45)' },
    { core: '#a55eea', edge: '#d1a3ff', glow: 'rgba(165,94,234,0.45)' },
    { core: '#ff6b81', edge: '#ff9eb0', glow: 'rgba(255,107,129,0.45)' },
    { core: '#00d2d3', edge: '#72f2f3', glow: 'rgba(0,210,211,0.45)' },
    { core: '#e056fd', edge: '#f398ff', glow: 'rgba(224,86,253,0.45)' },
    { core: '#feca57', edge: '#ffe29a', glow: 'rgba(254,202,87,0.45)' },
    { core: '#54a0ff', edge: '#96c5ff', glow: 'rgba(84,160,255,0.45)' },
    { core: '#10ac84', edge: '#55efc4', glow: 'rgba(16,172,132,0.45)' },
    { core: '#ff793f', edge: '#ffb188', glow: 'rgba(255,121,63,0.45)' }
  ];

  const NAMES = [
    'RUBIS', 'SOLEIL', 'EMERAUDE', 'AZUR', 'IRIS', 'PIVOINE',
    'LAGON', 'FUCHSIA', 'CITRON', 'COBALT', 'MENTHE', 'CORAIL'
  ];

  const THEMES = {
    obsidian: {
      name: 'STUDIO OBSIDIENNE',
      bgTop: '#131722',
      bgBottom: '#0a0d13',
      trackBg: '#1b212d',
      rail: '#3d4656',
      accent: '#ffcc70',
      accentSoft: 'rgba(255,204,112,0.22)',
      pin: '#8a94a6',
      pinRim: '#424b5c',
      wall: '#505a6e',
      ambient: 'rgba(255,204,112,0.24)'
    },
    neon: {
      name: 'CYBER NÉON',
      bgTop: '#0b0b22',
      bgBottom: '#050510',
      trackBg: '#10122a',
      rail: '#00f2fe',
      accent: '#ff2a85',
      accentSoft: 'rgba(0,242,254,0.25)',
      pin: '#00f2fe',
      pinRim: '#163859',
      wall: '#7b2cbf',
      ambient: 'rgba(0,242,254,0.32)'
    },
    zen: {
      name: 'JARDIN ZEN',
      bgTop: '#101d18',
      bgBottom: '#09110e',
      trackBg: '#15251f',
      rail: '#4ca683',
      accent: '#6ee7b7',
      accentSoft: 'rgba(110,231,183,0.2)',
      pin: '#a7f3d0',
      pinRim: '#285242',
      wall: '#3b7a62',
      ambient: 'rgba(249,168,212,0.28)'
    },
    magma: {
      name: 'FORGE MAGMA',
      bgTop: '#1e0e0a',
      bgBottom: '#0e0604',
      trackBg: '#27130e',
      rail: '#ff6b35',
      accent: '#ffd166',
      accentSoft: 'rgba(255,107,53,0.26)',
      pin: '#ff9f43',
      pinRim: '#5c2312',
      wall: '#9e3819',
      ambient: 'rgba(255,123,59,0.34)'
    }
  };
  const THEME_KEYS = Object.keys(THEMES);

  // Web Audio synthesizer (safe in headless environments)
  const audio = {
    enabled: true,
    ctx: null,
    lastClack: 0,
    notes: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
    ensure() {
      if (!this.enabled) return null;
      if (!this.ctx && typeof window !== 'undefined') {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },
    playTone(freq, dur, type = 'sine', vol = 0.05) {
      const c = this.ensure();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur);
    },
    clack() {
      const now = performance.now();
      if (now - this.lastClack < 45) return;
      this.lastClack = now;
      const f = this.notes[(Math.random() * this.notes.length) | 0] * 1.5;
      this.playTone(f, 0.045, 'triangle', 0.03);
    },
    bumper() {
      const f = this.notes[(Math.random() * this.notes.length) | 0];
      this.playTone(f, 0.12, 'sine', 0.06);
    },
    boost() {
      this.playTone(587.33, 0.14, 'sawtooth', 0.03);
    },
    win() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 0.35, 'triangle', 0.06), idx * 75);
      });
    }
  };

  let selectedThemeMode = 'auto';
  let activeThemeKey = 'obsidian';
  let circuitName = 'STUDIO OBSIDIENNE';

  let pins = [];
  let bumpers = [];
  let walls = [];
  let spinners = [];
  let gates = [];
  let boosts = [];
  let marbles = [];
  let particles = [];
  let history = [];

  let state = 'ready';
  let lastTime = 0;
  let elapsed = 0;
  let round = 1;
  let winner = null;
  let cameraY = 0;
  let shake = 0;

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function applyTheme(mode) {
    selectedThemeMode = mode;
    if (mode === 'auto') {
      activeThemeKey = THEME_KEYS[(round - 1) % THEME_KEYS.length];
    } else if (THEMES[mode]) {
      activeThemeKey = mode;
    }
    if (typeof document !== 'undefined' && document.body && document.body.dataset) {
      document.body.dataset.theme = activeThemeKey;
    }
    themePills.forEach((pill) => {
      if (pill.dataset && pill.dataset.theme === mode) {
        pill.classList.add('active');
      } else {
        pill.classList.remove('active');
      }
    });
    if (circuitTag) {
      circuitTag.textContent = 'CIRCUIT : ' + THEMES[activeThemeKey].name;
    }
  }

  function createMarbles() {
    const margin = 36;
    const usableW = TRACK_W - margin * 2;
    const step = usableW / (PALETTES.length - 1);
    return PALETTES.map((palette, i) => ({
      id: i,
      name: NAMES[i],
      palette,
      x: TRACK_LEFT + margin + i * step,
      y: START_Y,
      r: 9.2,
      vx: rand(-16, 16),
      vy: rand(10, 26),
      trail: [],
      out: false,
      place: 0,
      stallTime: 0,
      boostFlash: 0
    }));
  }

  // Procedural multi-zone circuit builder
  function buildCourse() {
    pins = [];
    bumpers = [];
    walls = [];
    spinners = [];
    gates = [];
    boosts = [];

    const zones = [
      'pinball',
      'spinners',
      'funnel',
      'bumpers',
      'slalom',
      'gates'
    ];
    // Shuffle zones and pick 5 distinct zones for a ~2250px course
    for (let i = zones.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [zones[i], zones[j]] = [zones[j], zones[i]];
    }
    const chosen = zones.slice(0, 5);
    const zoneHeight = 400;
    const startZoneY = 230;

    chosen.forEach((type, idx) => {
      const y0 = startZoneY + idx * zoneHeight;
      const cx = (TRACK_LEFT + TRACK_RIGHT) / 2;

      if (type === 'pinball') {
        for (let row = 0; row < 7; row++) {
          const y = y0 + row * 50;
          const cols = row % 2 === 0 ? 5 : 4;
          const spacing = (TRACK_W - 70) / (cols - 1);
          const offset = row % 2 === 0 ? 35 : 35 + spacing * 0.5;
          for (let c = 0; c < cols; c++) {
            const x = TRACK_LEFT + offset + c * spacing;
            if (x > TRACK_LEFT + 22 && x < TRACK_RIGHT - 22) {
              pins.push({ x, y: y + rand(-3, 3), r: 4, flash: 0 });
            }
          }
        }
        boosts.push({ x: cx + rand(-80, 80), y: y0 + 320, w: 54, h: 28 });
      } else if (type === 'spinners') {
        spinners.push({ x: cx - 72, y: y0 + 95, len: 56, angle: rand(0, 6), speed: 2.3, blades: 4 });
        spinners.push({ x: cx + 72, y: y0 + 95, len: 56, angle: rand(0, 6), speed: -2.3, blades: 4 });
        spinners.push({ x: cx, y: y0 + 235, len: 74, angle: rand(0, 6), speed: 2.7, blades: 2 });
        pins.push({ x: cx - 105, y: y0 + 235, r: 4.5, flash: 0 });
        pins.push({ x: cx + 105, y: y0 + 235, r: 4.5, flash: 0 });
        boosts.push({ x: cx, y: y0 + 335, w: 66, h: 28 });
      } else if (type === 'funnel') {
        // Angled funnel walls that squeeze the pack, then a bumper below
        walls.push({ x1: TRACK_LEFT + 6, y1: y0 + 20, x2: cx - 44, y2: y0 + 135 });
        walls.push({ x1: TRACK_RIGHT - 6, y1: y0 + 20, x2: cx + 44, y2: y0 + 135 });
        bumpers.push({ x: cx, y: y0 + 205, r: 19, flash: 0 });
        walls.push({ x1: cx - 115, y1: y0 + 265, x2: cx - 28, y2: y0 + 345 });
        walls.push({ x1: cx + 115, y1: y0 + 265, x2: cx + 28, y2: y0 + 345 });
      } else if (type === 'bumpers') {
        const coords = [
          [cx - 75, y0 + 60, 17],
          [cx + 75, y0 + 60, 17],
          [cx, y0 + 150, 22],
          [cx - 85, y0 + 245, 18],
          [cx + 85, y0 + 245, 18],
          [cx, y0 + 325, 16]
        ];
        coords.forEach(([x, y, r]) => bumpers.push({ x, y, r, flash: 0 }));
        boosts.push({ x: cx - 95, y: y0 + 145, w: 44, h: 26 });
        boosts.push({ x: cx + 95, y: y0 + 145, w: 44, h: 26 });
      } else if (type === 'slalom') {
        walls.push({ x1: TRACK_LEFT + 8, y1: y0 + 30, x2: cx + 20, y2: y0 + 105 });
        walls.push({ x1: TRACK_RIGHT - 8, y1: y0 + 145, x2: cx - 20, y2: y0 + 220 });
        walls.push({ x1: TRACK_LEFT + 8, y1: y0 + 260, x2: cx + 25, y2: y0 + 335 });
        boosts.push({ x: cx + 80, y: y0 + 75, w: 44, h: 26 });
        boosts.push({ x: cx - 80, y: y0 + 195, w: 44, h: 26 });
      } else if (type === 'gates') {
        for (let g = 0; g < 3; g++) {
          gates.push({
            baseX: cx,
            x: cx,
            y: y0 + 65 + g * 105,
            w: 76,
            phase: rand(0, Math.PI * 2),
            speed: 2.1 + g * 0.35,
            amp: 82
          });
        }
        pins.push({ x: cx - 90, y: y0 + 120, r: 4, flash: 0 });
        pins.push({ x: cx + 90, y: y0 + 120, r: 4, flash: 0 });
        pins.push({ x: cx - 90, y: y0 + 225, r: 4, flash: 0 });
        pins.push({ x: cx + 90, y: y0 + 225, r: 4, flash: 0 });
      }
    });

    // Final sprint pins just before finish
    const cx = (TRACK_LEFT + TRACK_RIGHT) / 2;
    bumpers.push({ x: cx - 65, y: FINISH_Y - 110, r: 14, flash: 0 });
    bumpers.push({ x: cx + 65, y: FINISH_Y - 110, r: 14, flash: 0 });
    boosts.push({ x: cx, y: FINISH_Y - 60, w: 72, h: 26 });
  }

  function rounded(x, y, w, h, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  function burst(x, y, color, count, speedScale = 1) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x,
        y,
        vx: rand(-110, 110) * speedScale,
        vy: rand(-150, 50) * speedScale,
        life: 1,
        r: rand(1.4, 3.4),
        color
      });
    }
  }

  function collideCircle(m, cx, cy, cr, restitution = 0.78) {
    const dx = m.x - cx;
    const dy = m.y - cy;
    const dist = Math.hypot(dx, dy);
    const min = m.r + cr;
    if (dist > 0 && dist < min) {
      const nx = dx / dist;
      const ny = dy / dist;
      const push = min - dist;
      m.x += nx * push;
      m.y += ny * push;
      const dot = m.vx * nx + m.vy * ny;
      if (dot < 0) {
        m.vx -= (1 + restitution) * dot * nx;
        m.vy -= (1 + restitution) * dot * ny;
      }
      return true;
    }
    return false;
  }

  function collideSegment(m, x1, y1, x2, y2, thickness = 3, restitution = 0.72) {
    const abx = x2 - x1;
    const aby = y2 - y1;
    const abLenSq = abx * abx + aby * aby;
    if (abLenSq === 0) return false;
    const t = clamp(((m.x - x1) * abx + (m.y - y1) * aby) / abLenSq, 0, 1);
    const closestX = x1 + t * abx;
    const closestY = y1 + t * aby;
    return collideCircle(m, closestX, closestY, thickness, restitution);
  }

  function update(dt) {
    elapsed += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 18);

    // Update dynamic obstacles
    spinners.forEach((s) => {
      s.angle += s.speed * dt;
    });
    gates.forEach((g) => {
      g.x = g.baseX + Math.sin(elapsed * g.speed + g.phase) * g.amp;
    });

    // Decay flashes
    pins.forEach((p) => { if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 4); });
    bumpers.forEach((b) => { if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 4); });

    const subSteps = 2;
    const subDt = dt / subSteps;
    let firstFinisher = null;

    // Rubber-banding : calculer le leader pour le boost de rattrapage
    const activeMarbles = marbles.filter((m) => !m.out);
    const leaderY = activeMarbles.length ? Math.max(...activeMarbles.map(m => m.y)) : START_Y;
    const avgY = activeMarbles.length ? activeMarbles.reduce((sum, m) => sum + m.y, 0) / activeMarbles.length : START_Y;

    for (let step = 0; step < subSteps; step++) {
      marbles.forEach((m) => {
        if (m.out) return;

        // Gravity
        m.vy += GRAVITY * subDt;

        // Rubber-banding : boost proportionnel à la distance par rapport au leader
        const distanceToLeader = Math.max(0, leaderY - m.y);
        const boostFactor = Math.min(1, distanceToLeader / 600); // Max boost à 600px derrière
        const boost = 420 * boostFactor * subDt;
        m.vy += boost;
        if (boost > 0 && m.boostFlash <= 0) {
          m.boostFlash = 0.3;
          audio.boost();
        }
        
        // Anti-runaway : léger frein pour le leader s'il a trop d'avance
        if (m.y === leaderY && distanceToLeader > 400) {
          m.vy *= 0.985;
        }
        m.vx *= Math.pow(0.992, subDt * 60);
        m.x += m.vx * subDt;
        m.y += m.vy * subDt;

        // Side walls
        if (m.x < TRACK_LEFT + m.r) {
          m.x = TRACK_LEFT + m.r;
          m.vx = Math.abs(m.vx) * 0.78 + rand(4, 15);
        } else if (m.x > TRACK_RIGHT - m.r) {
          m.x = TRACK_RIGHT - m.r;
          m.vx = -Math.abs(m.vx) * 0.78 - rand(4, 15);
        }

        // Pins
        pins.forEach((p) => {
          if (collideCircle(m, p.x, p.y, p.r, 0.76)) {
            p.flash = 1;
            m.vx += rand(-14, 14);
            audio.clack();
          }
        });

        // Bumpers
        bumpers.forEach((b) => {
          if (collideCircle(m, b.x, b.y, b.r, 1.18)) {
            b.flash = 1;
            shake = Math.min(4, shake + 1.2);
            burst(b.x, b.y, m.palette.edge, 5, 0.65);
            audio.bumper();
          }
        });

        // Angled walls
        walls.forEach((w) => {
          collideSegment(m, w.x1, w.y1, w.x2, w.y2, 3.5, 0.7);
        });

        // Spinners
        spinners.forEach((s) => {
          for (let b = 0; b < s.blades; b++) {
            const a = s.angle + (b * Math.PI * 2) / s.blades;
            const x2 = s.x + Math.cos(a) * s.len;
            const y2 = s.y + Math.sin(a) * s.len;
            if (collideSegment(m, s.x, s.y, x2, y2, 3.5, 0.88)) {
              m.vx += Math.cos(a + Math.PI / 2) * s.speed * 18;
              audio.clack();
            }
          }
        });

        // Moving gates
        gates.forEach((g) => {
          collideSegment(m, g.x - g.w / 2, g.y, g.x + g.w / 2, g.y, 4, 0.82);
        });

        // Boost pads
        boosts.forEach((pad) => {
          if (
            m.x > pad.x - pad.w / 2 &&
            m.x < pad.x + pad.w / 2 &&
            m.y > pad.y - pad.h / 2 &&
            m.y < pad.y + pad.h / 2
          ) {
            m.vy += 520 * subDt;
            if (m.boostFlash <= 0) {
              m.boostFlash = 0.25;
              audio.boost();
            }
          }
        });

        // Clamp max speed
        const spd = Math.hypot(m.vx, m.vy);
        if (spd > MAX_SPEED) {
          m.vx = (m.vx / spd) * MAX_SPEED;
          m.vy = (m.vy / spd) * MAX_SPEED;
        }
      });

      // Marble-to-marble collisions
      for (let i = 0; i < marbles.length; i++) {
        const a = marbles[i];
        if (a.out) continue;
        for (let j = i + 1; j < marbles.length; j++) {
          const b = marbles[j];
          if (b.out) continue;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          const min = a.r + b.r;
          if (dist > 0 && dist < min) {
            const nx = dx / dist;
            const ny = dy / dist;
            const push = (min - dist) * 0.51;
            a.x += nx * push;
            a.y += ny * push;
            b.x -= nx * push;
            b.y -= ny * push;
            const impact = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            if (impact < 0) {
              const impulse = impact * 0.78;
              a.vx -= impulse * nx;
              a.vy -= impulse * ny;
              b.vx += impulse * nx;
              b.vy += impulse * ny;
              if (Math.abs(impact) > 55) audio.clack();
            }
          }
        }
      }
    }

    // Per-frame trail, anti-stall, finish check
    marbles.forEach((m) => {
      if (m.out) return;
      if (m.boostFlash > 0) m.boostFlash = Math.max(0, m.boostFlash - dt);

      if (Math.hypot(m.vx, m.vy) < 28 && m.vy < 18) {
        m.stallTime += dt;
        if (m.stallTime > 0.25) {
          m.vy += 90;
          m.vx += rand(-45, 45);
          m.stallTime = 0;
        }
      } else {
        m.stallTime = 0;
      }

      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 8) m.trail.shift();

      if (m.y >= FINISH_Y) {
        m.out = true;
        m.place = marbles.filter((x) => x.out).length;
        if (!firstFinisher) firstFinisher = m;
      }
    });

    const activeCount = marbles.filter((m) => !m.out).length;
    if (remainingNode) remainingNode.textContent = String(activeCount).padStart(2, '0');
    if (timerNode) timerNode.textContent = elapsed.toFixed(1).padStart(4, '0') + 's';

    // Smooth camera tracking on leader
    const active = marbles.filter((m) => !m.out);
    if (active.length) {
      const leader = active.reduce((a, b) => (a.y > b.y ? a : b));
      const targetCam = clamp(leader.y - H * 0.42, 0, WORLD_H - H);
      cameraY += (targetCam - cameraY) * Math.min(1, dt * 6.5);
    }

    // Particles
    particles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= dt * 1.4;
    });
    particles = particles.filter((p) => p.life > 0);

    if (firstFinisher && !winner) {
      finish(firstFinisher);
    }
  }

  function drawBackground(theme) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, theme.bgTop);
    bg.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Ambient floating flecks (parallax)
    for (let i = 0; i < 28; i++) {
      const x = ((i * 97 + 23) % W);
      const y = ((i * 83 + 31 - cameraY * 0.25) % H + H) % H;
      ctx.fillStyle = i % 3 === 0 ? theme.ambient : 'rgba(255,255,255,0.08)';
      ctx.fillRect(x, y, 1.5, 1.5);
    }

    ctx.save();
    const sx = shake > 0 ? rand(-shake, shake) : 0;
    const sy = shake > 0 ? rand(-shake, shake) : 0;
    ctx.translate(sx, -cameraY + sy);

    // Track surface
    rounded(TRACK_LEFT - 6, 48, TRACK_W + 12, WORLD_H - 72, 16, theme.trackBg);

    // Side rails
    rounded(TRACK_LEFT - 6, 52, 6, WORLD_H - 80, 3, theme.rail);
    rounded(TRACK_RIGHT, 52, 6, WORLD_H - 80, 3, theme.rail);

    // Subtle lane guides
    ctx.save();
    ctx.setLineDash([3, 9]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    for (let x = TRACK_LEFT + 36; x < TRACK_RIGHT - 20; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, START_Y - 20);
      ctx.lineTo(x, FINISH_Y);
      ctx.stroke();
    }
    ctx.restore();

    // Start gate
    ctx.fillStyle = theme.accent;
    ctx.fillRect(TRACK_LEFT, START_Y - 12, TRACK_W, 3);
    ctx.fillStyle = theme.accent;
    ctx.font = '500 9px "DM Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('DÉPART ÉQUITABLE', TRACK_LEFT + 6, START_Y - 20);

    // Boost pads
    boosts.forEach((pad) => {
      ctx.save();
      ctx.translate(pad.x, pad.y);
      rounded(-pad.w / 2, -pad.h / 2, pad.w, pad.h, 6, theme.accentSoft);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let c = -6; c <= 6; c += 8) {
        ctx.moveTo(-10, c - 3);
        ctx.lineTo(0, c + 4);
        ctx.lineTo(10, c - 3);
      }
      ctx.stroke();
      ctx.restore();
    });

    // Angled walls
    ctx.strokeStyle = theme.wall;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    walls.forEach((w) => {
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();
    });

    // Pins
    pins.forEach((p) => {
      ctx.fillStyle = p.flash > 0 ? theme.accent : theme.pinRim;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.flash > 0 ? '#ffffff' : theme.pin;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Bumpers
    bumpers.forEach((b) => {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.fillStyle = b.flash > 0 ? theme.accent : theme.pinRim;
      ctx.beginPath();
      ctx.arc(0, 0, b.r + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b.flash > 0 ? '#ffffff' : theme.accent;
      ctx.beginPath();
      ctx.arc(0, 0, b.r - 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Spinners
    spinners.forEach((s) => {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      for (let b = 0; b < s.blades; b++) {
        const a = s.angle + (b * Math.PI * 2) / s.blades;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * s.len, Math.sin(a) * s.len);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Moving gates
    gates.forEach((g) => {
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(g.x - g.w / 2, g.y);
      ctx.lineTo(g.x + g.w / 2, g.y);
      ctx.stroke();
    });

    // Finish line checkerboard
    const sq = 12;
    for (let x = TRACK_LEFT; x < TRACK_RIGHT; x += sq) {
      const even = ((x - TRACK_LEFT) / sq | 0) % 2 === 0;
      ctx.fillStyle = even ? '#f8f6f0' : '#1b1f2a';
      ctx.fillRect(x, FINISH_Y, Math.min(sq, TRACK_RIGHT - x), 6);
      ctx.fillStyle = even ? '#1b1f2a' : '#f8f6f0';
      ctx.fillRect(x, FINISH_Y + 6, Math.min(sq, TRACK_RIGHT - x), 6);
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = theme.accent;
    ctx.font = '500 9px "DM Mono", monospace';
    ctx.fillText('ARRIVÉE', TRACK_RIGHT - 4, FINISH_Y + 26);

    // Marbles
    const sorted = [...marbles].sort((a, b) => b.y - a.y);
    const top3Ids = new Set(sorted.slice(0, 3).map((m) => m.id));

    marbles.forEach((m) => {
      if (m.out && m !== winner) return;
      // Trail
      m.trail.forEach((pt, idx) => {
        ctx.globalAlpha = (idx / m.trail.length) * 0.25;
        ctx.fillStyle = m.palette.core;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, m.r * (idx / m.trail.length) * 0.78, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.shadowColor = m.palette.core;
      ctx.shadowBlur = m.boostFlash > 0 ? 18 : 11;
      const grad = ctx.createRadialGradient(
        m.x - m.r * 0.35,
        m.y - m.r * 0.35,
        1,
        m.x,
        m.y,
        m.r * 1.15
      );
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.28, m.palette.edge);
      grad.addColorStop(1, m.palette.core);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();

      // Label for top 3 during race
      if (state === 'running' && top3Ids.has(m.id)) {
        ctx.font = '500 7.5px "DM Mono", monospace';
        const tw = ctx.measureText(m.name).width + 8;
        rounded(m.x - tw / 2, m.y + m.r + 3, tw, 12, 4, 'rgba(11,14,20,0.85)');
        ctx.fillStyle = '#f5f4f0';
        ctx.textAlign = 'center';
        ctx.fillText(m.name, m.x, m.y + m.r + 11.5);
      }
    });

    // Particles
    particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    ctx.restore();

    // Screen-space HUD: Live Leader + Mini-map
    if (state === 'running') {
      const leader = sorted[0];
      if (leader) {
        rounded(W / 2 - 84, 12, 168, 22, 999, 'rgba(10,13,20,0.78)');
        ctx.fillStyle = leader.palette.core;
        ctx.beginPath();
        ctx.arc(W / 2 - 68, 23, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f5f4f0';
        ctx.font = '500 9.5px "DM Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('EN TÊTE : ' + leader.name, W / 2 + 6, 26);
      }

      // Vertical mini-map on right rail
      const mapX = W - 12;
      const mapTop = 64;
      const mapH = H - 128;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(mapX - 1, mapTop, 2, mapH);
      marbles.forEach((m) => {
        const prog = clamp((m.y - START_Y) / (FINISH_Y - START_Y), 0, 1);
        ctx.fillStyle = m.palette.core;
        ctx.beginPath();
        ctx.arc(mapX, mapTop + prog * mapH, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  function draw() {
    drawBackground(THEMES[activeThemeKey]);
  }

  function renderHistory() {
    if (!historyList) return;
    if (!history.length) {
      historyList.innerHTML = '<span class="history-empty">Aucune manche terminée</span>';
      return;
    }
    historyList.innerHTML = history
      .slice(-6)
      .reverse()
      .map(
        (item) =>
          `<span class="history-chip"><i style="background:${item.color}"></i>#${item.round} ${item.name} (${item.time}s)</span>`
      )
      .join('');
  }

  function finish(m) {
    state = 'over';
    winner = m;
    audio.win();
    burst(m.x, m.y, m.palette.core, 36, 1.3);
    burst(m.x, m.y, '#ffffff', 16, 1.1);

    if (statusNode) statusNode.textContent = 'CHAMPION DÉSIGNÉ';
    if (remainingNode) remainingNode.textContent = '00';

    const ranked = [...marbles].sort((a, b) => {
      if (a.out && b.out) return a.place - b.place;
      if (a.out) return -1;
      if (b.out) return 1;
      // Classement basé uniquement sur la position finale
      return b.y - a.y;
    });

    history.push({
      round,
      name: m.name,
      color: m.palette.core,
      time: elapsed.toFixed(1)
    });
    renderHistory();

    if (overlayIcon) overlayIcon.textContent = '★';
    if (overlayKicker) overlayKicker.textContent = 'LE CHAMPION DE CETTE MANCHE';
    if (overlayTitle) overlayTitle.textContent = m.name + ' REMPORTE LA COURSE !';
    if (overlayCopy) overlayCopy.textContent = `Temps officiel : ${elapsed.toFixed(2)}s · Manche #${String(round).padStart(2, '0')}`;
    if (podiumList) {
      podiumList.hidden = false;
      podiumList.innerHTML = ranked
        .slice(0, 3)
        .map(
          (r, i) =>
            `<div class="podium-row"><span class="podium-left"><span class="podium-dot" style="background:${r.palette.core}"></span><span>${i + 1}. ${r.name}</span></span><span class="podium-rank">${i === 0 ? 'OR' : i === 1 ? 'ARGENT' : 'BRONZE'}</span></div>`
        )
        .join('');
    }
    if (playText) playText.textContent = 'Nouvelle course';
    if (overlay) overlay.classList.remove('hidden');

    round += 1;
    draw();
  }

  function reset() {
    applyTheme(selectedThemeMode);
    marbles = createMarbles();
    particles = [];
    winner = null;
    elapsed = 0;
    cameraY = 0;
    shake = 0;
    buildCourse();
    if (remainingNode) remainingNode.textContent = String(PALETTES.length).padStart(2, '0');
    if (timerNode) timerNode.textContent = '00.0s';
    if (editionNode) editionNode.textContent = String(round).padStart(2, '0');
    if (statusNode) statusNode.textContent = 'PRÊTS AU DÉPART';
  }

  function start() {
    if (state === 'running') return;
    reset();
    state = 'running';
    if (statusNode) statusNode.textContent = 'COURSE EN COURS';
    if (podiumList) podiumList.hidden = true;
    if (overlay) overlay.classList.add('hidden');
    audio.ensure();
    lastTime = performance.now();
    requestAnimationFrame(frame);
  }

  function frame(now) {
    if (state !== 'running') return;
    const dt = Math.min((now - lastTime) / 1000, 0.033);
    lastTime = now;
    update(dt);
    draw();
    if (state === 'running') requestAnimationFrame(frame);
  }

  if (playButton) playButton.addEventListener('click', start);
  if (canvas) {
    canvas.addEventListener('pointerdown', () => {
      if (state !== 'running') start();
    });
  }
  if (rerollTrack) {
    rerollTrack.addEventListener('click', () => {
      if (state === 'running') return;
      reset();
      draw();
    });
  }
  if (soundToggle) {
    soundToggle.addEventListener('click', () => {
      audio.enabled = !audio.enabled;
      soundToggle.setAttribute('aria-pressed', String(audio.enabled));
      if (soundIcon) soundIcon.textContent = audio.enabled ? '🔊' : '🔇';
      if (soundLabel) soundLabel.textContent = audio.enabled ? 'Son' : 'Muet';
    });
  }
  themePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      applyTheme(pill.dataset.theme);
      draw();
    });
  });

  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (state !== 'running') start();
      }
    });
  }

  reset();
  draw();
})();