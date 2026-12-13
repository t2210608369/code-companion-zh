import { diffLines } from 'diff';
import { clean, clip, guessLanguage, analyse, explain } from './analyze.js';

export const compareSample = [
  '<Process\n  from={288}\n  durationInFrames={72}\n  title="GOLDEN HOUR"\n/>',
  '<Process\n  from={250}\n  durationInFrames={100}\n  title="GOLDEN HOUR"\n/>',
];
export function compare(before, after) {
  const a = clean(before),
    b = clean(after);
  if (a === b) return { identical: true };
  const blocks = diffLines(a, b, { timeout: 800, maxEditLength: 3500 });
  if (!blocks) throw new Error('差异太多。请每次对比一个函数或一小段代码。');
  const rows = [],
    changes = [];
  let no1 = 1,
    no2 = 1,
    plus = 0,
    minus = 0;
  const lines = (x) => x.value.replace(/\n$/, '').split('\n');
  const original = analyse(a, guessLanguage(a || b)),
    updated = analyse(b, guessLanguage(b || a));
  for (let j = 0; j < blocks.length; j++) {
    const h = blocks[j];
    if (!h.removed && !h.added) {
      for (const line of lines(h)) rows.push({ a: line, b: line, n: no1++, m: no2++ });
      continue;
    }
    const from = h.removed ? lines(h) : [];
    const to = h.added ? lines(h) : blocks[j + 1]?.added ? lines(blocks[++j]) : [];
    minus += from.length;
    plus += to.length;
    for (let k = 0; k < Math.max(from.length, to.length); k++) {
      const row = {
        a: from[k],
        b: to[k],
        n: from[k] != null ? no1++ : null,
        m: to[k] != null ? no2++ : null,
        changed: true,
      };
      rows.push(row);
      const x = row.a?.trim() || '',
        y = row.b?.trim() || '';
      const found = /^(\w+)\s*=\s*\{(\d+(?:\.\d+)?)\}/;
      const m = x.match(found),
        n = y.match(found);
      let title, detail;
      if (x === y) {
        title = '空白或换行发生变化';
        detail = '文字内容相同。Python 里的缩进可能影响程序走哪条路径。';
      } else if (m && n && m[1] === n[1] && x.replace(found, '') === y.replace(found, '')) {
        const key = m[1],
          diff = +n[2] - m[2],
          by = +Math.abs(diff).toFixed(6);
        title = key + ' 从 ' + m[2] + ' 改为 ' + n[2];
        const impacts = {
          from:
            '在视频片段里，出场时间' +
            (diff > 0 ? '推迟' : '提前') +
            by +
            ' 帧。检查是否还对得上配乐。',
          durationInFrames:
            '在视频片段里，时长' +
            (diff > 0 ? '增加' : '减少') +
            by +
            ' 帧。检查结尾有没有和下一段重叠。',
          fps: '总帧数固定时，帧率越高，视频越短。',
          volume: '如果这是音量系数，请回听声音的大小。',
        };
        detail = Object.hasOwn(impacts, key)
          ? impacts[key]
          : '检查使用这个属性的地方，确认新数值是否合适。';
      } else {
        const note = y ? explain(updated, row.m - 1) : explain(original, row.n - 1);
        title = (row.a == null ? '新增' : row.b == null ? '移除' : '改写') + ' · ' + note.heading;
        detail = (row.b == null ? '原来这行的作用可能是下面这样。' : '') + note.body;
      }
      changes.push({ ...row, id: rows.length - 1, title, detail: clip(detail, 220) });
    }
  }
  return { rows, changes, plus, minus };
}
