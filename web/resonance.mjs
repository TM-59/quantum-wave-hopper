// The two-barrier experiment (M2): the C adapter src/resonance.c evolves the wave, finds the resonances and
// computes every transmission; this module only reads plain numbers and draws them.
import { obs, obsWith, onLang } from './i18n.mjs';
import { reach } from './reach.mjs';

/** @param {string} id */
const $ = (id) => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`#${id} is missing from index.html`);
  return element;
};
/**
 * The element of the given class (a missing or different element is a broken page, not a state to draw).
 * @template {Element} T
 * @param {new (...args: never[]) => T} type
 * @param {string} id
 * @returns {T}
 */
const $as = (type, id) => {
  const element = $(id);
  if (!(element instanceof type)) throw new Error(`#${id} is not a ${type.name}`);
  return element;
};
const FIELDS = /** @type {const} */ ([
  'time',
  'mode',
  'energy',
  'k0',
  'sigma',
  'height',
  'width',
  'gap',
  'norm',
  'pLeft',
  'pWell',
  'pRight',
  'tPlane',
  'tPacket',
  'e1',
  'g1',
  'e2',
  'g2',
  'done',
  'tMax',
  'viewMin',
  'viewMax',
  'bins',
  'zoomMin',
  'zoomMax',
  'zoomSites',
  'curveE0',
  'curveE1',
  'curvePoints',
]);
/** @typedef {Record<(typeof FIELDS)[number], number>} RsState */
const STEPS_PER_TICK = 120,
  TICK = 1 / 60,
  P_FLOOR = 1e-4;
const COLOURS = {
  before: '#e69f00',
  well: '#009e73',
  beyond: '#56b4e9',
  barrier: '#f0e4c8',
  energy: '#cc79a7',
  level: '#e6e6e6',
};

/**
 * @param {import('./physics.mjs').WaveEngine} engine
 * @param {(desktop: number) => number} textPx
 */
