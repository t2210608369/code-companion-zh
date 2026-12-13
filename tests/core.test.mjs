import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse, clean, explain, guessLanguage, redact, validate, languages } from '../src/analyze.js';
import { lessons } from '../src/lessons.js';
import { compare, compareSample } from '../src/changes.js';
import { dictionary, lookup } from '../src/lexicon.js';
import { escape } from '../src/icons.js';

test('extension outranks guesses, pasted code has sensible defaults', () => {
  for (const [s, label] of [
    ['def total(x):\n  return x', 'Python'],
    ['<Process from={5} />', 'TSX'],
    ['const x = 4;', 'JavaScript'],
    ['<button>Save</button>', 'HTML'],
    ['{"price":5}', 'JSON'],
    ['.cta {color:red;}', 'CSS'],
    ['package main\nfunc demo(){}', 'Go'],
    ['const item: string = "hi"', 'TypeScript'],
    ['class Cat:\n  pass', 'Python'],
  ])
    assert.equal(guessLanguage(s), label);
  assert.equal(guessLanguage('let x = 3', 'page.tsx'), 'TSX');
});
test('file size, pasted binary and empty inputs are handled', () => {
  assert.equal(clean('\uFEFFhi\r\nok\r'), 'hi\nok\n');
  for (const bad of [' ', '\0text', 'a'.repeat(6001), '1\n'.repeat(5000)]) assert.ok(validate(bad));
  assert.equal(validate('xy\nz'), '');
});
test('all included parsers load and can describe partial lines', () => {
  const inputs = {
    JavaScript: 'let x = 2;',
    TSX: '<View/>',
    Python: 'a = 1',
    HTML: '<b>x</b>',
    TypeScript: 'let b: number;',
    Java: 'class Sample {}',
    'C++': 'int a = 1;',
    Rust: 'fn main(){}',
    Go: 'package main',
    CSS: 'a {color: red}',
    JSON: '{"x":1}',
    PHP: '<?php echo 1; ?>',
  };
  for (const lang of languages) {
    const src = inputs[lang];
    assert.ok(src, lang);
    const model = analyse(src, lang);
    assert.equal(model.parsed, true, lang);
    assert.ok(explain(model, 0).heading);
    assert.ok(explain(analyse('(', 'JavaScript'), 0).heading);
  }
});
test('navigation uses identifiers and excludes copies inside comments', () => {
  const a = analyse('const n = 3;\n// n is ignored\nconsole.log(n);', 'JavaScript');
  assert.equal(a.defs.get('n'), 0);
  assert.deepEqual(a.uses.get('n'), [0, 2]);
  assert.match(explain(a, 1).heading, /说明/);
});
test('Python parameter and assignment locations', () => {
  const p = analyse(
    'def half(amount):\n    result = amount / 2\n    return result\nprint(half(8))',
    'Python',
  );
  assert.equal(p.defs.get('amount'), 0);
  assert.equal(p.defs.get('result'), 1);
  assert.deepEqual(p.uses.get('amount'), [0, 1]);
  assert.match(explain(p, 0).heading, /half/);
  assert.match(explain(p, 2).heading, /交回/);
  assert.equal(p.trace.length, 0);
});
test('nested arrow functions in map are not misread as the outer binding', () => {
  const d = explain(analyse('const totals = prices.map(x => x * 2);', 'JavaScript'), 0);
  assert.doesNotMatch(d.heading, /定义函数/);
  assert.match(d.body, /逐项转换/);
});
test('an unfamiliar expression yields an honest limitation', () => {
  assert.equal(explain(analyse('???', 'JavaScript'), 0).uncertain, true);
});
test('numeric trace handles references, precedence and parentheses', () => {
  const a = analyse(
    'const price = 39;\nconst count = 3;\nconst total = price * count + 6;\nconsole.log(total);',
    'JavaScript',
  );
  assert.deepEqual(
    a.trace.map((t) => t.value),
    [39, 3, 123, 123],
  );
  assert.equal(a.trace[2].formula, '39 × 3 + 6');
  assert.deepEqual(
    analyse('a = 1\nb = (a + 3) * 2\nprint(b)', 'Python').trace.map((t) => t.value),
    [1, 8, 8],
  );
});
test('arithmetic stops at an unknown, a call or a division by zero', () => {
  for (const expr of ['run()', 'rate * a', 'a / 0', 'Math.random()', '"five"', 'a + (2/3)']) {
    const t = analyse('const a = 2;\nconst b = ' + expr + ';\nconst z = 7;', 'JavaScript').trace;
    assert.deepEqual(
      t.map((r) => r.key),
      ['a'],
    );
  }
});
test('teaching examples always have one note and one control slot per row', () => {
  for (const lesson of lessons) {
    const rows = lesson.rows(lesson.init),
      notes = lesson.notes(lesson.init);
    assert.ok(lesson.quiz[1][lesson.quiz[2]]);
    assert.equal(rows.length, notes.length);
    assert.equal(rows.length, lesson.controls.length);
    assert.ok(notes.every((x) => x.body && x.heading));
    for (const c of lesson.controls.filter(Boolean)) assert.ok(Object.hasOwn(lesson.init, c.key));
  }
});
test('timing drill stays consistent with the edited value', () => {
  const l = lessons[0],
    v = { ...l.init, from: 250, len: 100 };
  assert.equal(l.rows(v)[2].trim(), 'from={250}');
  assert.match(l.notes(v)[2].heading, /10 秒/);
  assert.match(l.notes(v)[3].heading, /4 秒/);
});
test('explain two separate timing changes in a paired diff', () => {
  const d = compare(...compareSample);
  assert.equal(d.plus, 2);
  assert.equal(d.minus, 2);
  assert.match(d.changes[0].detail, /提前38 帧/);
  assert.match(d.changes[1].detail, /增加28 帧/);
});
test('additions, removals and unchanged input', () => {
  assert.ok(compare('a\r\nb', 'a\nb').identical);
  assert.equal(compare('', 'abc').plus, 1);
  assert.equal(compare('abc', '').minus, 1);
  const d = compare('one\ntwo\nthree', 'one\nthree');
  assert.equal(d.changes[0].n, 2);
  assert.equal(d.changes[0].m, null);
});
test('ordinary class constructors can be read and compared', () => {
  const model = analyse(
    'class Product {\n  constructor(name) {\n    this.name = name;\n  }\n}',
    'JavaScript',
  );
  assert.ok(explain(model, 1).heading);
  assert.ok(compare('constructor={10}', 'constructor={11}').changes[0].detail);
});
test('dictionary is searchable in English and Chinese', () => {
  assert.ok(lookup('FPS').some((x) => x.name === '帧率'));
  assert.ok(lookup('函数').some((x) => x.name === '函数'));
  assert.equal(new Set(dictionary.map((t) => t.name)).size, dictionary.length);
});
test('display escapes literal HTML and removes common secrets from drafts', () => {
  assert.equal(escape('<img src="x">'), '&lt;img src=&quot;x&quot;&gt;');
  const sample = [
    'password = "my sample value"',
    'api_key: sample_value',
    'Authorization: "Bearer sample"',
    'token = abcdefgh1234',
  ].join('\n');
  assert.doesNotMatch(redact(sample), /sample|abcdefgh/);
  assert.equal(redact('const discount = 12;'), 'const discount = 12;');
});
