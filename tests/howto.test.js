import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
const pages = JSON.parse(read('data/howto.json'));

test('every How to Play page has a picture, and every number in its text is filled in', () => {
  const art = read('ui/HowToArt.js'), known = /const facts = \{([^}]*)\}/.exec(read('scenes/HowToScene.js'))[1];
  for (const { show, title, lines, quip } of pages) {
    assert.ok(art.includes(`async ${show}()`), show);
    assert.ok(title.length <= 21 && quip.length <= 90, title);
    for (const [, key] of lines.join(' ').matchAll(/\{(\w+)\}/g)) assert.ok(known.includes(`${key}:`), key);
  }
});

test('How to Play does not give The Board away', () => assert.ok(!/board/i.test(JSON.stringify(pages).replace('keyboard', ''))));
