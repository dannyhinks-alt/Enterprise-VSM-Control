#!/usr/bin/env node
/**
 * Headless smoke test of the zero-server build (dist-offline/index.html over
 * file://) at mobile 390×844 and desktop 1440×900. Fails on any console error,
 * clipped dropdown menu, header overflow, or broken core interaction.
 */
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.error('✖ Playwright not found. Install it (npm i -D playwright && npx playwright install chromium) to run the smoke test.');
  process.exit(1);
}

const FILE = resolve('dist-offline/index.html');
if (!existsSync(FILE)) {
  console.error('✖ dist-offline/index.html missing — run npm run build:offline first.');
  process.exit(1);
}
const OUT = process.env.SMOKE_OUT || join(tmpdir(), 'evsm-smoke');
mkdirSync(OUT, { recursive: true });

/** A 22-step Lean-VSM export to prove the single-box roll-up through the real UI. */
function vsmFixture() {
  const steps = Array.from({ length: 22 }, (_, i) => ({
    id: `s${i}`, name: i === 9 ? 'Heat Treat' : `Op ${i + 1}`, owner: 'Cell', kind: 'shopfloor',
    vaTime: { value: i === 9 ? 30 : 4, unit: 'min' }, nvaTime: { value: 1, unit: 'min' }, ftes: 1, pctCA: 99,
    changeover: { value: 10, unit: 'min' }, uptime: 95, batchSize: 5, cadence: { value: 0, unit: 'days' },
    inbound: { kind: 'push', wip: 12, maxCap: 0, label: '' },
  }));
  const map = { title: 'Smoke Gear Stream', mode: 'manufacturing', customer: { name: 'Assy', dailyDemand: 8, shifts: 2, hoursPerShift: 8, breakMinutes: 30 }, steps, finishedGoods: { kind: 'push', wip: 10, maxCap: 0, label: 'FG' } };
  const p = join(OUT, 'smoke-gear.vsm.json');
  writeFileSync(p, JSON.stringify({ version: 1, current: map, future: null, baselineLocked: false }));
  return p;
}

const failures = [];
const check = (cond, msg) => {
  if (!cond) failures.push(msg);
  console.log(`  ${cond ? '✔' : '✖'} ${msg}`);
};

async function inViewport(page, sel) {
  const box = await page.locator(sel).boundingBox();
  const vp = page.viewportSize();
  return !!box && box.x >= 0 && box.y >= 0 && box.x + box.width <= vp.width + 0.5 && box.y + box.height <= vp.height + 0.5;
}