export function startResonance(engine, textPx) {
  /** @type {RsState} */
  let state;
  /** @type {number[]} */
  let density = [];
  /** @type {number[]} */
  let zoom = [];
  /** @type {number[]} */
  let curve = [];
  /** @type {number[]} */
  let curvePacket = [];
  /** @type {{ time: number, pWell: number, pRight: number }[]} */
  let samples = [];
  /** @type {{ energy: number, pRight: number }[]} runs that covered the view with their agreement (A4 #93) */
  const moments = [];
  /** @type {{ energy: number, pRight: number, theory: number }[]} */
  const runs = [];
  let paused = true,
    last = 0,
    accumulator = 0;
  /** @type {{ text: string, px: number }[]} */
  let texts = [];
  let recorded = false;
  // Object.fromEntries cannot type its keys; FIELDS lists every key of RsState in the order of the C fields.
  const read = () =>
    /** @type {RsState} */ (
      Object.fromEntries(FIELDS.map((name, i) => [name, engine._rs_value(i)]))
    );
  function pull() {
    state = read();
    density = Array.from({ length: state.bins }, (_, i) => engine._rs_density(i));
    zoom = Array.from({ length: state.zoomSites }, (_, i) => engine._rs_zoom(i));
    return state;
  }
  const energyOf = (/** @type {number} */ i) =>
    state.curveE0 + ((state.curveE1 - state.curveE0) * i) / (state.curvePoints - 1);
  /** @param {HTMLCanvasElement} canvas */
  function canvasSize(canvas) {
    const bounds = canvas.getBoundingClientRect(),
      dpr = Math.min(devicePixelRatio || 1, 2);
    // Floor, not round: a backing store larger than the box would shrink every drawn text below its CSS px.
    const w = Math.floor(bounds.width * dpr),
      h = Math.floor(bounds.height * dpr);
    if (w && h && (canvas.width !== w || canvas.height !== h)) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('the browser gave no 2D canvas context');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: bounds.width, h: bounds.height };
  }
  /** @param {string} name @param {number} px */
  const note = (name, px) => {
    texts = texts.filter((row) => row.text !== name).concat({ text: name, px });
  };

  /** @param {number} mode @param {number} [energy] */
  function start(mode, energy) {
    if (mode === 1) engine._rs_reset(1);
    else {
      engine._rs_reset(0);
      engine._rs_energy(energy ?? state.energy);
    }
    pull();
    samples = [{ time: 0, pWell: state.pWell, pRight: state.pRight }];
    paused = false;
    accumulator = 0;
    recorded = false;
    render();
  }
  /** @param {number} e */
  function setEnergy(e) {
    engine._rs_reset(0);
    engine._rs_energy(e);
    pull();
    samples = [{ time: 0, pWell: state.pWell, pRight: state.pRight }];
    paused = true;
    recorded = false;
    render();
  }
  const energyInput = $as(HTMLInputElement, 'rs-energy');
  energyInput.oninput = () => setEnergy(Number(energyInput.value));
  $('rs-send').onclick = () => start(0);
  $('rs-e1').onclick = () => start(0, state.e1);
  $('rs-e2').onclick = () => start(0, state.e2);
  $('rs-release').onclick = () => start(1);
  $('rs-pause').onclick = () => {
    if (state.done || (!state.time && paused)) return;
    paused = !paused;
    accumulator = 0;
    render();
  };

  function drawScene() {
    const { ctx, w, h } = canvasSize($as(HTMLCanvasElement, 'rs-scene'));
    if (!w) return;
    const axis = textPx(10);
    note('scene axis', axis);
    const left = 34,
      right = 14,
      top = axis + 18,
      base = h - 2 * axis - 14;
    const X = (/** @type {number} */ x) =>
      left + ((x - state.viewMin) / (state.viewMax - state.viewMin)) * (w - left - right);
    const peak = Math.max(0.004, ...density),
      Y = (/** @type {number} */ d) => base - (d / peak) * (base - top) * 0.92;
    ctx.clearRect(0, 0, w, h);
    ctx.font = `${axis}px system-ui`;
    ctx.strokeStyle = '#ffffff40';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, base);
    ctx.lineTo(w - right, base);
    ctx.stroke();
    ctx.fillStyle = '#c9cfe3';
    ctx.textAlign = 'center';
    for (let x = -200; x <= 200; x += 100) ctx.fillText(String(x), X(x), base + axis + 4);
    ctx.textAlign = 'right';
    ctx.fillText(obs('rs-ax-x'), w - right, base + 2 * axis + 8);
    ctx.textAlign = 'left';
    ctx.fillText(obsWith('rs-ax-top', { v: peak.toFixed(3) }), left, top - 8);
    // The two barriers (each 1 wide, drawn at least 3 px) and the three regions of the density.
    ctx.fillStyle = `${COLOURS.barrier}d0`;
    for (const x0 of [0, state.width + state.gap])
      ctx.fillRect(X(x0), top, Math.max(3, X(x0 + state.width) - X(x0)), base - top);
    /** @type {[number, number, string][]} */
    const regions = [
      [state.viewMin, 0, COLOURS.before],
      [state.width, state.width + state.gap, COLOURS.well],
      [2 * state.width + state.gap, state.viewMax, COLOURS.beyond],
    ];
    for (const [from, to, colour] of regions) {
      ctx.beginPath();
      let open = false;
      density.forEach((d, i) => {
        const x = state.viewMin + i + 0.5;
        if (x < from || x >= to) return;
        if (!open) {
          ctx.moveTo(X(x), base);
          open = true;
        }
        ctx.lineTo(X(x), Y(d));
      });
      if (!open) continue;
      ctx.lineTo(X(Math.min(to, state.viewMax)), base);
      ctx.closePath();
      ctx.fillStyle = `${colour}55`;
      ctx.fill();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  function drawZoom() {
    const { ctx, w, h } = canvasSize($as(HTMLCanvasElement, 'rs-zoom'));
    if (!w) return;
    const axis = textPx(10);
    note('zoom axis', axis);
    const left = 12,
      right = 40,
      top = axis + 18,
      base = h - 2 * axis - 14,
      vMax = 1.1;
    const X = (/** @type {number} */ x) =>
      left + ((x - state.zoomMin) / (state.zoomMax - state.zoomMin)) * (w - left - right);
    const Yv = (/** @type {number} */ v) => base - (v / vMax) * (base - top);
    const peak = Math.max(1e-4, ...zoom),
      Yd = (/** @type {number} */ d) => base - (d / peak) * (base - top) * 0.9;
    ctx.clearRect(0, 0, w, h);
    ctx.font = `${axis}px system-ui`;
    // The well between the walls, the walls, the levels and the packet's energy on the energy axis (right).
    ctx.fillStyle = `${COLOURS.well}22`;
    ctx.fillRect(X(state.width), top, X(state.width + state.gap) - X(state.width), base - top);
    ctx.fillStyle = `${COLOURS.barrier}b0`;
    for (const x0 of [0, state.width + state.gap])
      ctx.fillRect(X(x0), Yv(state.height), X(x0 + state.width) - X(x0), base - Yv(state.height));
    ctx.setLineDash([2, 4]);
    ctx.strokeStyle = COLOURS.level;
    ctx.lineWidth = 1.2;
    for (const e of [state.e1, state.e2]) {
      ctx.beginPath();
      ctx.moveTo(X(state.width), Yv(e));
      ctx.lineTo(X(state.width + state.gap), Yv(e));
      ctx.stroke();
    }
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = COLOURS.energy;
    ctx.lineWidth = 1.5;
    if (state.mode === 0) {
      ctx.beginPath();
      ctx.moveTo(left, Yv(state.energy));
      ctx.lineTo(w - right, Yv(state.energy));
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.beginPath();
    zoom.forEach((d, i) => {
      const x = state.zoomMin + ((i + 0.5) * (state.zoomMax - state.zoomMin)) / state.zoomSites;
      i ? ctx.lineTo(X(x), Yd(d)) : ctx.moveTo(X(x), Yd(d));
    });
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff40';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, base);
    ctx.lineTo(w - right, base);
    ctx.stroke();
    ctx.fillStyle = '#c9cfe3';
    ctx.textAlign = 'center';
    for (const x of [0, 3, 6]) ctx.fillText(String(x), X(x), base + axis + 4);
    ctx.textAlign = 'left';
    ctx.fillText(obsWith('rs-ax-zoom-top', { v: peak.toExponential(1) }), left, top - 8);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e6e6e6';
    ctx.fillText('E₁', w - 4, Yv(state.e1) + axis / 3);
    ctx.fillText('E₂', w - 4, Yv(state.e2) + axis / 3);
    ctx.fillStyle = '#f0e4c8';
    ctx.fillText('V', w - 4, Yv(state.height) + axis / 3);
    ctx.fillText(obs('rs-ax-zoom'), w - right, base + 2 * axis + 8);
  }
  function drawCurve() {
    const { ctx, w, h } = canvasSize($as(HTMLCanvasElement, 'rs-curve'));
    if (!w) return;
    const small = textPx(9);
    note('curve labels', small);
    const left = 40,
      right = 12,
      top = 2 * small + 16,
      bottom = small + 22;
    const X = (/** @type {number} */ e) =>
        left + ((e - state.curveE0) / (state.curveE1 - state.curveE0)) * (w - left - right),
      Y = (/** @type {number} */ t) => top + (1 - t) * (h - top - bottom);
    ctx.clearRect(0, 0, w, h);
    ctx.font = `${small}px system-ui`;
    ctx.lineWidth = 1;
    ctx.textAlign = 'right';
    for (const t of [0, 0.5, 1]) {
      ctx.strokeStyle = '#2f3866';
      ctx.beginPath();
      ctx.moveTo(left, Y(t));
      ctx.lineTo(w - right, Y(t));
      ctx.stroke();
      ctx.fillStyle = '#aab3c9';
      ctx.fillText(String(t * 100), left - 6, Y(t) + 4);
    }
    ctx.textAlign = 'center';
    for (const e of [0.1, 0.3, 0.5, 0.7]) ctx.fillText(e.toFixed(1), X(e), h - bottom + small + 6);
    ctx.textAlign = 'left';
    ctx.fillText(obs('rs-ax-t'), 4, small + 2);
    ctx.textAlign = 'right';
    ctx.fillText(obs('rs-ax-e'), w - right, h - 2);
    // Resonances: the band E_n ± Γ_n / 2, and a label with its width and lifetime (E1 on the first line, E2 on the second).
    /** @type {[number, number, string][]} */
    const lines = [
      [state.e1, state.g1, 'E₁'],
      [state.e2, state.g2, 'E₂'],
    ];
    lines.forEach(([e, g, name], i) => {
      ctx.fillStyle = '#ffffff14';
      ctx.fillRect(X(e - g / 2), top, Math.max(2, X(e + g / 2) - X(e - g / 2)), h - top - bottom);
      ctx.fillStyle = '#e6e6e6';
      ctx.textAlign = i ? 'right' : 'left';
      const label = `${name} ${e.toFixed(3)} · Γ ${g.toFixed(3)} · τ ${(1 / g).toFixed(0)}`;
      ctx.fillText(
        label,
        i ? w - right : Math.max(left + 20, X(e) - 10),
        i ? 2 * small + 8 : small + 2,
      );
    });
    ctx.strokeStyle = '#56b4e9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    curve.forEach((t, i) => {
      i ? ctx.lineTo(X(energyOf(i)), Y(t)) : ctx.moveTo(X(energyOf(i)), Y(t));
    });
    ctx.stroke();
    ctx.strokeStyle = '#f0e4c8';
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    curvePacket.forEach((t, i) => {
      i ? ctx.lineTo(X(energyOf(i)), Y(t)) : ctx.moveTo(X(energyOf(i)), Y(t));
    });
    ctx.stroke();
    ctx.setLineDash([]);
    if (state.mode === 0) {
      ctx.strokeStyle = COLOURS.energy;
      ctx.beginPath();
      ctx.moveTo(X(state.energy), top);
      ctx.lineTo(X(state.energy), h - bottom);
      ctx.stroke();
    }
    ctx.fillStyle = '#e69f00';
    for (const run of runs) {
      ctx.beginPath();
      ctx.arc(X(run.energy), Y(run.pRight), 5, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  function drawTime() {
    const { ctx, w, h } = canvasSize($as(HTMLCanvasElement, 'rs-time'));
    if (!w) return;
    const small = textPx(9);
    note('time labels', small);
    const left = 44,
      right = 12,
      top = small + 14,
      bottom = small + 22,
      tMax = Math.max(state.tMax, 1);
    const ly = (/** @type {number} */ p) => Math.log10(Math.max(p, P_FLOOR)),
      lo = Math.log10(P_FLOOR);
    const X = (/** @type {number} */ t) => left + (t / tMax) * (w - left - right),
      Y = (/** @type {number} */ p) => top + (ly(p) / lo) * (h - top - bottom);
    ctx.clearRect(0, 0, w, h);
    ctx.font = `${small}px system-ui`;
    ctx.lineWidth = 1;
    ctx.textAlign = 'right';
    for (const p of [1, 0.1, 0.01, 0.001, 0.0001]) {
      ctx.strokeStyle = '#2f3866';
      ctx.beginPath();
      ctx.moveTo(left, Y(p));
      ctx.lineTo(w - right, Y(p));
      ctx.stroke();
      ctx.fillStyle = '#aab3c9';
      ctx.fillText(
        p >= 0.01 ? String(p * 100) : (p * 100).toFixed(p >= 0.001 ? 1 : 2),
        left - 6,
        Y(p) + 4,
      );
    }
    ctx.textAlign = 'center';
    const stepT = tMax > 500 ? 200 : tMax > 250 ? 100 : 50;
    for (let t = 0; t <= tMax; t += stepT) ctx.fillText(String(t), X(t), h - bottom + small + 6);
    ctx.textAlign = 'left';
    ctx.fillText(obs('rs-ax-p'), 4, top - 6);
    ctx.textAlign = 'right';
    ctx.fillText(obs('rs-ax-time'), w - right, h - 2);
    /** @type {['pWell' | 'pRight', string][]} */
    const series = [
      ['pWell', COLOURS.well],
      ['pRight', COLOURS.beyond],
    ];
    for (const [key, colour] of series) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2;
      ctx.beginPath();
      samples.forEach((s, i) => {
        i ? ctx.lineTo(X(s.time), Y(s[key])) : ctx.moveTo(X(s.time), Y(s[key]));
      });
      ctx.stroke();
    }
    // Theory: the packet's transmission (packet mode) or exp(-Γ t) from t = 30 (release mode).
    ctx.strokeStyle = '#f0e4c8';
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    if (state.mode === 0) {
      ctx.moveTo(left, Y(state.tPacket));
      ctx.lineTo(w - right, Y(state.tPacket));
    } else {
      const anchor = samples.find((s) => s.time >= 30);
      if (anchor) {
        ctx.moveTo(X(30), Y(anchor.pWell));
        ctx.lineTo(X(tMax), Y(anchor.pWell * Math.exp(-state.g1 * (tMax - 30))));
      }
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function render() {
    energyInput.value = String(state.energy);
    $('rs-energy-value').textContent = state.energy.toFixed(3);
    $('rs-mode').textContent = obs(`rs-mode-${state.mode ? 1 : 0}`);
    $('rs-clock').textContent = `t = ${state.time.toFixed(1)}`;
    $('rs-tr').textContent = (state.pRight * 100).toFixed(1);
    $('rs-well').textContent = (state.pWell * 100).toFixed(1);
    $('rs-th').textContent = state.mode ? '—' : (state.tPacket * 100).toFixed(1);
    $('rs-plane').textContent = state.mode ? '—' : (state.tPlane * 100).toFixed(1);
    $('rs-e1-label').textContent = obsWith('rs-res', { n: '1', s: '₁', e: state.e1.toFixed(3) });
    $('rs-e2-label').textContent = obsWith('rs-res', { n: '2', s: '₂', e: state.e2.toFixed(3) });
    $('rs-note').textContent = state.mode
      ? obsWith('rs-note-1', { g: state.g1.toFixed(4), tau: (1 / state.g1).toFixed(1) })
      : obs('rs-note-0');
    $('rs-pause').textContent = obs(
      paused && state.time && !state.done ? 'rs-continue' : 'rs-hold',
    );
    $as(HTMLButtonElement, 'rs-pause').disabled = Boolean(state.done || (!state.time && paused));
    $('rs-views').dataset.running = String(!paused && !state.done && state.time > 0);
    drawScene();
    drawZoom();
    drawCurve();
    drawTime();
  }
  /** @param {number} timestamp */
  function frame(timestamp) {
    if (!last) last = timestamp;
    const dt = Math.min((timestamp - last) / 1000, 0.25);
    last = timestamp;
    if (!paused && !state.done) {
      accumulator += dt;
      let moved = false;
      while (accumulator >= TICK && !state.done) {
        engine._rs_step(STEPS_PER_TICK);
        accumulator -= TICK;
        moved = true;
        state = read();
        samples.push({ time: state.time, pWell: state.pWell, pRight: state.pRight });
      }
      if (moved) {
        pull();
        if (state.done) {
          paused = true;
          if (state.mode === 0 && !recorded) {
            runs.push({ energy: state.energy, pRight: state.pRight, theory: state.tPacket });
            recorded = true;
            // A4 (#93): a packet that passed as the packet theory says (within 1 %, as tests/test_resonance.c
            // checks) covers the view. A run that does not agree is not a failure: nothing is shown.
            if (Math.abs(state.pRight / state.tPacket - 1) < 0.01) {
              const values = {
                p: (state.pRight * 100).toFixed(1),
                t: (state.tPacket * 100).toFixed(1),
              };
              reach('ok', obsWith('rs-reach', values), obsWith('rs-reach-sub', values), 'rs-reach');
              moments.push({ energy: state.energy, pRight: state.pRight });
            }
          }
        }
        render();
      }
    }
    requestAnimationFrame(frame);
  }
  if (engine._rs_reset(0)) throw new Error('allocation');
  curve = Array.from({ length: engine._rs_value(28) }, (_, i) => engine._rs_curve(i));
  curvePacket = curve.map((_, i) => engine._rs_curve_packet(i));
  const first = pull();
  samples = [{ time: 0, pWell: first.pWell, pRight: first.pRight }];
  energyInput.disabled = false;
  for (const id of ['rs-send', 'rs-e1', 'rs-e2', 'rs-release'])
    $as(HTMLButtonElement, id).disabled = false;
  // (the pause button is enabled by render while a run is going)
  render();
  requestAnimationFrame(frame);
  const stop = () => {
    paused = true;
    accumulator = 0;
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  new ResizeObserver(() => render()).observe($('rs-scene'));
  // C4 (#79): the words follow the language switch; the C values and the drawn curves stay the same.
  onLang(() => render());
  return {
    texts: () => texts.map((row) => ({ ...row })),
    rerender: render,
    get snapshot() {
      return {
        ...state,
        paused,
        runs: runs.map((r) => ({ ...r })),
        samples: samples.length,
        moments: moments.map((m) => ({ ...m })),
      };
    },
  };
}
