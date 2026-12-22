// The Far Side's corner meter (#69 A2): nights done, the battery, the hours, tonight's band and the pooled
// share at the current setting, in one corner of the wave view while a night runs. Every value is a C counter
// of the nights (src/farside.c); the meter only places them. It shows the counter's share, never the solver's
// true transmission, which the story keeps hidden.

/** @param {string} id */
const el = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** The battery's scale on the meter, the same as the readout's gauge (10 shots). */
const BATTERY_SCALE = 10;

/**
 * @param {{night: number, power: number, redLine: number, hours: number, target: number, tol: number,
 *   poolK: number, poolN: number}} fs
 * @param {boolean} show  false while a scene covers the view or the nights are over
 */
export function drawMeter(fs, show) {
  const box = el('meter');
  box.hidden = !show;
  if (!show) return;
  const pips = el('meter-nights').children;
  for (let i = 0; i < pips.length; i++)
    /** @type {HTMLElement} */ (pips[i]).dataset.state =
      i < fs.night ? 'done' : i === fs.night ? 'now' : 'next';
  el('meter-power').style.width = `${Math.min(100, (fs.power / BATTERY_SCALE) * 100).toFixed(1)}%`;
  box.dataset.red = String(fs.power < fs.redLine);
  el('meter-hours').textContent = fs.hours.toFixed(2);
  const band = el('meter-band');
  band.style.left = `${Math.max(0, (fs.target - fs.tol) * 100).toFixed(1)}%`;
  band.style.width = `${Math.min(100, fs.tol * 200).toFixed(1)}%`;
  const share = el('meter-share');
  share.hidden = !fs.poolN;
  if (fs.poolN) {
    const p = fs.poolK / fs.poolN;
    share.style.left = `${(p * 100).toFixed(1)}%`;
    share.dataset.inside = String(Math.abs(p - fs.target) <= fs.tol);
  }
  el('meter-pool').textContent = fs.poolN ? `${fs.poolK}/${fs.poolN}` : '—';
}