async function run(name, ctxOpts, expectZoom) {
  console.log(`\n▶ ${name} ${ctxOpts.viewport.width}×${ctxOpts.viewport.height}`);
  const browser = await chromium.launch();
  const ctx = await browser.newContext(ctxOpts);
  // Force the classic <input type=file> path so Playwright can drive the picker.
  await ctx.addInitScript(() => {
    delete window.showOpenFilePicker;
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`file://${FILE}`);
  await page.waitForSelector('[data-testid="node-t_runner"]');
  const vp = ctxOpts.viewport;

  // Layout: no header / page overflow, full-width canvas, canvas dominance.
  const dims = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
    header: document.querySelector('[data-testid="topbar"]').getBoundingClientRect().height,
    headerScroll: document.querySelector('[data-testid="topbar"]').scrollWidth - document.querySelector('[data-testid="topbar"]').clientWidth,
    canvas: document.querySelector('[data-testid="canvas"]').getBoundingClientRect(),
  }));
  check(dims.sw <= dims.iw, `no page / header horizontal overflow (${dims.sw} <= ${dims.iw})`);
  check(dims.header <= 49, `header stays one row (${dims.header}px)`);
  if (vp.width >= 1440) check(dims.headerScroll <= 0, `desktop header fits with no internal overflow (${dims.headerScroll}px)`);
  check(Math.abs(dims.canvas.width - vp.width) <= 1, `canvas uses 100% width with inspector closed (${dims.canvas.width}px)`);
  check(dims.canvas.height / vp.height >= 0.85, `canvas dominance >= 85% (${Math.round((dims.canvas.height / vp.height) * 100)}%)`);
  check((await page.locator('[data-testid^="drawer-"]').count()) === 0, 'analytics drawers collapsed by default');
  check((await page.textContent('[data-testid="zoom-level"]')) === expectZoom, `default zoom ${expectZoom}`);

  // Dropdowns: unclipped (fixed viewport positioning) and close on Escape / outside tap.
  for (const id of ['menu-file', 'menu-add', 'menu-templates', 'menu-clear', 'menu-conflicts']) {
    await page.locator(`[data-testid="${id}"]`).scrollIntoViewIfNeeded();
    await page.click(`[data-testid="${id}"]`);
    await page.waitForSelector(`[data-testid="${id}-panel"]`);
    check(await inViewport(page, `[data-testid="${id}-panel"]`), `${id} panel fully inside viewport`);
    await page.keyboard.press('Escape');
    check((await page.locator(`[data-testid="${id}-panel"]`).count()) === 0, `${id} closes on Escape`);
  }
  await page.click('[data-testid="menu-file"]');
  await page.mouse.click(vp.width / 2, vp.height / 2);
  check((await page.locator('[data-testid="menu-file-panel"]').count()) === 0, 'menu closes on outside tap');

  // Touch targets on coarse pointers.
  if (ctxOpts.hasTouch) {
    const h = await page.locator('[data-testid="view-slicer"] button').first().boundingBox();
    const t = await page.locator('[data-testid="toggle-exec"]').boundingBox();
    check(h.height >= 36 && t.height >= 36, `slicer & drawer toggles >= 36px touch height (${h.height}, ${t.height})`);
  }

  // Zoom + scroll preserved across Current ↔ Future ↔ Split Diff.
  await page.locator('button[aria-label="Zoom in"]').click();
  const zoomAfter = await page.textContent('[data-testid="zoom-level"]');
  await page.evaluate(() => document.querySelector('[data-testid="canvas"]').scrollTo(120, 90));
  const before = await page.evaluate(() => [document.querySelector('[data-testid="canvas"]').scrollLeft, document.querySelector('[data-testid="canvas"]').scrollTop]);
  for (const label of ['Future State', 'Split Diff', 'Current State']) {
    await page.locator('[data-testid="view-slicer"] button', { hasText: label }).click();
    const s = await page.evaluate(() => [document.querySelector('[data-testid="canvas"]').scrollLeft, document.querySelector('[data-testid="canvas"]').scrollTop]);
    check((await page.textContent('[data-testid="zoom-level"]')) === zoomAfter && s[0] === before[0] && s[1] === before[1], `${label}: zoom ${zoomAfter} & scroll (${s}) preserved`);
  }

  // Inspector: side panel on desktop, bottom sheet on mobile.
  await page.locator('[data-testid="node-n_subcomp"]').click();
  const insp = await page.locator('[data-testid="inspector"]').boundingBox();
  if (vp.width < 768) check(insp.y + insp.height >= vp.height - 1 && insp.height <= vp.height * 0.75 + 1 && insp.width >= vp.width - 1, 'inspector is a bottom sheet (<= 75vh)');
  else check(Math.round(insp.width) === 360 && insp.x + insp.width >= vp.width - 1, 'inspector is a 360px side panel');
  await page.keyboard.press('Escape');

  // Live ripple: CONWIP trolleys → supermarket starvation (Future State).
  await page.locator('[data-testid="view-slicer"] button', { hasText: 'Future State' }).click();
  check((await page.locator('[data-testid="store-s_child_runner"]').textContent()).includes('cover') && !(await page.locator('[data-testid="store-s_child_runner"]').textContent()).includes('Starvation'), 'future supermarket starts healthy');
  await page.locator('[data-testid="conwip-cw_runner"]').click();
  for (let i = 0; i < 3; i++) await page.locator('button[aria-label="Increase Trolley count (WIP cap)"]').click();
  check((await page.textContent('[data-testid="conwip-trolleys"]')) === '8', 'trolley stepper → 8');
  check((await page.locator('[data-testid="store-s_child_runner"]').textContent()).includes('Starvation Risk'), 'trolley increase ripples into ⚠️ Starvation Risk');
  await page.keyboard.press('Escape');

  // Import a 22-step .vsm.json → exactly ONE new macro box.
  const nodesBefore = await page.locator('[data-testid^="node-"]').count();
  await page.click('[data-testid="menu-add"]');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[role="menuitem"]', { hasText: 'Import Lean-VSM' }).click()]);
  await chooser.setFiles(vsmFixture());
  await page.waitForSelector('[data-testid="step-breakdown"]');
  check((await page.locator('[data-testid^="node-"]').count()) === nodesBefore + 1, 'imported 22-step stream rolls up into ONE macro box');
  check((await page.locator('[data-testid="source-badge"]').first().textContent()).includes('22 steps rolled up'), 'source badge: smoke-gear.vsm.json · 22 steps rolled up');
  check((await page.locator('[data-testid="step-breakdown"] tbody tr').count()) === 22, 'inspector shows the 22-step breakdown');
  check((await page.locator('[data-testid="btn-refresh-vsm"]').count()) === 1, 'Re-Import / Refresh button present');
  await page.keyboard.press('Escape');

  // Guides: sticky header + mobile sticky "← Back to Map" footer survive scrolling to the very bottom.
  const mobile = vp.width < 640;
  for (const [btn, probe, label] of [['btn-guide', 'guide-schematic', 'Architecture & Guide'], ['btn-kpi', 'kpi-card', 'KPI & Control Guide']]) {
    await page.locator(`[data-testid="${btn}"]`).scrollIntoViewIfNeeded();
    await page.click(`[data-testid="${btn}"]`);
    await page.locator(`[data-testid="${probe}"]`).first().waitFor();
    if (probe === 'kpi-card') check((await page.locator('[data-testid="kpi-card"]').count()) >= 20, 'KPI & Control Guide shows >= 20 cards');
    else check(await page.locator('[data-testid="guide-schematic"]').isVisible(), 'Architecture & Guide schematic opens');
    if (probe === 'guide-schematic') await page.locator('[role="tab"]', { hasText: 'Step-by-step coaching' }).click();
    await page.waitForTimeout(300); // let the open animation settle
    const scrolled = await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      d.scrollTop = d.scrollHeight;
      return { moved: d.scrollTop, top: d.getBoundingClientRect().top };
    });
    await page.waitForTimeout(100);
    const head = await page.locator('[data-testid="modal-header"]').boundingBox();
    const close = await page.locator('[data-testid="modal-close"]').boundingBox();
    check(scrolled.moved > 0 || !mobile, `${label}: long guide scrolls inside the modal (${scrolled.moved}px)`);
    check(Math.abs(head.y - Math.max(0, scrolled.top)) <= 1 && (await inViewport(page, '[data-testid="modal-close"]')), `${label}: sticky header + close stay on screen after scrolling to bottom`);
    check(close.height >= 40 && close.width >= 40, `${label}: close button >= 40px (${close.width}×${close.height})`);
    if (mobile) {
      check(await inViewport(page, '[data-testid="modal-back-footer"]'), `${label}: sticky "← Back to Map" footer visible at bottom`);
      await page.click('[data-testid="modal-back-footer"]');
    } else {
      check(!(await page.locator('[data-testid="modal-back-footer"]').isVisible()), `${label}: mobile footer hidden on desktop`);
      await page.click('[data-testid="modal-close"]');
    }
    check((await page.locator('[role="dialog"]').count()) === 0, `${label}: Back to Map returns to the map`);
  }

  // Drawers open on demand.
  for (const d of ['exec', 'stores', 'cells', 'swim']) {
    await page.locator(`[data-testid="toggle-${d}"]`).scrollIntoViewIfNeeded();
    await page.click(`[data-testid="toggle-${d}"]`);
    check(await page.locator(`[data-testid="drawer-${d}"]`).isVisible(), `drawer ${d} opens`);
  }
  await page.click('[data-testid="toggle-swim"]');

  await page.screenshot({ path: join(OUT, `${name}.png`) });
  check(errors.length === 0, `zero console errors${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  await browser.close();
}

await run('mobile', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, '65%');
await run('desktop', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, '90%');

console.log(`\nScreenshots: ${OUT}`);
if (failures.length) {
  console.error(`\n✖ Smoke test failed (${failures.length}):\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log('\n✔ Smoke test passed on mobile 390×844 and desktop 1440×900 (file://).');
