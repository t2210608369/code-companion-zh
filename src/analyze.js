// This module only reads text. Lezer builds a syntax tree, never running the input.
import { arithmeticTrace } from './arithmetic.js';
import { parser as js } from '@lezer/javascript';
import { parser as py } from '@lezer/python';
import { parser as html } from '@lezer/html';
import { parser as css } from '@lezer/css';
import { parser as json } from '@lezer/json';
import { parser as java } from '@lezer/java';
import { parser as cpp } from '@lezer/cpp';
import { parser as go } from '@lezer/go';
import { parser as rust } from '@lezer/rust';
import { parser as php } from '@lezer/php';
import { highlightTree, classHighlighter } from '@lezer/highlight';

const parsers = {
  JavaScript: js.configure({ dialect: 'jsx' }),
  TypeScript: js.configure({ dialect: 'ts' }),
  TSX: js.configure({ dialect: 'jsx ts' }),
  Python: py,
  HTML: html,
  CSS: css,
  JSON: json,
  Java: java,
  'C++': cpp,
  Go: go,
  Rust: rust,
  PHP: php,
};
export const languages = Object.keys(parsers);
const extensions = {
  js: 'JavaScript',
  mjs: 'JavaScript',
  cjs: 'JavaScript',
  jsx: 'JavaScript',
  ts: 'TypeScript',
  mts: 'TypeScript',
  tsx: 'TSX',
  py: 'Python',
  pyw: 'Python',
  json: 'JSON',
  html: 'HTML',
  htm: 'HTML',
  vue: 'HTML',
  css: 'CSS',
  java: 'Java',
  go: 'Go',
  rs: 'Rust',
  c: 'C++',
  cpp: 'C++',
  h: 'C++',
  hpp: 'C++',
  php: 'PHP',
};
export const accepts = Object.keys(extensions)
  .map((e) => '.' + e)
  .join(',');
