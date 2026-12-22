import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const cases = [
  ['beta-testers.html', 'beta-form', 'name', 'features'],
  ['templates-workflow-apps.html', 'template-feedback', 'starterFeedback', 'followUpConsent'],
];

export async function verifyForms(browser) {
  for (const [file, prefix, field, agreement] of cases) {
    const context = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce' });
    context.setDefaultTimeout(5000);
    const endpoint = 'https://formspree.io/f/xlgqqdok';
    const isPost = request => request.url() === endpoint && request.method() === 'POST';
    const posts = [];
    let response = 200;
    let release;
    try {
      // No HTTP request may leave the test. Only the expected form POST gets a response.
      await context.route(/^https?:\/\//, async route => {
        const request = route.request();
        if (!isPost(request)) return route.abort();
        posts.push(request);
        const status = await response;
        if (status === 'offline') return route.abort('failed');
        const headers = { 'Access-Control-Allow-Origin': '*' };
        if (status === 'html') return route.fulfill({ status: 200, headers, body: '<html></html>' });
        if (status === 'rejected') return route.fulfill({ status: 200, headers, json: { ok: false } });
        return route.fulfill({ status, json: { ok: status === 200 }, headers });
      });
      const page = await context.newPage();
      await page.goto(pathToFileURL(file).href);
      const form = page.locator('form.beta-application-form');
      const submit = form.locator('button[type="submit"]');
      const draft = form.locator(`[name="${field}"]`);
      const consent = form.locator(`[name="${agreement}"]`).first();
      const error = page.locator('#' + prefix + '-error');
      const failureMessage = page.locator('#' + prefix + '-failure');
      const edits = page.locator('#' + prefix + '-edits');
      const success = page.locator('#' + prefix + '-success');
      const focused = el => el.evaluate(node => node === document.activeElement);
      const send = async reply => {
        response = reply;
        await Promise.all([page.waitForRequest(isPost), submit.click()]);
      };

      await draft.fill('Synthetic example');
      await form.locator('[name="email"]').fill('forms@example.invalid');
      for (const select of await form.locator('select[required]').all()) {
        await select.selectOption({ index: 1 });
      }
      for (const box of await form.locator('[type="checkbox"][required]').all()) {
        await box.check();
      }
      await submit.click();
      await error.waitFor({ state: 'visible' });
      assert.equal(posts.length, 0, file + ' must enforce its specific validation rule');
      assert.ok(await focused(consent));
      assert.equal(await consent.getAttribute('aria-describedby'), prefix + '-error');
      await consent.check();
      assert.ok(await error.isHidden());

      // An impatient second submit and edits to the draft happen before the first reply.
      await send(new Promise(resolve => { release = resolve; }));
      assert.ok(await submit.isDisabled());
      assert.equal(await form.getAttribute('aria-busy'), 'true');
      await form.evaluate(node => node.requestSubmit());
      await draft.fill('Later edit');
      release(200);
      await page.getByRole('status').filter({ hasText: /edits|changes/i }).waitFor();
      assert.equal(posts.length, 1, file + ' duplicate submission');
      assert.ok(await success.isHidden());
      assert.ok(await focused(draft));
      assert.equal(await draft.inputValue(), 'Later edit');
      assert.ok(await submit.isEnabled());

      await draft.blur();
      assert.ok(await edits.isVisible());
      assert.equal(await form.getAttribute('aria-busy'), null);

      const failures = [503, 'offline', 429, 'html', 'rejected'];
      for (const failure of failures) {
        await send(failure);
        await failureMessage.waitFor({ state: 'visible' });
        if (failure === 429) assert.match(await failureMessage.innerText(), /wait/i);
        assert.ok(await edits.isHidden());
        assert.ok(await success.isHidden());
        assert.equal(await draft.inputValue(), 'Later edit');
        assert.ok(await consent.isChecked());
        assert.ok(await submit.isEnabled());
      }
      // A checkbox is also an edit, even when the text has stayed the same.
      const option = form.locator('[name="features"], [name="paidFeatures"]').nth(1);
      await send(new Promise(resolve => { release = resolve; }));
      await option.check();
      release(200);
      await edits.waitFor({ state: 'visible' });
      assert.ok(await option.isChecked());
      assert.equal(await draft.inputValue(), 'Later edit');

      await send(200);
      await success.waitFor({ state: 'visible' });
      assert.equal(posts.length, 3 + failures.length, file + ' unexpected automatic retry');
      assert.ok(await focused(success));
      assert.ok(await failureMessage.isHidden());
      assert.ok(await error.isHidden());
      assert.equal(await draft.inputValue(), '');
      assert.ok(!await consent.isChecked());
      await draft.fill('Another draft');
      assert.ok(await success.isHidden(), file + ' stale confirmation');
      console.log('PASS mocked form flows: ' + file);
    } finally {
      release?.(200);
      await context.close();
    }
  }
}
