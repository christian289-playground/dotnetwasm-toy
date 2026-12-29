import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';

// Test the actual project subpath, without SPA fallbacks or origin-root assets.
const local = process.argv[2] ? null : await serve();
const base = local?.url ?? process.argv[2];
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ locale: 'ko-KR' });
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('request', request => {
    const url = request.url();
    if (url.startsWith('http') && !url.startsWith(base)) errors.push(`하위 경로 이탈: ${url}`);
  });
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  const response = await page.goto(base);
  assert.equal(response.status(), 200);
  const cards = await page.locator('.gallery a').evaluateAll(links => links.map(link => ({
    url: link.href, image: link.querySelector('img')?.naturalWidth, title: link.querySelector('h3')?.textContent
  })));
  const projects = [
    'moving', 'physics', 'goldberg', 'logistics', 'ct', 'vision', 'maker', 'gripper',
    'sand', 'ray', 'chip8', 'inspector', 'playground'
  ];
  assert.equal(cards.length, projects.length, '누락 또는 중복된 실험 카드가 있습니다.');
  for (const slug of projects) {
    const card = cards.find(item => item.url === `https://christian289-playground.github.io/dotnetwasm-${slug}/`);
    assert.ok(card?.title && card.image > 0, `${slug} 링크 또는 표지 로드 실패`);
  }
  console.log(`✓ 독립 사이트 링크 및 표지 ${cards.length}개`);
  for (const width of [390, 768, 1366]) {
    await page.setViewportSize({ width, height: 820 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px 가로 넘침`);
    const clipped = await page.locator('.gallery h3').evaluateAll(titles => titles
      .filter(title => title.scrollWidth > title.clientWidth)
      .map(title => title.textContent));
    assert.deepEqual(clipped, [], `${width}px 카드 제목 잘림`);
    console.log(`✓ ${width}px 화면`);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  local?.server.close();
}