export const langFor = (name) => {
  const ext = name.split('.').at(-1).toLowerCase();
  return Object.hasOwn(extensions, ext) ? extensions[ext] : undefined;
};
export function guessLanguage(source, name = '') {
  if (langFor(name)) return langFor(name);
  const s = source.trim().slice(0, 9000);
  if (/(^<\?php|^<\?=)/i.test(s)) return 'PHP';
  if (/^\s*class\s+\w+\s*:/m.test(s)) return 'Python';
  if (
    /^\s*(?:async\s+)?(?:def\s+\w+\(|from\s+\w+.*\simport |print\(|elif |except\b|if\s+.*:\s*$)|^import [\w., ]+$|^#(?!include|define)/m.test(
      s,
    )
  )
    return 'Python';
  if (/^\s*(?:package main|func \w+\()/m.test(s)) return 'Go';
  if (/^\s*(?:#include|using namespace std;)|\bstd::/m.test(s)) return 'C++';
  if (/^\s*(?:pub\s+)?fn\s|println!|let mut /m.test(s)) return 'Rust';
  if (/\bpublic (?:static |final )?(class|void)|System\.out\.print/.test(s)) return 'Java';
  if (
    /(^<([A-Z]\w+|>))|<[A-Za-z]+[^>]*\b(?:className|style|from|durationInFrames)=\{|(?:const|return|import)\s.*[\s\S]*<[A-Za-z]+[\s/>]/.test(
      s,
    )
  )
    return 'TSX';
  if (/^<(!doctype|[a-z/]|!--)/i.test(s)) return 'HTML';
  if (
    /^(?:font-size|font-weight|padding|background-color|margin|display|border-radius)\s*:[^;]+;/.test(s)
  )
    return 'CSS';
  if (/^[.#:@a-zA-Z*][^{}=]*\{\s*[a-z-]+\s*:\s*[^}]+[;}]/.test(s)) return 'CSS';
  if (/^[\[{]/.test(s)) {
    try {
      JSON.parse(s);
      return 'JSON';
    } catch {}
  }
  if (/\b(?:interface|enum|type)\s+[A-Z]|:\s*(?:string|boolean|number)\b|:\s*React\./.test(s))
    return 'TypeScript';
  return 'JavaScript';
}
export const clean = (s) => s.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
export const clip = (s, n = 58) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
export const limits = { chars: 300000, lines: 5000, maxLine: 6000, total: 2400000, files: 60 };
export function validate(s) {
  if (!s.trim()) return '这里还没有代码，请先粘贴或打开文件。';
  if (s.includes('\0')) return '这个文件不像普通文本，请选择源代码文件。';
  if (s.length > limits.chars || s.split('\n').length > limits.lines)
    return '文件有点长。请只粘贴你想弄懂的部分，每次最多 5000 行、30 万个字符。';
  if (s.split('\n').some((l) => l.length > limits.maxLine))
    return '代码里有特别长的一行。请使用未压缩的源文件，单行不超过 6000 个字符。';
  return '';
}
export function analyse(raw, language) {
  const source = clean(raw),
    lines = source.split('\n');
  const offsets = [0],
    styles = lines.map(() => []),
    kinds = lines.map(() => []),
    issues = new Set(),
    names = lines.map(() => new Set()),
    defs = new Map(),
    uses = new Map(),
    outline = [];
  for (let i = 0; i < lines.length; i++) offsets.push(offsets[i] + lines[i].length + 1);
  function pos(v) {
    let l = 0,
      r = lines.length;
    while (r - l > 1) {
      const m = (l + r) >> 1;
      if (offsets[m] <= v) l = m;
      else r = m;
    }
    return l;
  }
  let parsed = false,
    trace = [];
  const parser = parsers[language];
  if (parser)
    try {
      const tree = parser.parse(source);
      highlightTree(tree, classHighlighter, (a, b, cl) => {
        const end = pos(b);
        for (let i = pos(a); i <= end; i++) {
          const l = Math.max(0, a - offsets[i]),
            r = Math.min(lines[i].length, b - offsets[i]);
          if (r > l) styles[i].push({ l, r, cl });
        }
      });
      tree.iterate({
        enter(n) {
          const i = pos(n.from),
            kind = n.name;
          if (n.type.isError) issues.add(i);
          if (kinds[i].length < 50) kinds[i].push(kind);
          if (
            !/^(?:VariableName|VariableDefinition|TypeName|TypeDefinition|DefName|Identifier|PropertyName|JSXIdentifier|TagName|FieldName|AttributeName|Name|ClassName|PropertyDefinition|BaseVariableName)$/.test(
              kind,
            )
          )
            return;
          const text = source.slice(n.from, n.to);
          if (!text || text.length > 90) return;
          const parent = n.node.parent;
          const definition =
            /^(VariableDefinition|TypeDefinition|DefName)$/.test(kind) ||
            (parent &&
              /^(FunctionDefinition|ClassDefinition|AssignStatement|ParamList|FunctionDeclaration|MethodDeclaration|VariableDeclarator|ClassDeclaration|Parameter|TypedParam|FunctionItem|LetDeclaration)$/.test(
                parent.name,
              ) &&
              (parent.name === 'ParamList' || parent.getChild(kind)?.from === n.from));
          names[i].add(text);
          if (definition && !defs.has(text)) defs.set(text, i);
          if (!uses.has(text)) uses.set(text, []);
          const rows = uses.get(text);
          if (rows.at(-1) !== i) rows.push(i);
        },
      });
      if (!issues.size) trace = arithmeticTrace(tree, source, language, pos);
      parsed = true;
    } catch {
      /* Incomplete fragments can still be read as plain text. */
    }
  lines.forEach((line, i) => {
    const s = line.trim();
    const mark = s.match(
      /^(?:(?:public|private|static|export|default|async|pub)\s+)*(?:(?:function\*?|def|class|func|fn|interface|type|enum)\s+([\w$]+)|(?:const|let|var)\s+([\w$]+).{0,90}(?:=>|=\s*function))/,
    );
    if (mark && !/^(?:\/\/|#)/.test(s)) outline.push({ name: mark[1] || mark[2], i });
  });
  return {
    source,
    lines,
    language,
    offsets,
    styles,
    kinds,
    issues,
    defs,
    names,
    uses,
    outline,
    parsed,
    trace,
  };
}
const compact = (s, n = 56) => clip(s.trim().replace(/;$/, '').replace(/\s+/g, ' '), n);
const wrap = (s) => '「' + compact(s) + '」';
export const fmt = (n) => (Number.isFinite(n) ? String(Math.round(n * 1000) / 1000) : '—');
const attributes = {
  from: ['从第几帧开始', '这个数字是相对于外层片段的起点。把它调大，内容就会晚一些出现。', '帧'],
  durationInFrames: [
    '这段内容持续多少帧',
    '用帧数除以每秒播放的帧数，就得到秒数。改长度时也要看下一段何时开始。',
    '帧',
  ],
  fps: ['一秒钟播放多少张画面', '帧数不变时，每秒播放的画面越多，视频结束得就越快。', '帧率'],
  volume: ['声音有多响', '在 Remotion 的音轨中，0 表示静音，1 表示原始音量。', '属性'],
  title: [
    '给组件传入标题',
    '它把一段文字交给组件。自定义组件如何展示这段文字，取决于组件内部怎样使用 title。',
    '属性',
  ],
  line: [
    '传入说明文字',
    '在这个字幕组件里，它会显示在主标题下方。换成别的组件时需要查看定义。',
    '属性',
  ],
  name: [
    '给这一项取一个名字',
    '在视频编辑器里通常用于定位片段。画面上是否显示这个名字取决于具体组件。',
    '属性',
  ],
  src: ['指定要读取的资源', '这可能是图片、音频或视频的地址。换文件时检查路径和后缀。', '路径'],
  width: ['设置宽度', '横向所占的空间。视频的宽度通常以像素为单位。', '像素'],
  height: ['设置高度', '纵向所占的空间。视频的高度通常以像素为单位。', '像素'],
  color: ['设置文字的颜色', '颜色值会作用于文字，也可能被内层元素继承。', '样式'],
  backgroundColor: ['设置背景色', '色块会铺在元素内容的背后。', '样式'],
  fontSize: ['设置文字大小', '在 React 行内样式中，普通数字通常以像素为单位。', '像素'],
  opacity: ['控制透明程度', '0 完全透明，1 完全不透明。这一层里的内容也会一起变化。', '样式'],
  onClick: ['规定点击后要做什么', '这里传入的函数会在用户点击时被调用。', '事件'],
  value: ['提供当前值', '如果这是输入框，通常由这个值决定它显示什么。', '属性'],
  className: ['指定样式名称', '去 CSS 里找同名的类，看看它控制了什么外观。', '样式'],
  style: ['开始设置外观', '这里收集颜色、字号、位置等设置。', '样式'],
};
const cssNames = {
  color: '文字颜色',
  background: '背景',
  'background-color': '背景色',
  'font-size': '字号',
  'line-height': '行高',
  display: '排列方式',
  flex: '弹性空间',
  'justify-content': '主轴对齐方式',
  'align-items': '交叉轴对齐方式',
  padding: '内容到边框的距离',
  margin: '元素外侧的间距',
  gap: '相邻项目之间的距离',
  width: '宽度',
  height: '高度',
  position: '定位方式',
  opacity: '不透明程度',
  'border-radius': '圆角大小',
  border: '边框',
  'font-weight': '字的粗细',
  transform: '移动、缩放或旋转',
  'box-shadow': '阴影',
  overflow: '内容超出时怎么显示',
};
const methods = {
  map: ['逐项转换', '对每一项做同一种处理，收集成一个新数组。'],
  filter: ['保留符合条件的项目', '条件为真的项目会进入新数组。'],
  reduce: ['把多项合成一个结果', '每次把上一步的结果传给下一步，常用来求和。'],
  forEach: ['逐个处理项目', '按顺序对每一项调用函数，重点是执行操作。'],
  push: ['把内容放到末尾', '原数组会变长，返回值是新的长度。'],
  append: ['把内容添到末尾', '这个列表本身会被修改。'],
  slice: ['取出其中一段', '起始位置算在内，结束位置不算。原来的内容保留。'],
  split: ['按指定位置拆开文字', '分隔符把一段文字切成多段。'],
  join: ['把多段文字连起来', '连接符会出现在相邻项目之间。'],
  addEventListener: ['等待一个事件', '指定事件发生时，浏览器会运行这里交给它的函数。'],
  querySelector: ['寻找页面里的元素', '浏览器从文档里找第一个匹配项，找不到会得到 null。'],
  getElementById: ['按编号寻找元素', 'id 需要与页面元素上的标识一致。'],
  stringify: ['把数据转换成文字', '常用来把对象打包成可传输的 JSON 文本。'],
  parse: ['解析文本', '转换的具体规则要看调用的是哪个对象的 parse 方法。'],
  then: ['安排成功后的下一步', '前面的异步操作完成后，结果会交给这里的函数。'],
};
const operatorName = {
  '+': '相加或拼接文字',
  '-': '相减',
  '*': '相乘',
  '/': '相除',
  '%': '取余数',
  '**': '求幂',
  '>': '大于',
  '<': '小于',
  '>=': '大于或等于',
  '<=': '小于或等于',
  '===': '严格相等',
  '==': '是否相等',
  '!=': '是否不同',
  '!==': '是否严格不相等',
};
function describe(x) {
  const s = compact(x, 120);
  let m;
  if (/^(['"]).*\1$/.test(s)) return '一段文字 ' + wrap(s);
  if (/^-?\d+(?:\.\d+)?$/.test(s)) return '数字 ' + s;
  if (/^(true|True|false|False)$/.test(s)) return /t/i.test(s) ? '布尔值「真」' : '布尔值「假」';
  if (/^(null|None|undefined)$/.test(s)) return '空值 ' + s;
  if (/^await\s+/.test(s)) return '等 ' + wrap(s.slice(6)) + ' 完成后得到的值';
  if (/^\[/.test(s)) return '一个列表，项目放在方括号里';
  if (/^\{/.test(s)) return '一组按名字保存的值';
  if ((m = s.match(/^([\w.$]+)\.(\w+)\(/))) {
    if (Object.hasOwn(methods, m[2])) return '对 ' + m[1] + ' ' + methods[m[2]][0] + '的结果';
  }
  if ((m = s.match(/^([\w$.]+)\s*\(/))) return '调用 ' + m[1] + ' 后得到的结果';
  if ((m = s.match(/^([\w$.]+)\s*(===|!==|==|!=|>=|<=|\*\*|[+\-*/%<>])\s*([\w$.]+)$/)))
    return m[1] + ' 和 ' + m[3] + ' 做「' + operatorName[m[2]] + '」运算后的结果';
  return '表达式 ' + wrap(s) + ' 的结果';
}
function context(a, i) {
  const key = a.kinds[i];
  if (key.includes('JSXAttribute')) return '组件属性';
  if (a.language === 'Python' && /^\s+/.test(a.lines[i])) return '缩进代码';
  return '';
}

export function explain(a, i) {
  const s = a.lines[i].trim(),
    lang = a.language,
    kind = a.kinds[i],
    tags = context(a, i);
  const answer = (heading, body, terms = [], tryIt = '', uncertain = false) => ({
    heading,
    body,
    terms,
    tryIt,
    uncertain,
  });
  const r = (re) => s.match(re);
  let m;
  if (!s) return answer('这是一个空行', '作者在两段代码之间留了空隙，方便阅读。可以看上一行和下一行。');
  if (
    /^(?:\/\/|\/\*|<!--|#\s)/.test(s) ||
    kind.some((n) => n.endsWith('Comment') && a.styles[i].at(0)?.cl.includes('comment')) ||
    (lang === 'Python' && s[0] === '#')
  )
    return answer(
      '这是写给人看的说明',
      '注释通常不会作为指令执行。它描述的是作者的意图，实际效果还要看附近的代码。',
      ['注释'],
    );
  if (/^[\s{}()[\],;>]+$/.test(s) || s === '/>')
    return answer(
      s === '/>' ? '这个组件的设置到这里结束' : '这一行标出代码的边界',
      s === '/>'
        ? '往上找到以 < 开头的组件名，中间几行都是交给它的设置。'
        : '成对的括号把相关内容放在一起。单独删掉其中一边，程序通常就读不懂这里了。',
      ['括号'],
    );
  if (
    (lang === 'JSON' || lang === 'JavaScript' || lang === 'TSX') &&
    (m = r(/^"([^"]+)"\s*:\s*(.+?)(?:,)?$/))
  ) {
    return answer(
      '设置 ' + clip(m[1], 38),
      '这个字段保存' + describe(m[2]) + '。它实际控制什么，要看读取这个名字的代码。',
      ['对象', 'JSON'],
      '在项目里搜索 ' + clip(m[1], 24) + '，找出谁在用它。',
    );
  }
  if (lang === 'CSS' || (kind.includes('Declaration') && s.includes(':'))) {
    if ((m = r(/^([\w-]+)\s*:\s*([^;}]+)/)))
      return answer(
        '设置' + (Object.hasOwn(cssNames, m[1]) ? cssNames[m[1]] : '样式 ' + m[1]),
        '把 ' + m[1] + ' 设成 ' + wrap(m[2]) + '。它对当前选择器匹配的元素生效。',
        ['样式', '像素'],
        '先找到左花括号前面的选择器，确认哪些元素会受到影响。',
      );
    if (s.includes('{'))
      return answer(
        '挑出要改变外观的元素',
        '选择器 ' + wrap(s.split('{')[0]) + ' 决定下面的样式应用在哪里。',
        ['样式'],
      );
  }
  if (
    (m = r(
      /^(?:from\s+([.\w]+)\s+import\s+(.+)|import\s+(.+)|(?:const|let)\s+(.+?)\s*=\s*require\((.+)\))/,
    ))
  ) {
    const file = m[1] || m[5] || s.match(/\bfrom\s+['"]([^'"]+)['"]/)?.[1] || m[3]?.split(' as ')[0];
    return answer(
      '引入别处写好的代码',
      file === '{'
        ? '这一行开始列出要导入的名字。继续往下找 from，它后面是来源。'
        : '这里从 ' + wrap(file || s) + ' 引入工具，后面的代码可以使用这些名字。',
      ['导入', '模块', '路径'],
      '点下面的名字，看看在本文件哪些位置用到了它。',
    );
  }
  if (s.startsWith('export default ') && !s.includes('function'))
    return answer('让其他文件能使用它', '把 ' + wrap(s.slice(15)) + ' 作为这个文件默认提供的内容。', [
      '导出',
      '模块',
    ]);
  if (
    (m = r(
      /^(?:(?:export|public|private|default|async|static|pub|protected|final)\s+)*(?:function\s*\*?|def|func|fn|(?:void|int|double|String|boolean))\s*([\w$]+)\s*\(([^)]*)/,
    )) ||
    (m = r(
      /^(?:export\s+)?(?:const|let|var)\s+([\w$]+)(?:\s*:[^=]+)?\s*=\s*(?:async\s*)?(?:\(([^()]*)\)|([\w$]+))\s*=>/,
    ))
  ) {
    const params = (m[2] ?? m[3])?.trim();
    return answer(
      '定义' + (/^[A-Z]/.test(m[1]) && /JS|Script|TSX/.test(lang) ? '组件或函数 ' : '函数 ') + m[1],
      (params ? '调用时可以传入 ' + wrap(params) + '。' : '括号里没写输入参数。') +
        '这里先写好做法，调用时才执行函数体。',
      ['函数', '参数', '返回值'],
      '从函数名找到一次调用，再顺着 return 看它交回了什么。',
    );
  }
  if ((m = r(/^(?:export\s+)?(?:class|interface|type|struct|enum)\s+([\w$]+)/))) {
    const cl = /\bclass\b/.test(s);
    return answer(
      (cl ? '定义一个类 ' : '描述数据的结构 ') + m[1],
      cl
        ? '这里定义一类对象共有的数据和行为。'
        : '这里描述哪些名称或类型可以出现在数据里。具体取值看使用处。',
      ['类型', '对象'],
    );
  }
  if (/^(?:return|yield)\b/.test(s)) {
    const y = s.startsWith('yield'),
      value = s
        .slice(y ? 5 : 6)
        .trim()
        .replace(/;$/, '');
    return answer(
      y ? '交出一个结果，稍后可以继续' : '把结果交回调用的地方',
      value === '(' || /^</.test(value)
        ? '接下来的标签描述这个组件要显示的内容。'
        : value
          ? '这里交回' + describe(value) + '。' + (y ? '' : '本次函数调用在这里结束。')
          : '这里没有写具体的返回内容，本次调用到此结束。',
      ['返回值', '函数'],
      '往上找离这行最近的函数定义，再找谁调用了它。',
    );
  }
  if ((m = r(/^(?:if|else\s+if|elif|while)\b\s*\(?(.+?)\)?\s*[:{]?\s*$/))) {
    return answer(
      s.startsWith('while') ? '条件满足时重复执行' : '先判断条件，再决定是否执行',
      '这里要检查 ' + wrap(m[1]) + '。如果条件为真，就进入对应的代码块。',
      ['条件', '布尔值'],
      '分别想一个条件成立和不成立的例子，看它们会走到哪一行。',
    );
  }
  if (/^else\b/.test(s))
    return answer(
      '前面的条件都不成立时走这里',
      'else 提供另一条路径。回头看对应的 if，找出哪些情况会走到这里。',
      ['条件'],
    );
  if ((m = r(/^for\s*\(?\s*(?:const |let |var )?([\w$]+)\s+(?:in|of)\s+(.+?)(?:\s*\)?\s*[:{])?$/)))
    return answer(
      '依次取出每一项',
      '从 ' + wrap(m[2]) + ' 反复取值，每次暂时叫它 ' + m[1] + '，再执行循环里的代码。',
      ['循环', '变量'],
    );
  if (/^(?:for|do|loop)\b/.test(s))
    return answer('让同一段代码执行多次', '找到重复的内容和停止的条件。可以先按顺序演算前两次。', [
      '循环',
      '条件',
    ]);
  if (/^(break|continue)\b/.test(s))
    return answer(
      s.startsWith('break') ? '提前离开循环或分支' : '跳过这次循环剩下的部分',
      s.startsWith('break') ? '程序会离开当前循环或 switch。' : '程序会去检查是否开始下一轮。',
      ['循环'],
    );
  if (/^(?:try|catch|except|finally|throw|raise)\b/.test(s))
    return answer(
      '处理执行时可能遇到的问题',
      /^try/.test(s)
        ? '先尝试执行接下来的步骤。如果出现错误，可能由后续 catch 或 except 处理。'
        : /^finally/.test(s)
          ? '无论前面是否出错，离开这段逻辑时通常都要执行这里的收尾工作。'
          : /^(throw|raise)/.test(s)
            ? '主动报告异常。继续向上找谁会接住这个错误。'
            : '当前面的操作发生匹配的错误时，程序会走到这里。',
      ['异常'],
    );
  if (
    (m = r(
      /^(?:console\.(?:log|info|warn|error)|print|fmt\.Println|System\.out\.println|printf)\((.*)\)\s*;?$/,
    ))
  ) {
    return answer(
      '在控制台输出内容',
      m[1]
        ? '输出 ' + wrap(m[1]) + '，方便运行程序的人查看结果。它通常不会显示在网页正文里。'
        : '输出一个空行。',
      ['控制台', '函数'],
      '先猜输出是什么，再对照运行结果。',
    );
  }
  if ((m = r(/^(?:const|let|var)\s+\[([^,]+),\s*([^\]]+)\]\s*=\s*(?:React\.)?useState\((.*)\)/)))
    return answer(
      '让页面记住一个值',
      m[1] +
        ' 是现在的值，起始值为 ' +
        wrap(m[3]) +
        '。调用 ' +
        m[2] +
        ' 可以申请更新它，页面会重新显示。',
      ['状态', '函数'],
    );
  if (
    (m = r(/^([\w$]+)\s*([=:])\s*(.+?)\s*,?$/)) &&
    (kind.includes('JSXAttribute') ||
      tags === '组件属性' ||
      s.includes('={') ||
      m[2] === ':' ||
      (lang === 'TSX' && /^\w+=["']/.test(s))) &&
    Object.hasOwn(attributes, m[1]) &&
    lang !== 'Python' &&
    lang !== 'JSON'
  ) {
    const [h, b, t] = attributes[m[1]];
    return answer(
      h,
      m[1] + ' 目前填的是 ' + wrap(m[3]) + '。' + b,
      [t, '组件'],
      '先确认外层标签是哪一个，再决定是否调整这个值。',
    );
  }
  if ((m = r(/^<\/([\w.:-]+)>/)))
    return answer(
      '这里结束 ' + m[1] + ' 这一层',
      '找到上面同名的开始标签，它们之间是这一层包含的内容。',
      ['标签'],
    );
  if ((m = r(/^<([\w.:-]+)/))) {
    const tag = m[1];
    const tags = {
      div: '把一组内容放在一起',
      a: '放入一个链接',
      button: '放入一个按钮',
      input: '放入输入框',
      img: '展示图片',
      p: '放一段正文',
      span: '包裹一小段内容',
      h1: '显示主标题',
      form: '收集用户填写的内容',
      script: '放入或引用脚本',
      style: '填写页面样式',
    };
    if (/^[A-Z]/.test(tag))
      return answer(
        '使用 ' + tag + ' 组件',
        '这是一个可以重复使用的界面或视频部件。接下来的属性决定这次传给它什么内容。',
        ['组件', '属性'],
        '找到 ' + tag + ' 的定义，看看它读取了哪些属性。',
      );
    return answer(
      Object.hasOwn(tags, tag) ? tags[tag] : '开始一个 ' + tag + ' 元素',
      '尖括号里的 ' + tag + ' 决定页面元素的种类。元素上的属性提供更多设置。',
      ['标签', '属性'],
    );
  }
  if (
    (m = r(
      /^(?:(?:export|final|public|private|static)\s+)*(?:(const|let|var|int|float|double|String|boolean|auto)\s+)?([\w$]+(?:\.[\w$]+)*)(?:\s*:\s*[\w.<>\[\]| ]+)?\s*(\+=|-=|\*=|\/=|:=|=(?!=|>))\s*(.+?);?$/,
    ))
  ) {
    const [, type, name, op, raw] = m;
    if (!type && lang === 'TSX' && kind.includes('JSXAttribute'))
      return answer(
        '传入属性 ' + name,
        '这里把 ' + wrap(raw) + ' 交给组件，属性名是 ' + name + '。效果由组件内部的代码决定。',
        ['属性', '组件'],
      );
    if (op.length === 2 && op !== ':=')
      return answer(
        '更新 ' + name,
        '把 ' +
          name +
          ' 之前的值和 ' +
          wrap(raw) +
          ' 进行「' +
          operatorName[op[0]] +
          '」运算，再把结果存回 ' +
          name +
          '。',
        ['赋值', '变量'],
      );
    const suffix =
      type === 'const'
        ? 'const 表示后面不能再给这个名字重新赋值。'
        : type === 'let'
          ? 'let 允许后面重新赋值。'
          : '';
    const fetch = /\bfetch\s*\(/.test(raw) ? '这一步还会发起网络请求，注意地址和发出的数据。' : '';
    return answer(
      (type ? '定义 ' : '给 ') + clip(name, 42) + (type ? '' : ' 赋值'),
      '先看等号右边，得到' + describe(raw) + '。再把它记作 ' + clip(name, 60) + '。' + suffix + fetch,
      ['变量', '赋值', type === 'const' ? '常量' : fetch ? '请求' : '表达式'],
      '找到后面使用 ' + clip(name, 24) + ' 的行，想想修改这个值会影响哪一步。',
    );
  }
  if ((m = r(/(?:^|\.)(\w+)\s*\(/)) && Object.hasOwn(methods, m[1])) {
    const [h, b] = methods[m[1]];
    return answer(
      h,
      m[1] + ' 的常见作用是' + b,
      ['方法', '函数'],
      '确认点号左边是什么类型的数据。',
      true,
    );
  }
  if (/^(?:await\s+)?fetch\s*\(/.test(s))
    return answer(
      '向指定地址发出请求',
      'fetch 会向指定地址请求资源。继续查看成功时怎样处理响应，以及出错时有没有提示。',
      ['请求', '异步'],
    );
  if ((m = r(/^(?:await\s+)?([\w$.]+)\s*\((.*)/))) {
    const call = m[1].split('.').at(-1),
      at = a.defs.get(call);
    return answer(
      '调用 ' + clip(m[1], 42),
      '括号里是交给它的输入。' +
        (at !== undefined
          ? '在第 ' + (at + 1) + ' 行找到同名定义，可以先跳过去看看。'
          : '这段代码没有给出它的完整做法，需要结合定义来判断。'),
      ['函数', '参数'],
      '看看结果被保存到哪里，或是否改变了别的内容。',
      at === undefined,
    );
  }
  if ((m = r(/^([\w$-]+)\s*:\s*(.+)/)))
    return answer(
      '设置 ' + m[1] + ' 这一项',
      '这里写入 ' + wrap(m[2].replace(/,$/, '')) + '。它的确切用途要结合外层对象来判断。',
      ['对象', '属性'],
      '向上找最近的对象名称。',
      true,
    );
  if (lang === 'TSX' && a.styles[i].length === 0 && /^[A-Za-z\u4e00-\u9fff]/.test(s))
    return answer(
      '这可能是画面上的文字',
      '看看它是否夹在一对标签中间。若是，它通常就是组件显示的文字。',
      ['标签', '组件'],
      '在预览中找这段文字。',
      true,
    );
  return answer(
    '这行需要连着上下文读',
    '单独这一行还不足以判断实际效果。先看上一行有没有没写完的括号，再找附近的函数名或标签名。',
    [],
    '选一个名字跟到它出现的地方，或把附近几行交给 AI 解释。',
    true,
  );
}

// Keep nearby context small. The visible draft is all the user can copy.
export function redact(s) {
  return s
    .replace(
      /-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?(?:-----END [^-]*PRIVATE KEY-----|$)/gi,
      '[私钥已隐藏]',
    )
    .replace(/(?:gh[pousr]_|github_pat_|sk-(?:proj-)?|AKIA|xox[baprs]-)[a-zA-Z0-9_-]{12,}/g, '[已隐藏]')
    .replace(
      /((?:password|passwd|api[_-]?key|secret|token|authorization|密码|密钥)["']?\s*[:=]\s*)(?:"[^"\n]*"|'[^'\n]*'|[^\n,;]+)/gi,
      '$1[已隐藏]',
    )
    .replace(/(Bearer\s+)\S+/gi, '$1[已隐藏]')
    .replace(/[a-z]:\\Users\\[^\s\\]+|\/(?:home|Users)\/[^/\s]+/gi, '[用户目录]');
}
