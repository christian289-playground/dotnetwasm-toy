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
  const cards = await page.locator('.gallery article').evaluateAll(articles => articles.map(card => {
    const link = card.querySelector('.launch');
    return { url: link?.href, image: card.querySelector('img')?.naturalWidth, title: link?.textContent };
  }));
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

  // A tooltip must not take the click or linger after navigating away.
  const notes = page.locator('nav a[href="#notes"]');
  await notes.hover();
  const hint = async link => {
    await Promise.all(link.getAnimations({ subtree: true }).map(a => a.finished));
    const style = getComputedStyle(link, '::after');
    return style.opacity === '1' && style.visibility === 'visible' ? style.content : 'none';
  };
  assert.match(await notes.evaluate(hint), /[가-힣]/, '링크에 마우스를 올려도 설명이 없습니다.');
  await notes.click();
  assert.ok(await page.locator(':target').evaluate(target => {
    const rect = target.getBoundingClientRect();
    return rect.top >= 0 && rect.top < innerHeight;
  }), '설명을 표시한 상태에서 개발 노트로 이동하지 못했습니다.');
  assert.equal(await notes.evaluate(hint), 'none', '이동한 뒤에도 이전 링크 설명이 남았습니다.');
  await page.locator('.back').click();

  for (const width of [390, 768, 1366]) {
    await page.setViewportSize({ width, height: 820 });
    const launch = page.locator('.gallery .launch').first();
    await launch.hover();
    assert.match(await launch.evaluate(hint), /[가-힣]/, `${width}px 실험 카드 설명 누락`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px 가로 넘침`);
    const clipped = await page.locator('.gallery h3').evaluateAll(titles => titles
      .filter(title => title.scrollWidth > title.clientWidth)
      .map(title => title.textContent));
    assert.deepEqual(clipped, [], `${width}px 카드 제목 잘림`);
    const blocked = await page.locator('.gallery img, .gallery .wiki, .gallery p a').evaluateAll(elements =>
      elements.flatMap(el => {
        el.scrollIntoView({ block: 'center' });
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('a');
        const expected = el.matches('img') ? el.closest('article').querySelector('.launch') : el;
        return hit === expected ? [] : [expected.href];
      }));
    assert.deepEqual(blocked, [], `${width}px 실험 실행 또는 용어 링크 가림`);
    console.log(`✓ ${width}px 화면`);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  local?.server.close();
}
