/* Local verification: native/WASM comparison, real controls and actual screenshots. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');
const root = path.resolve('dist');
/** @type {Record<string, string>} */
const mime = {
  '.html': 'text/html',
  '.mjs': 'text/javascript',
  '.wasm': 'application/wasm',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};
const server = http.createServer((req, res) => {
  const file = path.resolve(
    root,
    `.${decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)}`,
  );
  const target = file === root ? path.join(root, 'index.html') : file;
  if (!target.startsWith(root + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  fs.readFile(target, (error, data) => {
    if (error) res.writeHead(404).end();
    else {
      res.setHeader('Content-Type', mime[path.extname(target)] || 'application/octet-stream');
      res.end(data);
    }
  });
});
/** @type {import('playwright').Browser | undefined} */
let browser;
let checks = 0;
/** @param {unknown} value @param {string} message */
const check = (value, message) => {
  assert.ok(value, message);
  checks++;
};
/** @typedef {import('playwright').Page} Page */
/** @param {Page} page */
const snapshot = (page) => page.evaluate(() => window.qwView.snapshot);
/**
 * The snapshot of a page in the story, whose fs holds the night's numbers.
 * @param {Page} page
 */
const storySnapshot = async (page) => {
  const s = await snapshot(page);
  if (!s.fs) throw new Error('the page is not in the story');
  return { ...s, fs: s.fs };
};
/** @param {Page} page @param {string} name */
const capture = (page, name) =>
  page.screenshot({ path: `docs/images/${name}.jpg`, type: 'jpeg', quality: 86, fullPage: true });
/**
 * After a viewport turn, waits (at most 3 s of real time) until every canvas's backing store matches dpr x its
 * box again. The resize observers run on the browser's own frames, which the page clock does not drive, so a
 * measurement taken before them reads the store of the old orientation (5.98 px for 14 px text).
 * @param {Page} page
 */
async function storesFit(page) {
  const fit = () =>
    page.evaluate(() => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      return [...document.querySelectorAll('canvas')].every((c) => {
        const box = c.getBoundingClientRect();
        return !box.height || Math.abs(c.height - Math.floor(box.height * dpr)) <= 1;
      });
    });
  for (let spent = 0; spent < 3000; spent += 100) {
    if (await fit()) return true;
    await page.clock.runFor(16);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return fit();
}
/** The pairs of the reading panel's blocks (lines, note, answers, cards) whose boxes overlap (#78). */
function panelOverlaps() {
  const blocks = [
    ...document.querySelectorAll(
      '#story-text > *, #story-options button, #story-title, #story-night',
    ),
  ].filter((el) => el.getBoundingClientRect().height > 0);
  const cards = [...document.querySelectorAll('.coach:not([hidden]), #banner:not([hidden])')];
  const hit = (/** @type {DOMRect} */ a, /** @type {DOMRect} */ b) =>
    a.left < b.right - 0.5 &&
    b.left < a.right - 0.5 &&
    a.top < b.bottom - 0.5 &&
    b.top < a.bottom - 0.5;
  const name = (/** @type {Element} */ el) =>
    el.id || el.tagName + (el.textContent ?? '').slice(0, 12);
  /** @type {string[]} */
  const out = [];
  blocks.forEach((a, i) => {
    for (const b of blocks.slice(i + 1))
      if (
        !a.contains(b) &&
        !b.contains(a) &&
        hit(a.getBoundingClientRect(), b.getBoundingClientRect())
      )
        out.push(`${name(a)}×${name(b)}`);
  });
  for (const card of cards)
    for (const b of document.querySelectorAll('#story-options button'))
      if (hit(card.getBoundingClientRect(), b.getBoundingClientRect()))
        out.push(`${card.id}×${name(b)}`);
  return out;
}
/** @param {Page} page @param {string} url */
async function ready(page, url) {
  await page.goto(url);
  await page.waitForFunction(() => window.qwView?.snapshot?.artReady);
  await page.clock.install();
}
// One run is 3,300 solver steps = 412.5 ticks of 1/60 s.
const RUN_MS = 7200;

async function compareWasm() {
  const createWave = (await import(pathToFileURL(path.resolve('dist/physics.mjs')).href)).default;
  const engine = await createWave({ wasmBinary: fs.readFileSync('dist/physics.wasm') });
  const rows = fs
    .readFileSync('build/native-trace.csv', 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number));
  let row = 0,
    maxError = 0;
  const bins = [0, 150, 195, 200, 300];
  for (let mode = 0; mode < 3; mode++) {
    engine._qw_reset(mode);
    for (let step = 0; step <= 3300; step++) {
      if (step % 100 === 0) {
        const native = rows[row++];
        assert.equal(native[0], mode);
        assert.equal(native[1], step);
        const values = [...Array(18).keys()]
          .map((f) => engine._qw_value(f))
          .concat(
            bins.map((b) => engine._qw_density(b)),
            [engine._qw_real(150), engine._qw_real(200)],
          );
        values.forEach((value, i) => {
          const error = Math.abs(value - native[i + 2]);
          maxError = Math.max(maxError, error);
          assert.ok(
            Number.isFinite(error) && error < 1e-9,
            `WASM/native mode=${mode} step=${step} column=${i}: ${error}`,
          );
        });
      }
      if (mode === 0 && step === 300) engine._qw_controls(10, 0.7);
      if (mode === 0 && step === 600) engine._qw_controls(10, 0.4);
      engine._qw_step(1);
    }
  }
  check(row === rows.length, 'all native samples checked');
  return { rows: row, columns: rows[0].length - 2, maxError, tolerance: 1e-9 };
}

// The two-barrier experiment (src/resonance.c): the same samples as `./test_resonance --trace`.
async function compareResonance() {
  const createWave = (await import(pathToFileURL(path.resolve('dist/physics.mjs')).href)).default;
  const engine = await createWave({ wasmBinary: fs.readFileSync('dist/physics.wasm') });
  const lines = fs.readFileSync('build/resonance-trace.csv', 'utf8').trim().split('\n');
  const width = lines[0].split(',').length - 2,
    rows = lines.slice(1).map((line) => line.split(',').map(Number));
  let row = 0,
    maxError = 0;
  for (let mode = 0; mode < 2; mode++) {
    engine._rs_reset(mode);
    if (mode === 0) engine._rs_energy(0.3);
    for (let step = 0; step <= 2000; step += 100) {
      const native = rows[row++];
      assert.equal(native[0], mode);
      assert.equal(native[1], step);
      const values = [...Array(width - 8).keys()]
        .map((f) => engine._rs_value(f))
        .concat(
          [150, 200, 205].map((b) => engine._rs_density(b)),
          [30, 60].map((i) => engine._rs_zoom(i)),
          [engine._rs_curve(20), engine._rs_curve(40), engine._rs_curve_packet(20)],
        );
      values.forEach((value, i) => {
        const error = Math.abs(value - native[i + 2]) / Math.max(1, Math.abs(native[i + 2]));
        maxError = Math.max(maxError, error);
        assert.ok(
          Number.isFinite(error) && error < 1e-9,
          `resonance WASM/native mode=${mode} step=${step} column=${i}: ${error}`,
        );
      });
      engine._rs_step(100);
    }
  }
  check(row === rows.length, 'all native two-barrier samples checked');
  return { rows: row, columns: width, maxError, tolerance: 1e-9 };
}

// The double slit (src/slits.c): the same samples as `./test_slits --trace`, image bytes included.
async function compareSlits() {
  const createWave = (await import(pathToFileURL(path.resolve('dist/physics.mjs')).href)).default;
  const engine = await createWave({ wasmBinary: fs.readFileSync('dist/physics.wasm') });
  const lines = fs.readFileSync('build/slits-trace.csv', 'utf8').trim().split('\n');
  const fields = lines[0].split(',').filter((c) => /^f\d+$/.test(c)).length,
    rows = lines.slice(1).map((line) => line.split(',').map(Number));
  let row = 0,
    maxError = 0,
    maxImage = 0;
  for (let mode = 0; mode < 4; mode++) {
    engine._sl_reset(mode);
    engine._sl_seed(3);
    for (;;) {
      engine._sl_measure();
      const ptr = engine._sl_image(),
        bytes = engine.HEAPU8.subarray(ptr, ptr + 256 * 256 * 4);
      let sum = 0;
      for (const b of bytes) sum += b;
      const native = rows[row++];
      assert.equal(native[0], mode);
      assert.equal(native[1], engine._sl_value(12));
      const values = [...Array(fields).keys()].map((f) => engine._sl_value(f));
      const tail = [
        engine._sl_screen(50),
        engine._sl_screen(100),
        engine._sl_screen(150),
        engine._sl_screen_theory(100),
        engine._sl_screen_ideal(100),
        engine._sl_particle(0),
        engine._sl_particle(1),
      ];
      values.forEach((value, i) => {
        const error = Math.abs(value - native[i + 2]) / Math.max(1, Math.abs(native[i + 2]));
        maxError = Math.max(maxError, error);
        assert.ok(
          Number.isFinite(error) && error < 1e-9,
          `slits WASM/native mode=${mode} row=${row} field=${i}: ${error}`,
        );
      });
      tail.forEach((value, i) => {
        const ref = native[fields + 3 + i],
          error = Math.abs(value - ref) / Math.max(1, Math.abs(ref));
        maxError = Math.max(maxError, error);
        assert.ok(
          Number.isFinite(error) && error < 1e-9,
          `slits WASM/native mode=${mode} row=${row} tail=${i}: ${error}`,
        );
      });
      maxImage = Math.max(maxImage, Math.abs(sum - native[fields + 2]));
      assert.ok(
        Math.abs(sum - native[fields + 2]) <= 64,
        `slits image bytes mode=${mode} row=${row}: ${sum} vs ${native[fields + 2]}`,
      );
      if (engine._sl_value(10)) break;
      engine._sl_step(50);
    }
  }
  check(row === rows.length, 'all native double-slit samples checked');
  return { rows: row, columns: fields + 8, maxError, tolerance: 1e-9, maxImageByteSum: maxImage };
}

// The story "The Far Side": play five nights through the real controls. The test reads the solver's share per dial step
// (fw_share) only to choose a setting quickly; the page never shows it.
/**
 * @param {Page} page
 * @param {{ frost: number, fall: number }} choices
 * @param {string[]} [shots]
 * @param {boolean} [tap]
 */
async function playStory(page, choices, shots = [], tap = false) {
  const press = async (/** @type {string} */ name) =>
    tap ? page.locator(name).tap() : page.locator(name).click();
  /** @type {Set<string>} */
  const seen = new Set();
  /** @type {{ id: string, banner: boolean, kind: number, cls: string | null }[]} */
  const heavySeen = [];
  /** @type {Record<string, boolean>} */
  const reached = {};
  for (let guard = 0; guard < 600; guard++) {
    const s = await storySnapshot(page);
    if (s.sceneId) {
      if (!seen.has(s.sceneId)) {
        seen.add(s.sceneId);
        if (shots.includes(s.sceneId))
          await capture(
            page,
            `story-${s.sceneId === 'dawn' ? (choices.fall ? 'dawn-cells' : 'dawn-whole') : s.sceneId}`,
          );
        // #68 A1: a seal that opens a light scene covers the view over it.
        if (['frost', 'radio'].includes(s.sceneId)) reached[s.sceneId] = s.reachShown;
        if (['letter', 'fall', 'dark'].includes(s.sceneId)) {
          heavySeen.push({
            id: s.sceneId,
            banner: s.bannerShown,
            kind: s.fs.banner,
            cls: await page.locator('#story-scene').getAttribute('class'),
          });
        }
      }
      if (s.sceneId === 'dawn') {
        const tally = await page.evaluate(() =>
          [...document.querySelectorAll('.tally-row')].map((row) => [
            row.className,
            row.querySelector('.tally-value')?.textContent ?? '',
          ]),
        );
        const meter = await page.locator('#meter').isVisible();
        return { s, seen: [...seen], heavySeen, reached, tally, meter };
      }
      const option =
        s.sceneId === 'frost' ? choices.frost : s.sceneId === 'fall' ? choices.fall : 0;
      const button = page.locator('#story-options button').nth(option);
      tap ? await button.tap() : await button.click();
      continue;
    }
    if (s.animating) {
      await page.clock.runFor(400);
      continue;
    }
    const step = await page.evaluate(() => {
      const { engine } = window.qwView,
        f = window.qwView.snapshot.fs;
      if (!f) throw new Error('the page is not in the story');
      let best = 0,
        gap = 9;
      for (let k = 0; k <= 30; k++) {
        const g = Math.abs(engine._fw_share(k) - f.target);
        if (g < gap) {
          gap = g;
          best = k;
        }
      }
      return best;
    });
    if (s.fs.dial !== step) {
      await page.locator('#height').fill(String(+(step * 0.05).toFixed(2)));
      continue;
    }
    if (s.fs.poolN < 2 * s.fs.particles) await press('#launch');
    else await press('#seal');
  }
  throw new Error('story did not reach dawn');
}

/**
 * #71–#74: the walk-through waits for real input and moves one step per input the C model reports.
 * @param {Page} page
 * @param {string} [id]  the card: coach (observatory and story), rs-coach (two barriers), sl-coach (two slits)
 */
const coachState = (page, id = 'coach') =>
  page.evaluate((card) => {
    const box = document.getElementById(card);
    const target = document.querySelector(`[data-coach-by="${card}"]`);
    return {
      shown: box instanceof HTMLElement && !box.hidden,
      kind: box?.dataset.kind ?? '',
      count: box?.hidden ? '' : (document.getElementById(`${card}-count`)?.textContent ?? ''),
      text: document.getElementById(`${card}-text`)?.textContent ?? '',
      target: target ? `#${target.id}` : '',
    };
  }, id);
/**
 * Runs the page clock in short slices until the coach shows `count` (at most `ms`).
 * @param {Page} page
 * @param {string} count
 * @param {number} ms
 * @param {string} [id]
 */
async function coachUntil(page, count, ms = 4000, id = 'coach') {
  for (let spent = 0; spent < ms; spent += 200) {
    if ((await coachState(page, id)).count === count) return true;
    await page.clock.runFor(200);
  }
  return (await coachState(page, id)).count === count;
}
/**
 * @param {() => Promise<Page>} newPage  a tracked page of the main context
 * @param {string} origin
 */
async function walkThrough(newPage, origin) {
  const page = await newPage();
  await ready(page, `${origin}/?seed=7`);
  await page.clock.runFor(100);
  let c = await coachState(page);
  check(
    c.shown && c.count === '1/5' && c.target === '#height',
    'the walk-through starts at the barrier',
  );
  await page.clock.runFor(2000);
  check((await snapshot(page)).time === 0, 'the walk-through does not launch by itself');
  await page.locator('#height').fill('0.7');
  check(await coachUntil(page, '2/5'), 'your own barrier moves it to Launch');
  check(
    Math.abs((await snapshot(page)).height - 0.7) < 1e-12,
    'the barrier stays where you put it',
  );
  await page.locator('#launch').click();
  check(await coachUntil(page, '3/5'), 'launching moves it to Pause');
  await page.locator('#pause').click();
  check(await coachUntil(page, '4/5'), 'pausing moves it to the split');
  c = await coachState(page);
  check(c.target === '#scene' && /Hop/.test(c.text), 'the split step says Hop is decoration');
  await capture(page, 'coach-observe');
  await page.locator('#pause').click();
  check(await coachUntil(page, '5/5', RUN_MS + 2000), 'the C split moves it to the preset');
  await page.locator('#half').click();
  check(await coachUntil(page, ''), 'Exactly half ends the observatory lesson');
  // The story: the scene, the dial, a shot and a seal (#72); first-time notes from the C fields (#73).
  await page.locator('#story').click();
  check(await coachUntil(page, '1/4'), 'the story lesson starts at the scene');
  check((await coachState(page)).target === '#story-options', 'it points at the answers');
  await capture(page, 'coach-story');
  await page.locator('#story-options button').first().click();
  check(await coachUntil(page, '2/4'), 'answering moves it to the dial');
  await page.locator('#height').fill('0.6');
  check(await coachUntil(page, '3/4'), 'turning the dial moves it to Fire');
  await page.locator('#launch').click();
  check(await coachUntil(page, '4/4'), 'a shot moves it to Seal');
  await page.clock.runFor(RUN_MS);
  await page.locator('#seal').click();
  await page.clock.runFor(1000);
  const sealed = await page.evaluate(() => window.qwView.snapshot.fs);
  c = await coachState(page);
  check(sealed && !c.count, 'the seal ends the story lesson');
  check(
    sealed?.banner !== 2 || (c.kind === 'note' && /not a failure|失敗ではない/.test(c.text)),
    'Agnes’s “not yet” gets its first-time note',
  );
  await page.close();
  // A new tab starts again (nothing is stored); Skip ends the observatory lesson.
  const fresh = await newPage();
  await ready(fresh, `${origin}/`);
  await fresh.clock.runFor(100);
  check((await coachState(fresh)).count === '1/5', 'a new tab starts the walk-through again');
  await fresh.locator('#coach-skip').click();
  await fresh.clock.runFor(100);
  check(!(await coachState(fresh)).shown, 'Skip ends the observatory lesson');
  await fresh.close();
}

/**
 * #74: the two-barrier and two-slit cards start when their picture comes into view and wait for your input.
 * @param {() => Promise<Page>} newPage
 * @param {string} origin
 */
async function labWalkThrough(newPage, origin) {
  const page = await newPage();
  await ready(page, `${origin}/`);
  await page.clock.runFor(500);
  check(
    !(await coachState(page, 'rs-coach')).shown,
    'the two-barrier card waits until its picture is seen',
  );
  await page.locator('#rs-scene').scrollIntoViewIfNeeded();
  check(await coachUntil(page, '1/4', 2000, 'rs-coach'), 'the two-barrier card starts in view');
  check((await coachState(page, 'rs-coach')).target === '#rs-energy', 'it points at the energy');
  await page.clock.runFor(2000);
  const rs = () => page.evaluate(() => window.rsView.snapshot);
  check((await rs()).time === 0, 'the two-barrier card does not send a packet');
  // Near E₁ the wave piles up between the walls, so the run is still going when you reach Hold.
  await page.locator('#rs-energy').fill('0.165');
  check(await coachUntil(page, '2/4', 4000, 'rs-coach'), 'your energy moves it to Send');
  check(Math.abs((await rs()).energy - 0.165) < 1e-12, 'the energy stays where you put it');
  await page.locator('#rs-send').click();
  check(await coachUntil(page, '3/4', 4000, 'rs-coach'), 'sending moves it to Hold');
  await page.locator('#rs-pause').click();
  const held = await rs();
  check(held.paused && !held.done, `the two-barrier run is held (t = ${held.time})`);
  check(await coachUntil(page, '4/4', 4000, 'rs-coach'), 'holding moves it to the curve');
  check(
    /THROUGH|σ = 20/.test((await coachState(page, 'rs-coach')).text),
    'the last step names the readouts',
  );
  await page
    .locator('#two-barriers')
    .screenshot({ path: 'docs/images/coach-two-barriers.jpg', type: 'jpeg', quality: 86 });
  await page.locator('#rs-pause').click();
  check(
    await coachUntil(page, '', 8000, 'rs-coach'),
    'the finished C run ends the two-barrier lesson',
  );
  check((await rs()).runs.length === 1, 'the lesson added no run of its own');
  await page.locator('#sl-wave').scrollIntoViewIfNeeded();
  check(await coachUntil(page, '1/5', 2000, 'sl-coach'), 'the two-slit card starts in view');
  const sl = () => page.evaluate(() => window.slView.snapshot);
  await page.locator('#sl-sep').fill('8.4');
  check(await coachUntil(page, '2/5', 4000, 'sl-coach'), 'your slits move it to Send');
  await page.locator('#sl-send').click();
  check(await coachUntil(page, '3/5', 4000, 'sl-coach'), 'sending moves it to Hold');
  await page.locator('#sl-pause').click();
  check(await coachUntil(page, '4/5', 4000, 'sl-coach'), 'holding moves it to the screen');
  await page
    .locator('#two-slits')
    .screenshot({ path: 'docs/images/coach-two-slits.jpg', type: 'jpeg', quality: 86 });
  await page.locator('#sl-pause').click();
  check(await coachUntil(page, '5/5', 8000, 'sl-coach'), 'the C screen moves it to the particles');
  check(
    /never go back|波へ戻らない/.test((await coachState(page, 'sl-coach')).text),
    'the particle step says they stay out of the wave',
  );
  check(await coachUntil(page, '', 4000, 'sl-coach'), 'landed particles end the two-slit lesson');
  const q = await sl();
  check(q.done && Math.abs(q.sep - 8.4) < 1e-12, 'the slits stay where you put them');
  await page.close();
  // A new tab starts again (nothing is stored); Skip ends the two-barrier lesson.
  const fresh = await newPage();
  await ready(fresh, `${origin}/?lang=ja`);
  await fresh.locator('#rs-scene').scrollIntoViewIfNeeded();
  check(
    await coachUntil(fresh, '1/4', 2000, 'rs-coach'),
    'a new tab starts the two-barrier card again',
  );
  check(
    /エネルギー/.test((await coachState(fresh, 'rs-coach')).text),
    'the card speaks Japanese on a Japanese page',
  );
  await fresh.locator('#rs-coach-skip').click();
  await fresh.clock.runFor(300);
  check(!(await coachState(fresh, 'rs-coach')).shown, 'Skip ends the two-barrier lesson');
  await fresh.close();
}

/**
 * #75: the how-to-play page lists every walk-through, marks what this tab read, and "Practise again" only shows
 * the card once more (no run, no change to the C values, nothing stored).
 * @param {() => Promise<Page>} newPage
 * @param {string} origin
 */
async function howToPlay(newPage, origin) {
  const page = await newPage();
  await ready(page, `${origin}/`);
  await page.clock.runFor(100);
  /** @returns {Promise<{open: boolean, lessons: {name: string, state: string, steps: number}[]}>} */
  const howto = () =>
    page.evaluate(() => ({
      open: /** @type {HTMLDialogElement} */ (document.getElementById('howto')).open,
      lessons: [...document.querySelectorAll('.howto-lesson')].map((el) => ({
        name: /** @type {HTMLElement} */ (el).dataset.lesson ?? '',
        state: el.querySelector('.howto-state')?.textContent ?? '',
        steps: el.querySelectorAll('li').length,
      })),
    }));
  await page.locator('#howto-open').click();
  let h = await howto();
  check(
    h.open &&
      h.lessons.map((l) => `${l.name}:${l.steps}`).join(' ') ===
        'observe:5 story:4 resonance:4 slits:5',
    `the how-to-play page lists every walk-through (${JSON.stringify(h.lessons)})`,
  );
  check(
    h.lessons.every((l) => l.state === 'not read yet'),
    'a new tab has read nothing',
  );
  await page.locator('#howto-close').click();
  await page.locator('#coach-skip').click();
  await page.clock.runFor(100);
  await page.locator('#howto-open').click();
  h = await howto();
  check(
    h.lessons[0].state === 'read in this tab',
    'a skipped walk-through is marked read for this tab',
  );
  const before = await snapshot(page);
  await page.locator('.howto-practise[data-lesson="observe"]').click();
  check(!(await howto()).open, 'Practise again closes the page');
  check(await coachUntil(page, '1/5'), 'Practise again runs the observatory card once more');
  const after = await snapshot(page);
  check(
    after.time === before.time &&
      after.height === before.height &&
      after.left === before.left &&
      after.mode === before.mode &&
      after.samples === before.samples,
    'practising changes no C value and starts no run',
  );
  await page.locator('#rs-scene').scrollIntoViewIfNeeded();
  check(await coachUntil(page, '1/4', 2000, 'rs-coach'), 'the two-barrier card starts in view');
  await page.locator('#rs-coach-skip').click();
  await page.clock.runFor(300);
  const runs = (await page.evaluate(() => window.rsView.snapshot)).runs.length;
  await page.locator('#howto-open').click();
  await page.locator('.howto-practise[data-lesson="resonance"]').click();
  check(
    await coachUntil(page, '1/4', 2000, 'rs-coach'),
    'Practise again runs the two-barrier card once more',
  );
  check(
    (await page.evaluate(() => window.rsView.snapshot)).runs.length === runs,
    'practising the two barriers adds no run',
  );
  await page.close();
  const ja = await newPage();
  await ready(ja, `${origin}/?lang=ja`);
  await ja.locator('#howto-open').click();
  check(
    (await ja.locator('#howto-title').textContent()) === '遊び方' &&
      (await ja.locator('.howto-practise').first().textContent()) === 'もう一度練習',
    'the how-to-play page speaks Japanese on a Japanese page',
  );
  await ja
    .locator('#howto')
    .screenshot({ path: 'docs/images/howto-ja.jpg', type: 'jpeg', quality: 86 });
  await ja.close();
}

async function run() {
  const started = performance.now(),
    equivalence = await compareWasm(),
    resonanceEquivalence = await compareResonance(),
    slitsEquivalence = await compareSlits();
  fs.mkdirSync('docs/images', { recursive: true });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(null));
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('the local server has no port');
  const origin = `http://127.0.0.1:${address.port}`;
  browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  });
  /** @type {string[]} */
  const errors = [];
  /** @type {string[]} */
  const external = [];
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1050 },
    deviceScaleFactor: 1,
  });
  /** @param {Page} page */
  const track = (page) => {
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('request', (req) => {
      if (!req.url().startsWith(origin) && !req.url().startsWith('data:')) external.push(req.url());
    });
  };
  // Before: the original terminal frame, captured as text.
  const before = await context.newPage();
  const terminal = execFileSync('./quantum-wave-hopper', ['--snapshot'], { encoding: 'utf8' });
  await before.setContent(
    '<html lang="en"><body style="margin:0;background:#080a18;color:#dce8e9;padding:40px"><p style="font:16px monospace">Original terminal output / ./quantum-wave-hopper --snapshot</p><pre style="font:16px/1.3 monospace"></pre></body></html>',
  );
  await before.locator('pre').evaluate((el, text) => (el.textContent = text), terminal);
  await capture(before, 'before-terminal');
  await before.close();

  const page = await context.newPage();
  track(page);
  await ready(page, `${origin}/`);
  const initial = await snapshot(page);
  check(
    initial.paused && initial.time === 0 && Math.abs(initial.norm - 1) < 1e-12,
    'starts paused with a normalised packet',
  );
  await capture(page, 'observatory');
  // Keyboard reaches the C barrier, launch runs the solver, pause freezes it.
  await page.keyboard.press('w');
  await page.keyboard.press('d');
  let s = await snapshot(page);
  check(
    Math.abs(s.height - 0.65) < 1e-12 && s.left === 2,
    'keyboard moves and raises the barrier in C',
  );
  await page.keyboard.press('s');
  await page.keyboard.press('a');
  await page.keyboard.press(' ');
  await page.clock.runFor(2500);
  s = await snapshot(page);
  check(s.time > 10 && !s.paused, 'launch advances the solver');
  await page.keyboard.press('p');
  const frozen = await snapshot(page);
  await page.clock.runFor(800);
  check((await snapshot(page)).time === frozen.time, 'pause freezes the C state');
  await page.keyboard.press('p');
  await page.clock.runFor(3300);
  s = await snapshot(page);
  check(s.pRight > 0.05 && s.pLeft > 0.3 && !s.done, 'packet is splitting at the barrier');
  await page.keyboard.press('p');
  await capture(page, 'splitting');
  await page.keyboard.press('p');
  await page.clock.runFor(RUN_MS);
  const standard = await snapshot(page);
  check(standard.done && standard.paused, 'run stops at 3,300 steps');
  check(
    Math.abs(standard.pRight - standard.theory) < 0.01,
    `manual default T ${standard.pRight} vs theory ${standard.theory}`,
  );
  check(Math.abs(standard.norm - 1) < 1e-10, 'norm conserved in the browser');
  check(
    !standard.goal && (await page.locator('#goal').isHidden()) && standard.goalLog.length === 0,
    'one third is not reported as half',
  );
  await capture(page, 'split-complete');
  // Theory-based half demonstration reaches the game goal and locks the controls.
  await page.getByRole('button', { name: 'Exactly half (theory)' }).click();
  check(await page.locator('#height').isDisabled(), 'demo locks the barrier');
  await page.clock.runFor(RUN_MS + 500);
  const half = await snapshot(page);
  check(
    half.done && Math.abs(half.pRight - 0.5) < 0.02 && half.goal,
    `half demo reaches the goal (${half.pRight})`,
  );
  check(await page.locator('#goal').isVisible(), 'goal banner shown');
  check(
    half.goalLog.length === 1 && half.goalLog[0].lab === 'barrier',
    `half through covers the view once (${JSON.stringify(half.goalLog)})`,
  );
  await capture(page, 'half-through');
  // Manual play towards the goal: lowering the barrier lets more through.
  await page.getByRole('button', { name: 'Launch the packet' }).click();
  await page.locator('#height').fill('0.3');
  await page.clock.runFor(RUN_MS + 500);
  const low = await snapshot(page);
  check(
    low.mode === 0 && low.done && low.pRight > 0.8 && low.height === 0.3,
    `low barrier lets most through (${low.pRight})`,
  );
  check(
    await page.locator('body').evaluate((el) => el.scrollWidth <= innerWidth),
    'desktop has no horizontal overflow',
  );
  // Two barriers: tune to the first resonance, watch the probability pile up between the walls and pass.
  const rs = () => page.evaluate(() => window.rsView.snapshot);
  // Element shots keep a margin of the page around the section, so its right edge is not mistaken for a cut.
  /** @param {string} target @param {string} name */
  const shoot = async (target, name, p = page) => {
    const raw = await p.locator(target).boundingBox(),
      viewport = p.viewportSize(),
      margin = 24;
    if (!raw || !viewport) throw new Error(`${target} is not on screen`);
    const width = viewport.width;
    const scroll = await p.evaluate(() => ({ x: scrollX, y: scrollY })),
      box = { ...raw, x: raw.x + scroll.x, y: raw.y + scroll.y };
    await p.screenshot({
      path: `docs/images/${name}.jpg`,
      type: 'jpeg',
      quality: 86,
      fullPage: true,
      clip: {
        x: Math.max(0, box.x - margin),
        y: Math.max(0, box.y - margin),
        width: Math.min(width, box.x + box.width + margin) - Math.max(0, box.x - margin),
        height: box.height + 2 * margin,
      },
    });
  };
  let r = await rs();
  check(
    r.paused &&
      r.mode === 0 &&
      Math.abs(r.energy - 0.3) < 1e-12 &&
      r.e1 > 0.15 &&
      r.e1 < 0.17 &&
      r.e2 > 0.6 &&
      r.e2 < 0.7,
    `two resonances found in C (${r.e1}, ${r.e2})`,
  );
  await page.locator('#rs-e1').click();
  r = await rs();
  check(!r.paused && r.energy === r.e1, 'the resonance button sends a packet at E1');
  let wellPeak = 0,
    piled = false;
  for (let i = 0; i < 80 && !(await rs()).done; i++) {
    await page.clock.runFor(60);
    r = await rs();
    wellPeak = Math.max(wellPeak, r.pWell);
    if (!piled && r.time >= 280) {
      piled = true;
      await page.locator('#rs-pause').click();
      const held = (await rs()).time;
      await shoot('#two-barriers', 'two-barriers-pileup');
      check(
        (await rs()).time === held && (await rs()).paused,
        'the pause button holds the two-barrier run',
      );
      await page.locator('#rs-pause').click();
    }
  }
  const onRes = await rs();
  check(
    onRes.done && Math.abs(onRes.pRight / onRes.tPacket - 1) < 0.01,
    `on resonance the packet passes as theory says (${onRes.pRight} vs ${onRes.tPacket})`,
  );
  check(
    onRes.moments.length === 1 &&
      onRes.moments[0].energy === onRes.e1 &&
      (await page.locator('#rs-reach').isVisible()),
    `the agreement on resonance covers the two-barrier view (${JSON.stringify(onRes.moments)})`,
  );
  check(
    onRes.pRight > 0.45 &&
      wellPeak > 0.1 &&
      Math.abs(onRes.norm - 1) < 1e-10 &&
      onRes.runs.length === 1,
    `half passes, the well filled to ${wellPeak}`,
  );
  await shoot('#two-barriers', 'two-barriers');
  await page.locator('#rs-energy').fill('0.4');
  await page.locator('#rs-send').click();
  await page.clock.runFor(5000);
  const offRes = await rs();
  check(
    offRes.done &&
      offRes.pRight < 0.1 &&
      Math.abs(offRes.pRight / offRes.tPacket - 1) < 0.02 &&
      offRes.runs.length === 2,
    `between the resonances little passes (${offRes.pRight})`,
  );
  await page.locator('#rs-release').click();
  await page.clock.runFor(1200);
  const release = await rs();
  check(
    release.mode === 1 && release.done && release.pWell < 0.05 && release.pWell > 0.001,
    `the trapped wave leaks out (${release.pWell} left at t = ${release.time})`,
  );
  await shoot('#two-barriers', 'two-barriers-release');
  // Two slits: send the wave, read the fringes against Fraunhofer, then close a slit and watch which slit.
  const sl = () => page.evaluate(() => window.slView.snapshot);
  let q = await sl();
  check(
    q.paused &&
      q.mode === 0 &&
      q.lambda === 2.5 &&
      q.sep === 8.8 &&
      q.width === 2.2 &&
      q.measuredAt < 0,
    'the slit experiment waits for a send',
  );
  await page.locator('#sl-send').click();
  for (let i = 0; i < 60 && !(await sl()).done; i++) await page.clock.runFor(100);
  q = await sl();
  check(
    q.done && Math.abs(q.spacingMeasured / q.spacing - 1) < 0.05 && q.visibility > 0.95,
    `two slits: fringe ${q.spacingMeasured} vs L tan asin(λ/d) ${q.spacing}, visibility ${q.visibility}`,
  );
  check(
    q.moments.length === 1 && (await page.locator('#sl-reach').isVisible()),
    `the finished screen with both slits covers the slit view (${q.moments.length})`,
  );
  await page.clock.runFor(1500);
  q = await sl();
  check(q.particles > 500 && q.firing, `particles land one at a time (${q.particles})`);
  const ys = await page.evaluate(() => window.slView.particles());
  check(
    ys.every((y) => Math.abs(y) <= 100),
    'every particle lands on the screen',
  );
  const twoSlits = q;
  await shoot('#two-slits', 'two-slits');
  await page.locator('#sl-watch').click();
  check(await page.locator('#sl-scramble').isVisible(), 'the phase slider appears when watching');
  for (let i = 0; i < 100 && !(await sl()).done; i++) await page.clock.runFor(100);
  await page.clock.runFor(1500);
  q = await sl();
  check(
    q.done && q.mode === 3 && q.visibility < 0.3 && q.coherence < 1e-12 && q.moments.length === 1,
    `watching which slit removes the fringes (visibility ${q.visibility}), with no celebration`,
  );
  const watched = q;
  await shoot('#two-slits', 'two-slits-watched');
  await page.locator('#sl-scramble').fill('0');
  q = await sl();
  check(
    q.visibility > 0.95 && q.coherence === 1,
    `no random phase: the fringes return (${q.visibility})`,
  );
  await page.locator('#sl-close-b').click();
  for (let i = 0; i < 60 && !(await sl()).done; i++) await page.clock.runFor(100);
  q = await sl();
  check(
    q.done && q.mode === 1 && q.visibility < 0.3,
    `one slit: no fringes (visibility ${q.visibility})`,
  );
  const oneSlit = q;
  await shoot('#two-slits', 'two-slits-one');
  // No sideways scrolling at desktop widths (the page, and every element inside the window).
  for (const width of [1920, 1440, 1280, 1100, 1024]) {
    await page.setViewportSize({ width, height: 1050 });
    await page.clock.runFor(100);
    const o = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      wide: [...document.querySelectorAll('body *')]
        .filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5)
        .map((e) => e.id || e.className || e.tagName)
        .slice(0, 5),
    }));
    check(
      o.scroll <= o.client && o.wide.length === 0,
      `${width}px wide: no sideways scroll (${o.scroll}/${o.client}) ${o.wide.join(',')}`,
    );
  }
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.getByRole('link', { name: 'How it works' }).click();
  check(page.url().endsWith('#field-notes'), 'field notes link');

  // The story: dusk opens on the reading panel; the real keys fire a shot and seal; both endings by the real buttons.
  await page.evaluate(() => scrollTo(0, 0));
  await page.goto(`${origin}/?seed=5`);
  await page.waitForFunction(() => window.qwView?.snapshot?.artReady);
  await page.clock.install();
  await page.getByRole('button', { name: 'Play The Far Side' }).click();
  s = await snapshot(page);
  check(
    s.story && s.sceneId === 'dusk' && /Odds aren't promises\./.test(s.sceneText),
    'the story opens at dusk with Agnes',
  );
  await capture(page, 'story-dusk');
  await page.locator('#story-options button').first().click();
  await page.keyboard.press(' ');
  let night = await storySnapshot(page);
  check(
    night.fs.shots === 1 && night.fs.lastN === 60 && night.animating,
    `Space fires a shot of 60 particles (${night.fs.lastN})`,
  );
  await page.clock.runFor(1500);
  night = await storySnapshot(page);
  check(
    !night.animating &&
      night.done &&
      night.pRight ===
        (await page.evaluate((d) => window.qwView.engine._fw_share(d), night.fs.dial)),
    "the shot's packet ends on the solver's own share for that height",
  );
  check(
    (await page.locator('#tr').textContent()) === '—' &&
      (await page.locator('#th').textContent()) === '—',
    "the story hides the solver's share",
  );
  await capture(page, 'story-night');
  {
    // #69 A2: the corner meter while a night runs.
    const m = await page.evaluate(() => {
      const box = document.querySelector('#meter');
      return {
        shown: box instanceof HTMLElement && !box.hidden,
        pips: [...document.querySelectorAll('.meter-pip')]
          .map((p) => p.getAttribute('data-state'))
          .join(),
      };
    });
    check(
      m.shown && m.pips === 'now,next,next,next,next',
      `the corner meter on night 1 (${JSON.stringify(m)})`,
    );
  }
  const whole = await playStory(page, { frost: 1, fall: 0 }, [
    'frost',
    'radio',
    'letter',
    'fall',
    'dark',
    'dawn',
  ]);
  check(
    whole.seen.join() === 'frost,radio,letter,fall,dark,dawn',
    `scenes in order ${whole.seen.join()}`,
  );
  check(
    /taps it twice and listens/.test(whole.s.sceneText) && whole.s.fs.ending === 0,
    'the whole counter reaches Agnes',
  );
  check(
    whole.heavySeen.length === 3 &&
      whole.heavySeen.every((h) => !h.banner && h.kind === 0 && h.cls === 'heavy'),
    `heavy scenes are quiet ${JSON.stringify(whole.heavySeen)}`,
  );
  check(
    whole.s.heavyLog.every((h) => !h.bannerShown),
    'no banner on screen when a heavy scene opens',
  );
  check(whole.reached.frost && whole.reached.radio, 'seals cover the view (frost, radio)');
  check(
    whole.s.heavyLog.every((h) => !h.reachShown),
    'no success layer when a heavy scene opens',
  );
  check(
    whole.s.reachLog.filter((r) => r.kind === 'ok').length === whole.s.fs.loud &&
      whole.s.reachLog.filter((r) => r.kind === 'fail').length === whole.s.fs.failures,
    `one success per seal, one amber frame per failed check (${JSON.stringify(whole.s.reachLog)})`,
  );
  check(
    whole.tally.length === 5 &&
      whole.tally[0][1] === '5/5' &&
      whole.tally[1][1] === String(whole.s.fs.shots) &&
      String(whole.tally[4][0]).includes('cost') &&
      whole.tally[4][1] === String(whole.s.fs.failures) &&
      !whole.meter,
    `dawn sums up gains and costs from the C nights (${JSON.stringify(whole.tally)})`,
  );
  await page.locator('#story-options button').first().click();
  s = await snapshot(page);
  check(s.sceneId === 'dusk', 'play again returns to dusk');
  const cells = await playStory(page, { frost: 0, fall: 1 }, ['dawn']);
  check(
    /tap the empty case twice/.test(cells.s.sceneText) && cells.s.fs.ending === 1,
    'the cells ending',
  );
  check(
    cells.seen.join() === 'dusk,frost,radio,letter,fall,dark,dawn',
    `second play: scenes in order ${cells.seen.join()}`,
  );
  // Japanese: the same scene in the other language.
  await page.goto(`${origin}/?seed=5&lang=ja`);
  await page.waitForFunction(() => window.qwView?.snapshot?.artReady);
  await page.clock.install();
  await page.locator('#story').click();
  s = await snapshot(page);
  check(s.lang === 'ja' && /確率は約束じゃない/.test(s.sceneText), 'Japanese dusk');
  await capture(page, 'story-ja');
  // #67: the observatory dictionary follows the same switch; words not yet translated stay English
  // and are marked lang="en" so the Japanese page does not announce them as Japanese.
  const words = await page.evaluate(() => {
    const langOf = (/** @type {string} */ sel) =>
      document.querySelector(sel)?.closest('[lang]')?.getAttribute('lang');
    return {
      page: document.documentElement.lang,
      eyebrow: document.querySelector('.topbar .eyebrow')?.textContent,
      about: document.querySelector('.about-link')?.textContent?.trim(),
      resonance: langOf('#rs-mode'),
      slits: langOf('#sl-mode'),
      story: langOf('#story-title'),
      mute: document.querySelector('#mute')?.getAttribute('aria-label'),
    };
  });
  check(
    words.page === 'ja' && words.eyebrow === 'トンネル効果の観測所' && words.about === 'しくみ ↘',
    `the observatory words in Japanese (${JSON.stringify(words)})`,
  );
  check(
    words.resonance === 'ja' && words.slits === 'ja' && words.story === 'ja',
    'the two-barrier and two-slit panels (#79, #80) and the story are Japanese',
  );
  check(words.mute === '音楽を消す', 'the mute button is named in Japanese');
  await page.locator('#lang').click();
  check(
    (await page.evaluate(() =>
      [
        document.documentElement.lang,
        document.querySelector('#rs-mode')?.closest('[lang]')?.getAttribute('lang'),
        document.querySelector('.topbar .eyebrow')?.textContent,
      ].join('|'),
    )) === 'en|en|A TUNNELLING OBSERVATORY',
    'switching back restores English and drops the fallback marks',
  );
  // #76 C1: the single barrier speaks Japanese too (status, mode, readouts, controls, axes, the Hop note).
  await page.goto(`${origin}/?lang=ja`);
  await page.waitForFunction(() => window.qwView?.snapshot?.artReady);
  const barrier = await page.evaluate(() => {
    const text = (/** @type {string} */ sel) =>
      document.querySelector(sel)?.textContent?.trim() ?? '';
    return {
      status: text('#status'),
      mode: text('#mode-name'),
      launch: text('#launch-label'),
      tr: text('.telemetry span[data-i18n="tm-tr"]'),
      height: text('label[for="height"] span'),
      note: text('.scene-label small'),
      english: [
        ...document.querySelectorAll(
          '.intro, .layout:first-of-type, .analysis:first-of-type, .field-notes, footer',
        ),
      ]
        .flatMap((el) => [...el.querySelectorAll('[lang="en"]')])
        .map((el) => el.id || el.className || el.tagName),
    };
  });
  check(
    barrier.status === '送り出す準備ができた' &&
      barrier.mode === '手動の障壁' &&
      barrier.launch === '波束を送る' &&
      barrier.tr === '通過(実測)' &&
      barrier.height === '障壁の高さ V' &&
      /Hop は飾り/.test(barrier.note) &&
      barrier.english.length === 0,
    `the single barrier in Japanese (${JSON.stringify(barrier)})`,
  );
  await capture(page, 'observatory-ja');
  // #79 C4 and #80 C5: the two-barrier and two-slit panels and their drawn words follow the same switch.
  const labs = await page.evaluate(() => {
    const text = (/** @type {string} */ sel) =>
      document.querySelector(sel)?.textContent?.trim() ?? '';
    return {
      rsMode: text('#rs-mode'),
      rsSend: text('#rs-send span'),
      rsE1: text('#rs-e1-label'),
      rsPause: text('#rs-pause'),
      slMode: text('#sl-mode'),
      slSend: text('#sl-send span'),
      slNote: text('#sl-note'),
      // #lang names the other language in that language ("English"), so it alone keeps lang="en".
      english: [...document.querySelectorAll('body [lang="en"]:not(#lang)')].map(
        (el) => el.id || el.tagName,
      ),
    };
  });
  check(
    labs.rsMode === '1 つのエネルギーの波束' &&
      labs.rsSend === 'E で波束を送る' &&
      labs.rsE1.startsWith('共鳴 1: E₁ = ') &&
      labs.rsPause === '止める' &&
      labs.slMode === '両方のスリットが開いている' &&
      labs.slSend === '波を送る' &&
      labs.slNote.startsWith('明るい縞は') &&
      labs.english.length === 0,
    `the two-barrier and two-slit panels in Japanese (${JSON.stringify(labs)})`,
  );
  await page
    .locator('#two-barriers')
    .screenshot({ path: 'docs/images/two-barriers-ja.jpg', type: 'jpeg', quality: 86 });
  await page
    .locator('#two-slits')
    .screenshot({ path: 'docs/images/two-slits-ja.jpg', type: 'jpeg', quality: 86 });

  await walkThrough(async () => {
    const pg = await context.newPage();
    track(pg);
    return pg;
  }, origin);
  await labWalkThrough(async () => {
    const pg = await context.newPage();
    track(pg);
    return pg;
  }, origin);
  await howToPlay(async () => {
    const pg = await context.newPage();
    track(pg);
    return pg;
  }, origin);

  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  const mobile = await mobileContext.newPage();
  track(mobile);
  await ready(mobile, `${origin}/`);
  await mobile.getByRole('button', { name: 'Raise the barrier' }).tap();
  check(Math.abs((await snapshot(mobile)).height - 0.65) < 1e-12, 'touch reaches C');
  await mobile.getByRole('button', { name: 'Lower the barrier' }).tap();
  await mobile.getByRole('button', { name: 'Launch the packet' }).tap();
  await mobile.clock.runFor(4500);
  check((await snapshot(mobile)).time > 30, 'touch launch runs the solver');
  await mobile.getByRole('button', { name: 'Pause' }).tap();
  check(
    await mobile.locator('body').evaluate((el) => el.scrollWidth <= innerWidth),
    '390px has no overflow',
  );
  // The "How it works" words stay visible on phones (only the decorative arrow goes).
  check(
    await mobile.locator('[data-i18n="about"]').isVisible(),
    '390px keeps the How it works words',
  );
  for (const el of await mobile.locator('button:visible').all()) {
    const rect = await el.boundingBox();
    check(rect && rect.width >= 44 && rect.height >= 44, 'buttons have 44px touch target');
  }
  for (const sel of ['a.brand', 'a.about-link']) {
    const box = await mobile.locator(sel).boundingBox();
    check(
      box && box.width >= 44 && box.height >= 44,
      `390x844: ${sel} is ${box?.width}x${box?.height}px`,
    );
  }
  // The playability check (#83): labels and sliders are 44 px high, the observatory covers half of a portrait
  // phone, the hook names the scene canvas its tap points refer to, and the music button fits at 375 px.
  for (const el of await mobile.locator('label[for]:visible, input[type="range"]:visible').all()) {
    const rect = await el.boundingBox();
    check(
      rect && rect.height >= 44,
      `390x844: ${(await el.getAttribute('for')) ?? (await el.getAttribute('id'))} is ${rect?.height}px high`,
    );
  }
  const tall = await mobile.evaluate(() => {
    const s = document.getElementById('scene')?.getBoundingClientRect();
    return {
      share: s ? (s.width * s.height) / (innerWidth * innerHeight) : 0,
      canvas: window.__tmGate.canvas() === document.getElementById('scene'),
    };
  });
  check(
    tall.share >= 0.5,
    `390x844: the observatory covers ${(tall.share * 100).toFixed(0)}% of the screen`,
  );
  check(tall.canvas, 'the hook names the scene canvas');
  await mobile.setViewportSize({ width: 375, height: 812 });
  await mobile.clock.runFor(100);
  check(
    await mobile.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
    '375px keeps the music button inside the top bar',
  );
  await mobile.setViewportSize({ width: 390, height: 844 });
  await mobile.clock.runFor(100);
  // Phone legibility: every visible text at least 14 CSS px (DOM and canvas), in portrait and landscape.
  const sizes = () => {
    const out = { dom: 99, where: '', canvas: 99 };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!(node.textContent ?? '').trim() || !el) continue;
      const style = getComputedStyle(el),
        box = el.getBoundingClientRect();
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        !box.width ||
        !box.height ||
        el.closest('[hidden]')
      )
        continue;
      const px = parseFloat(style.fontSize);
      if (px < out.dom) {
        out.dom = px;
        out.where = el.className || el.id || el.tagName;
      }
    }
    // The hook reports the font in CSS px; the drawn size also depends on the backing store.
    // A store taller than dpr x box shrinks every glyph, so scale by the smallest box/store ratio.
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let ratio = 1;
    for (const c of document.querySelectorAll('canvas')) {
      const box = c.getBoundingClientRect();
      if (box.height && c.height) ratio = Math.min(ratio, (dpr * box.height) / c.height);
    }
    for (const row of window.__tmGate.texts()) out.canvas = Math.min(out.canvas, row.px * ratio);
    return out;
  };
  let size = await mobile.evaluate(sizes);
  check(size.dom >= 14, `390x844: smallest DOM text ${size.dom}px (${size.where})`);
  check(size.canvas >= 14, `390x844: smallest canvas text ${size.canvas}px`);
  check(await mobile.evaluate(() => window.__tmGate.goal()), 'the hook reports the launch');
  await mobile.evaluate(() => scrollTo(0, 0));
  await capture(mobile, 'mobile');
  // Two barriers by touch, then the same legibility checks over the section.
  await mobile.locator('#rs-e1').tap();
  await mobile.clock.runFor(1500);
  check(
    (await mobile.evaluate(() => window.rsView.snapshot)).time > 100,
    'touch sends the two-barrier packet',
  );
  size = await mobile.evaluate(sizes);
  check(
    size.dom >= 14 && size.canvas >= 14,
    `390x844 with two barriers: text DOM ${size.dom}px (${size.where}), canvas ${size.canvas}px`,
  );
  await mobile
    .locator('#two-barriers')
    .screenshot({ path: 'docs/images/two-barriers-mobile.jpg', type: 'jpeg', quality: 86 });
  await mobile.locator('#sl-send').tap();
  for (let i = 0; i < 60 && !(await mobile.evaluate(() => window.slView.snapshot.done)); i++)
    await mobile.clock.runFor(100);
  await mobile.clock.runFor(800);
  check(
    (await mobile.evaluate(() => window.slView.snapshot)).particles > 0,
    'touch sends the slit wave and particles land',
  );
  size = await mobile.evaluate(sizes);
  check(
    size.dom >= 14 && size.canvas >= 14,
    `390x844 with two slits: text DOM ${size.dom}px (${size.where}), canvas ${size.canvas}px`,
  );
  await mobile
    .locator('#two-slits')
    .screenshot({ path: 'docs/images/two-slits-mobile.jpg', type: 'jpeg', quality: 86 });
  await mobile.setViewportSize({ width: 844, height: 390 });
  await mobile.clock.runFor(100);
  size = await mobile.evaluate(sizes);
  check(
    size.dom >= 14 && size.canvas >= 14,
    `844x390: smallest text DOM ${size.dom}px (${size.where}), canvas ${size.canvas}px`,
  );
  check(
    await mobile.locator('body').evaluate((el) => el.scrollWidth <= innerWidth),
    '844x390 has no overflow',
  );
  for (const el of await mobile.locator('button:visible').all()) {
    const rect = await el.boundingBox();
    check(
      rect && rect.width >= 44 && rect.height >= 44,
      'landscape buttons have 44px touch target',
    );
  }
  for (const sel of ['a.brand', 'a.about-link']) {
    const box = await mobile.locator(sel).boundingBox();
    check(
      box && box.width >= 44 && box.height >= 44,
      `844x390: ${sel} is ${box?.width}x${box?.height}px`,
    );
  }

  // The story on a phone: the reading panel and the night's readouts, portrait and landscape.
  await mobile.setViewportSize({ width: 390, height: 844 });
  await mobile.goto(`${origin}/?seed=7`);
  await mobile.waitForFunction(() => window.qwView?.snapshot?.artReady);
  await mobile.clock.install();
  await mobile.locator('#story').tap();
  for (const [w, h] of [
    [390, 844],
    [844, 390],
  ]) {
    await mobile.setViewportSize({ width: w, height: h });
    await mobile.clock.runFor(100);
    check(
      await storesFit(mobile),
      `story ${w}x${h}: every canvas store fits its box after the turn`,
    );
    size = await mobile.evaluate(sizes);
    check(
      size.dom >= 14 && size.canvas >= 14,
      `story ${w}x${h}: smallest text DOM ${size.dom}px (${size.where}), canvas ${size.canvas}px`,
    );
    check(
      await mobile.locator('body').evaluate((el) => el.scrollWidth <= innerWidth),
      `story ${w}x${h} has no overflow`,
    );
    for (const el of await mobile.locator('button:visible').all()) {
      const rect = await el.boundingBox();
      check(rect && rect.width >= 44 && rect.height >= 44, `story ${w}x${h} buttons 44px`);
    }
  }
  // #78 C3: in both languages and both orientations, the speakers' lines, the note and the answers of the
  // reading panel do not overlap each other, and no card covers the answers.
  for (const lang of ['en', 'ja']) {
    await mobile.setViewportSize({ width: 390, height: 844 });
    await mobile.goto(`${origin}/?seed=7&lang=${lang}`);
    await mobile.waitForFunction(() => window.qwView?.snapshot?.artReady);
    await mobile.locator('#story').tap();
    for (const [w, h] of [
      [390, 844],
      [844, 390],
    ]) {
      await mobile.setViewportSize({ width: w, height: h });
      await mobile.clock.runFor(300);
      const clash = await mobile.evaluate(panelOverlaps);
      check(
        clash.length === 0,
        `story ${lang} ${w}x${h}: the reading panel has no overlap (${clash.join(', ')})`,
      );
    }
  }
  await mobile.goto(`${origin}/?seed=7`);
  await mobile.waitForFunction(() => window.qwView?.snapshot?.artReady);
  await mobile.locator('#story').tap();
  await mobile.setViewportSize({ width: 390, height: 844 });
  await mobile.locator('#story-options button').first().tap();
  await mobile.locator('#launch').tap();
  await mobile.clock.runFor(1500);
  size = await mobile.evaluate(sizes);
  check(
    (await storySnapshot(mobile)).fs.shots === 1 && size.dom >= 14 && size.canvas >= 14,
    `story night by touch, text ${size.dom}/${size.canvas}px`,
  );
  await mobile.evaluate(() => scrollTo(0, 0));
  await capture(mobile, 'story-mobile');
  // #86: a narrow landscape phone takes the screen height for the observatory. Its own page, opened after every
  // check of the phone page: a second page opened in between left the phone page's canvases unresized for a moment
  // and broke the story 844x390 canvas check in the isolated runner.
  {
    const flatPage = await mobileContext.newPage();
    track(flatPage);
    await flatPage.setViewportSize({ width: 667, height: 375 });
    await ready(flatPage, `${origin}/`);
    const flat = await flatPage.evaluate(() => {
      const r = document.getElementById('scene')?.getBoundingClientRect();
      return { h: r?.height ?? 0, vh: innerHeight };
    });
    check(
      flat.h > 0 && flat.h <= flat.vh,
      `667x375: the observatory is ${flat.h}px high in ${flat.vh}px`,
    );
    await flatPage.close();
  }
  await mobileContext.close();

  // Missing art must not block the physics.
  const fallback = await context.newPage();
  track(fallback);
  await fallback.route('**/art/**', (route) => route.fulfill({ status: 404, body: '' }));
  await fallback.goto(`${origin}/`);
  await fallback.waitForFunction(() => window.qwView?.snapshot);
  await fallback.clock.install();
  await fallback.getByRole('button', { name: 'Launch the packet' }).click();
  await fallback.clock.runFor(600);
  check(
    (await snapshot(fallback)).time > 0 && !(await snapshot(fallback)).artReady,
    'art failure leaves the solver usable',
  );
  await fallback.close();
  // The 404 of the deliberately broken art is expected; only count errors from normal pages.
  const normalErrors = errors.filter((e) => !/404/.test(e));
  // Solver failure is a visible, noninteractive error state.
  const broken = await context.newPage();
  await broken.route('**/physics.wasm', (route) => route.fulfill({ status: 200, body: '' }));
  await broken.goto(`${origin}/`);
  await broken.getByText('Wave solver unavailable — reload to retry').waitFor();
  check(
    (await broken.locator('#launch').isDisabled()) &&
      (await broken.locator('#height').isDisabled()) &&
      (await broken.locator('#story').isDisabled()),
    'WASM failure disables controls',
  );
  await broken.close();
  check(normalErrors.length === 0, `console/page errors ${normalErrors.join(';')}`);
  check(external.length === 0, 'no external requests');
  const result = {
    checks,
    seconds: (performance.now() - started) / 1000,
    equivalence,
    resonanceEquivalence,
    slitsEquivalence,
    errors: normalErrors.length,
    externalRequests: external.length,
    standard: {
      pRight: standard.pRight,
      theory: standard.theory,
      norm: standard.norm,
      time: standard.time,
    },
    half: { height: half.height, pRight: half.pRight, theory: half.theory },
    low: { height: low.height, pRight: low.pRight },
    twoBarriers: {
      e1: onRes.e1,
      g1: onRes.g1,
      e2: onRes.e2,
      g2: onRes.g2,
      onResonance: { pRight: onRes.pRight, theory: onRes.tPacket, wellPeak, time: onRes.time },
      offResonance: { energy: offRes.energy, pRight: offRes.pRight, theory: offRes.tPacket },
      release: { pWell: release.pWell, time: release.time },
    },
    twoSlits: {
      lambda: twoSlits.lambda,
      sep: twoSlits.sep,
      width: twoSlits.width,
      spacing: twoSlits.spacingMeasured,
      theory: twoSlits.spacing,
      visibility: twoSlits.visibility,
      visibilityTheory: twoSlits.visibilityTheory,
      through: twoSlits.pBeyond,
      particles: twoSlits.particles,
      watchedVisibility: watched.visibility,
      oneSlitVisibility: oneSlit.visibility,
    },
    screenshots: fs
      .readdirSync('docs/images')
      .filter((file) => file.endsWith('.jpg'))
      .sort(),
  };
  fs.writeFileSync('docs/validation.json', `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
}
run()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (browser) await browser.close();
    server.close();
  });
