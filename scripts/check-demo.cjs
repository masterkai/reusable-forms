const { chromium } = require('playwright-core'),
  http = require('node:http'),
  fs = require('node:fs'),
  assert = require('node:assert/strict');
const server = http.createServer((req, res) => {
  const file = 'dist/reusable-forms/browser/' + (req.url === '/' ? 'index.html' : req.url.slice(1));
  if (!/^\/(?:[\w-]+\.(?:js|css|ico))?$/.test(req.url) || !fs.existsSync(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader(
    'Content-Type',
    file.endsWith('js')
      ? 'application/javascript'
      : file.endsWith('css')
        ? 'text/css'
        : 'text/html;charset=utf-8',
  );
  fs.createReadStream(file).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await b.newPage();
    page.setDefaultTimeout(8000);
    page.setDefaultNavigationTimeout(10000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    const key = (k) => page.keyboard.press(k);
    const btn = (name) => page.getByRole('button', { name, exact: true }).first();
    const focus = () =>
      page.evaluate(
        () => document.activeElement.getAttribute('aria-label') || document.activeElement.tagName,
      );
    const width = async () => {
      const result = await page.evaluate(() => [
        innerWidth,
        document.documentElement.scrollWidth,
        ...[...document.querySelectorAll('app-ultimate-form')]
          .filter((f) => f.getBoundingClientRect().width)
          .map((f) => f.scrollWidth - f.clientWidth),
      ]);
      console.log(result);
      assert.equal(result[0], result[1]);
      assert(result.slice(2).every((w) => w < 2));
    };
    for (const w of [390, 768, 1440]) {
      await page.setViewportSize({ width: w, height: 950 });
      await page.goto('http://127.0.0.1:' + server.address().port);
      await page.locator('input').first().waitFor();
      await key('Tab');
      await key('Tab');
      await key('Tab');
      assert.equal(await focus(), 'name');
      await key('Enter');
      assert.equal(await focus(), 'name');
      await width();
      await key('Tab');
      await key('Space');
      await key('ArrowRight');
      assert.equal(await page.locator('input[type=radio]:checked').count(), 1);
      await key('Tab');
      await key('Space');
      assert.equal(await page.locator('input[type=checkbox]:checked').count(), 1);
      await key('Shift+Tab');
      assert.equal(await page.locator('input[type=radio]:focus').count(), 1);
      await btn('活動編輯').click();
      await page.locator('mat-select').first().waitFor();
      await width();
      if (process.argv.includes('--screenshots') && w !== 768)
        await page.screenshot({ path: 'docs/activity-' + w + '.png', fullPage: true });
      await page.locator('mat-select').focus();
      await key('Enter');
      await page.getByRole('option').first().waitFor();
      await key('Escape');
      await page.getByRole('option').first().waitFor({ state: 'detached' });
      await page.locator('mat-select').click();
      await page.getByRole('option', { name: '公開報名' }).click();
      await btn('下一步').click();
      assert.equal(await focus(), '報名網址');
      await page.locator('[aria-label="報名網址"]').fill('demo');
      await key('Enter');
      assert.equal(await focus(), '報名網址');
      await width();
      await btn('下一步').click();
      await page.locator('mat-datepicker-toggle button').first().click();
      await page.locator('mat-calendar').waitFor();
      await page.waitForFunction(
        () =>
          document.activeElement.closest('mat-calendar') &&
          document.getAnimations().every((a) => a.playState !== 'running'),
      );
      await key('Escape');
      await page.locator('mat-calendar').waitFor({ state: 'detached' });
      assert.equal(await page.locator('mat-datepicker-toggle button:focus').count(), 1);
      await page.locator('mat-datepicker-toggle button').first().click();
      await page.locator('mat-calendar').waitFor();
      await page.waitForFunction(
        () =>
          document.activeElement.closest('mat-calendar') &&
          document.getAnimations().every((a) => a.playState !== 'running'),
      );
      await key('Enter');
      await page.locator('mat-calendar').waitFor({ state: 'detached' });
      const start = page.locator('input[aria-label="開始日期"]');
      assert.match(await start.inputValue(), /^\d{4}-\d{2}-\d{2}$/);
      await width();
      await page.locator('input[aria-label="結束日期"]').fill(await start.inputValue());
      await page.getByRole('button', { name: '下一步', exact: true }).last().click();
      await btn('確認儲存').click();
      await page.waitForFunction(
        () => document.activeElement.getAttribute('aria-label') === '活動名稱',
      );
      await page.locator('input[aria-label="活動名稱"]').fill('活動測試 2');
      await page.getByRole('tab', { name: /確認/ }).click();
      await btn('確認儲存').click();
      await page.getByText(/已儲存變更/).waitFor();
      console.log(w + 'px keyboard, overlays and retry passed');
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
    server.close();
  }
});
