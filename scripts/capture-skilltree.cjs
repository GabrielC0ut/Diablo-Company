// Captures the Maxroll planner skill tree embedded in the guide (reference screenshots,
// rank labels and tooltips of every node) into docs/reference/.
// Requires Playwright (not a project dependency): node scripts/capture-skilltree.cjs [guideUrl]
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const url = process.argv[2] || 'https://maxroll.gg/d4/build-guides/whirlwind-barbarian-guide';
const out = path.join(__dirname, '..', 'docs', 'reference');

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 1100 }, deviceScaleFactor: 1 })).newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(6000);
  await page.addStyleTag({ content: 'iframe,[id*=google_ads],[class*=ad-container],[id*=pw-],[class*=sticky]{display:none!important}' });
  await page.evaluate(() => [...document.querySelectorAll('[class*=SectionHeading__title]')].find(e => e.textContent.trim() === 'Skills')?.scrollIntoView());
  await page.waitForTimeout(6000);
  const panel = page.locator('[class*=skills_SkillsPanel]').first();
  await panel.scrollIntoViewIfNeeded();
  await page.waitForTimeout(3000);
  const section = page.locator('section[class*=_PlannerSection_]').filter({ has: panel }).first();
  const variant = (await section.locator('button[class*=active], button[aria-pressed=true]').first().textContent().catch(() => '')) || 'Endgame';
  await section.screenshot({ path: path.join(out, 'maxroll-skilltree-default.png') });

  const ranks = await panel.locator('[data-node-id]').evaluateAll(list => Object.fromEntries(list.filter(e => e.querySelector('.d4t-rank')).map(e => [e.dataset.nodeId, e.querySelector('.d4t-rank').textContent])));
  const ids = await panel.locator('[data-node-id]').evaluateAll(list => list.map(e => e.dataset.nodeId));
  const tooltips = {};
  for (const id of ids) {
    await page.evaluate(id => {
      const graph = document.querySelector('[class*=skills_SkillsPanel] .d4t-TreeGraph'), node = graph.querySelector('[data-node-id="' + id + '"]');
      graph.style.transform = 'translate(' + (400 - parseFloat(node.style.left) * 0.5) + 'px,' + (300 - parseFloat(node.style.top) * 0.5) + 'px) scale(0.5)';
    }, id);
    await page.waitForTimeout(60);
    await panel.locator('[data-node-id="' + id + '"] .d4t-icon').hover({ timeout: 2000, force: true }).catch(() => {});
    await page.waitForTimeout(250);
    const tip = await page.evaluate(() => { const t = document.querySelector('.d4t-GameTooltip'); return t ? { html: t.outerHTML, text: t.innerText } : null; });
    if (tip) tooltips[id] = tip;
    if (id === '396') await page.screenshot({ path: path.join(out, 'maxroll-skilltree-tooltip-skill.png') });
    if (id === '398') await page.screenshot({ path: path.join(out, 'maxroll-skilltree-tooltip-mod.png') });
    await page.mouse.move(2, 2);
  }
  // Top of the tree as the planner shows it after "Reset view", in a taller viewport.
  await page.evaluate(() => { document.querySelector('[class*=skills_SkillsPanel] [class*=skills_SkillTree__]').style.height = '1250px'; });
  await panel.locator('button[title="Reset view"]').click().catch(() => {});
  await page.waitForTimeout(1200);
  await panel.screenshot({ path: path.join(out, 'maxroll-skilltree-top.png') });
  fs.writeFileSync(path.join(out, 'maxroll-skilltree-snapshot.json'), JSON.stringify({ url, capturedAt: new Date().toISOString(), variant: variant.trim(), ranks, tooltips }, null, 1));
  console.log('Capturados ' + Object.keys(tooltips).length + ' tooltips (' + variant.trim() + ').');
  await browser.close();
})();
