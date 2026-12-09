import { chromium, firefox } from '@playwright/test';
const [name = 'chromium', rate = '6', runs = '40'] = process.argv.slice(2);
const b = await ({ chromium, firefox })[name].launch();
const out = {};
for (let i = 0; i < Number(runs); i++) {
  const p = await b.newPage();
  if (name === 'chromium' && rate !== '1') { const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: Number(rate) }); }
  await p.goto('http://127.0.0.1:5185/contracts.html#overlay-forms');
  await p.locator('app-contracts main > *').waitFor();
  await p.getByRole('button', { name: 'Open form dialog' }).click();
  const input = p.getByRole('combobox', { name: 'Dialog framework' });
  await input.click(); await input.fill('v');
  await p.getByRole('option', { name: 'Vue' }).waitFor();
  await p.keyboard.press('Escape');
  await p.getByRole('listbox').waitFor({ state: 'hidden' });
  await input.fill('re');
  await p.getByRole('option', { name: 'React' }).waitFor();
  // Log every event the input sees around the arrow and Enter.
  await p.evaluate(() => {
    const el = document.activeElement; window.__log = [];
    for (const t of ['keydown', 'input', 'focusout', 'blur']) el.addEventListener(t, e => window.__log.push(`${t}:${e.key ?? ''}:ad=${el.getAttribute('aria-activedescendant') ?? '-'}:exp=${el.getAttribute('aria-expanded')}`), true);
    new MutationObserver(m => m.forEach(r => window.__log.push(`attr ${r.attributeName}=${el.getAttribute(r.attributeName)}`))).observe(el, { attributes: true, attributeFilter: ['aria-activedescendant', 'aria-expanded'] });
  });
  await p.keyboard.press('ArrowDown');
  let ad = null;
  try { await p.waitForFunction(() => document.activeElement?.getAttribute('aria-activedescendant'), null, { timeout: 3000 }); ad = 'ok'; } catch { ad = 'MISSING'; }
  await p.keyboard.press('Enter');
  await p.waitForTimeout(300);
  const value = await input.inputValue();
  const key = `ad=${ad} value=${value}`;
  out[key] = (out[key] ?? 0) + 1;
  if (value !== 'React') console.log('FAIL', i, JSON.stringify(await p.evaluate(() => window.__log)));
  await p.close();
}
console.log(name, rate, out); await b.close();
