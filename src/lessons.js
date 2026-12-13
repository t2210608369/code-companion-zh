// Each example pairs readable source text with a separate, safe simulation.
// Only the parameters below drive the simulation. Imported code never runs.
import { fmt } from './analyze.js';
const tell = (heading, body, parts, tryIt) => ({ heading, body, parts, tryIt });
const slider = (key, label, min, max, step, unit = '', hint = '') => ({
  key,
  label,
  min,
  max,
  step,
  unit,
  hint,
});
const text = (key, label) => ({ key, label, type: 'text' });
export const lessons = [
  {
    id: 'caption',
    name: '宣传片里的字幕',
    file: 'Composition.tsx',
    lang: 'TSX',
    icon: 'Clapperboard',
    subtitle: '时间、时长和文字',
    start: 2,
    init: { from: 288, len: 72, title: 'GOLDEN HOUR', line: 'A quiet evening', label: 'Sunset' },
    controls: [
      null,
      text('label', '片段名称'),
      slider('from', '起始帧', 0, 750, 1, '帧', '往右拖，字幕会更晚出现。'),
      slider('len', '持续帧数', 1, 150, 1, '帧', '越往右，字幕停留越久。'),
      text('title', '主标题'),
      text('line', '说明文字'),
      null,
    ],
    rows: (v) => [
      '<Process',
      '  name="' + v.label + '"',
      '  from={' + v.from + '}',
      '  durationInFrames={' + v.len + '}',
      '  title="' + v.title + '"',
      '  line="' + v.line + '"',
      '/>',
    ],
    notes: (v) => [
      tell(
        '放入一组字幕',
        '作者把反复出现的字幕做成了叫 Process 的组件。每次使用它，只需换掉时间和文字。',
        [
          ['<', '一个标签从这里开始'],
          ['Process', '这组字幕的名字，前面有它的定义'],
        ],
        '找找下面哪一行写着你在预览里看到的大字。',
      ),
      tell(
        '给剪辑时间线上的片段起名',
        'name 方便剪辑的人认出这一段。这个例子里，即使改了名字，观众看到的主标题也不会变。',
        [
          ['name', '给剪辑者看的片段名'],
          ['"…"', '引号里放的是文字'],
        ],
        '改完看看预览上方的片段名，再比较 title。',
      ),
      tell(
        '字幕从第 ' + fmt(v.from / 25) + ' 秒开始',
        '视频每秒播放 25 张画面，每一张叫一帧。前面先播 ' +
          v.from +
          ' 帧，轮到这组字幕出现时，就过去了 ' +
          fmt(v.from / 25) +
          ' 秒。',
        [
          ['from', '决定字幕从哪一帧开始'],
          ['{' + v.from + '}', '大括号让组件读到一个数字'],
          [v.from + ' ÷ 25', fmt(v.from / 25) + ' 秒，也就是字幕的出场时间'],
        ],
        '把起始帧改成 250，看看字幕会在第几秒出现。',
      ),
      tell(
        '字幕停留 ' + fmt(v.len / 25) + ' 秒',
        '决定字幕有多长。每秒 25 帧，现在它从 ' +
          fmt(v.from / 25) +
          ' 秒开始，到 ' +
          fmt((v.from + v.len) / 25) +
          ' 秒结束。',
        [
          ['duration', '持续多久'],
          ['in frames', '这里按帧计算'],
          [v.len + ' ÷ 25', fmt(v.len / 25) + ' 秒'],
        ],
        '试着让字幕刚好持续 4 秒。',
      ),
      tell(
        '换掉画面里的大标题',
        'title 的文字会出现在画面的左下角。这个片段还会把最后一个词染成橙色。',
        [
          ['title', '屏幕上的主标题'],
          ['"…"', '只要改引号里面的文字'],
        ],
        '输入你喜欢的片名，比较它和 name 的区别。',
      ),
      tell(
        '修改标题下面的小字',
        'line 是这一组字幕的补充说明。它和主标题使用相同的出场时间。',
        [
          ['line', '主标题下的一行文字'],
          ['""', '空字符串会让说明留空'],
        ],
        '清空这一栏，再看预览里少了什么。',
      ),
      tell(
        '这一组字幕写完了',
        '斜杠与右尖括号合在一起，告诉程序这个标签到这里结束。开始和结束之间的几行都属于同一组字幕。',
        [
          ['<Process', '开始放入一组字幕'],
          ['/>', '这个标签到此结束'],
        ],
        '试试小测验，看看自己能不能分清起点和时长。',
      ),
    ],
    quiz: [
      '希望字幕到第 8 秒才出现，每秒 25 帧。应该改哪一项？',
      ['from={200}', 'durationInFrames={200}', 'from={8}'],
      0,
      '8 × 25 = 200。from 管起点，durationInFrames 管时长。',
    ],
  },
  {
    id: 'video',
    name: '视频为什么长这样',
    file: 'Root.tsx',
    lang: 'TSX',
    icon: 'Film',
    subtitle: '分辨率、帧率和总时长',
    start: 5,
    init: { w: 1920, h: 1080, fps: 25, n: 912 },
    controls: [
      null,
      null,
      null,
      slider('w', '画面宽度', 480, 2560, 16, '像素'),
      slider('h', '画面高度', 360, 1920, 8, '像素'),
      slider('fps', '每秒帧数', 12, 60, 1, '帧'),
      slider('n', '总帧数', 30, 1800, 1, '帧'),
      null,
    ],
    rows: (v) => [
      '<Composition',
      '  id="MyFilm"',
      '  component={Promo}',
      '  width={' + v.w + '}',
      '  height={' + v.h + '}',
      '  fps={' + v.fps + '}',
      '  durationInFrames={' + v.n + '}',
      '/>',
    ],
    notes: (v) => [
      tell(
        '登记一部可以导出的视频',
        'Composition 是 Remotion 提供的视频设置入口。下面的几行一起描述这部片子。',
        [['Composition', '视频的设置清单']],
      ),
      tell('给这部片子起一个编号', '导出命令可以按这个编号找到它。这个名字不会自动出现在画面上。', [
        ['id', '用于定位的唯一名称'],
      ]),
      tell(
        '告诉程序去哪里找画面',
        'Promo 是负责组织镜头的组件。要改片中具体的字幕，需要去找这个组件。',
        [
          ['component', '用什么组件生成画面'],
          ['{Promo}', '引用名叫 Promo 的组件'],
        ],
      ),
      tell(
        '画面宽 ' + v.w + ' 像素',
        '宽度决定横向能排多少像素。预览会按比例缩小。',
        [['width', '画面横向的像素数']],
        '试试宽度小于高度时，画面会变成什么形状。',
      ),
      tell('画面高 ' + v.h + ' 像素', '高度决定纵向有多少像素。改变长宽比后还要检查原来的字幕位置。', [
        ['height', '画面纵向的像素数'],
      ]),
      tell(
        '每秒播放 ' + v.fps + ' 帧',
        '总帧数保持 ' + v.n + ' 不变时，帧率越高，这些画面就越快播完。',
        [
          ['fps', 'frames per second，每秒帧数'],
          [v.n + ' ÷ ' + v.fps, fmt(v.n / v.fps) + ' 秒'],
        ],
        '把 25 调到 50，看看总时长发生什么变化。',
      ),
      tell(
        '整部视频长 ' + fmt(v.n / v.fps) + ' 秒',
        '这里决定所有镜头能用的总时间。最后一个镜头如果超出这里，就会被截断。',
        [
          ['durationInFrames', '整片可用的帧数'],
          [v.n + ' ÷ ' + v.fps, fmt(v.n / v.fps) + ' 秒'],
        ],
      ),
      tell('视频设置结束', '这个标签没有需要继续嵌套的内容，所以用 /> 收尾。', [['/>', '结束标签']]),
    ],
    quiz: [
      '每秒 30 帧，想做 10 秒的视频，总帧数是多少？',
      ['30', '300', '3000'],
      1,
      '10 秒乘以每秒 30 帧，共 300 帧。',
    ],
  },
  {
    id: 'style',
    name: '换个字幕颜色',
    file: 'title.css',
    lang: 'CSS',
    icon: 'Palette',
    subtitle: '颜色、字号和透明度',
    start: 1,
    init: { color: '#ffae63', size: 34, opacity: 1 },
    controls: [
      null,
      { key: 'color', label: '文字颜色', type: 'color' },
      slider('size', '字号', 15, 52, 1, '像素'),
      slider('opacity', '不透明度', 0, 1, 0.01),
      null,
    ],
    rows: (v) => [
      '.title {',
      '  color: ' + v.color + ';',
      '  font-size: ' + v.size + 'px;',
      '  opacity: ' + v.opacity + ';',
      '}',
    ],
    notes: (v) => [
      tell(
        '找到名叫 title 的这一类元素',
        '点号说明 title 是一个类名。所有带这个类名的元素都会用到这些样式。',
        [
          ['.title', '选择带 title 类名的元素'],
          ['{', '样式从这里开始'],
        ],
      ),
      tell(
        '给文字换一个颜色',
        '井号后面是六位颜色代码。每两位是一组，分别代表红、绿、蓝三种颜色的强度。',
        [
          ['color', '文字颜色'],
          [v.color, '当前使用的颜色'],
        ],
        '选一个亮一些的颜色，看它能不能在深色背景上看清。',
      ),
      tell('把字号设成 ' + v.size + ' 像素', '数值越大文字就越大。字号太大可能会超出画面。', [
        ['font-size', '文字的尺寸'],
        ['px', '像素，表示长度的单位'],
      ]),
      tell(
        '文字的不透明度为 ' + fmt(v.opacity * 100) + '%',
        '这里用 0 到 1 表示不透明度。即使不透明度为 0，元素也可能继续占据空间。',
        [
          ['opacity', '不透明度'],
          ['0.5', '半透明'],
        ],
      ),
      tell('这一组样式结束', '花括号内的设置应用于 .title 选中的元素。', [['}', '这组规则到此结束']]),
    ],
    quiz: [
      '想让字变大，应该改哪一项？',
      ['color', 'opacity', 'font-size'],
      2,
      'font-size 控制字号，另外两项分别控制颜色和不透明度。',
    ],
  },
  {
    id: 'price',
    name: '购物车怎么算总价',
    file: 'cart.js',
    lang: 'JavaScript',
    icon: 'ShoppingBag',
    subtitle: '变量、计算和输出',
    start: 2,
    init: { price: 39, count: 3, delivery: 6 },
    controls: [
      slider('price', '单价', 1, 99, 1, '元'),
      slider('count', '数量', 1, 12, 1, '件'),
      slider('count', '数量', 1, 12, 1, '件'),
      slider('delivery', '运费', 0, 30, 1, '元'),
      slider('price', '单价', 1, 99, 1, '元'),
      null,
    ],
    rows: (v) => [
      'const price = ' + v.price + ';',
      'const count = ' + v.count + ';',
      'const subtotal = price * count;',
      'const delivery = ' + v.delivery + ';',
      'const total = subtotal + delivery;',
      'console.log(total);',
    ],
    notes: (v) => [
      tell('记住商品单价', '这里给单价取名 price。后面算小计的时候，直接用这个名字就能取到单价。', [
        ['const', '声明一个不能重新赋值的名字'],
        ['price', '单价'],
        ['=', '把右边的值交给左边的名字'],
      ]),
      tell('记住买了几件', 'count 保存购买数量。数量改动后，后面的小计和总价会一起改变。', [
        ['count', '购买数量'],
        [';', '这一句结束'],
      ]),
      tell(
        '先算商品小计',
        '程序先从右侧拿到单价和数量，相乘以后把结果放进 subtotal。',
        [
          ['price', '每件 ' + v.price + ' 元'],
          ['*', '乘号'],
          ['count', '一共 ' + v.count + ' 件'],
        ],
        '改变购买数量，哪两项金额会跟着变化？',
      ),
      tell('记下运费', '运费单独放在 delivery 里。它只参与最后一步的加法。', [
        ['delivery', '运费为 ' + v.delivery + ' 元'],
      ]),
      tell(
        '商品小计再加上运费',
        '先拿到已经算好的小计 ' +
          v.price * v.count +
          '，加上运费 ' +
          v.delivery +
          '，最终总价就是 ' +
          (v.price * v.count + v.delivery) +
          ' 元。',
        [
          ['subtotal', '不含运费的小计'],
          ['+', '这里把两个数字相加'],
          ['total', '需要支付的总价'],
        ],
      ),
      tell('输出最后的金额', 'console.log 把 total 显示在开发者控制台里。这里用下方的模拟结果呈现。', [
        ['console.log', '把内容显示在控制台'],
        ['total', String(v.price * v.count + v.delivery)],
      ]),
    ],
    quiz: [
      '如果运费增加 5 元，哪一个变量不受影响？',
      ['total', 'subtotal', 'delivery'],
      1,
      'subtotal 只用到了单价和件数，运费在计算 total 时才加入。',
    ],
  },
  {
    id: 'discount',
    name: '满额折扣怎么算',
    file: 'discount.py',
    lang: 'Python',
    icon: 'Braces',
    subtitle: '函数、条件和返回值',
    start: 1,
    init: { amount: 120, threshold: 100, cut: 20 },
    controls: [
      null,
      slider('amount', '订单金额', 20, 220, 1, '元'),
      slider('cut', '优惠金额', 0, 20, 1, '元'),
      slider('amount', '订单金额', 20, 220, 1, '元'),
      null,
      slider('amount', '订单金额', 20, 220, 1, '元'),
    ],
    rows: (v) => [
      'def checkout(amount):',
      '    if amount >= 100:',
      '        return amount - ' + v.cut,
      '    return amount',
      '',
      'print(checkout(' + v.amount + '))',
    ],
    notes: (v) => [
      tell(
        '写一个能重复使用的结算步骤',
        'def 声明函数。每次调用 checkout，都能给它一个新的订单金额。',
        [
          ['checkout', '函数名'],
          ['amount', '接收订单金额的参数'],
          [':', '后面缩进的几行是它的做法'],
        ],
      ),
      tell(
        v.amount >= 100 ? '这笔订单达到优惠门槛' : '这笔订单没有达到门槛',
        'if 检查金额是否大于或等于 100。条件成立才会继续执行多缩进了一层的下一行。',
        [
          ['if', '如果条件成立'],
          ['>=', '大于或等于'],
          ['100', '刚好 100 元也能优惠'],
        ],
        '依次输入 99 和 100，看看执行路线怎么变化。',
      ),
      tell(
        '减去优惠再交回结果',
        '这一行在 if 里面。满足门槛时，减掉 ' + v.cut + ' 元，函数就结束了。',
        [
          ['return', '立即把结果交给调用者'],
          ['-', '减法'],
        ],
      ),
      tell(
        '没达到门槛就按原价结算',
        '这一行和 if 的缩进相同。上一个 return 如果执行了，就不会再到这里。',
        [
          ['缩进', '行首空格标明这一行属于哪一层'],
          ['return amount', '原价返回'],
        ],
      ),
      tell('用空行隔开两部分', '上面定义结算规则，下面开始使用规则。这里留白是为了方便阅读。', []),
      tell(
        '传入实付前的金额，再打印结果',
        '先运行里面的 checkout，等它交回金额，再由外层 print 显示。',
        [
          ['checkout(' + v.amount + ')', '调用结算函数'],
          ['print', '把结果打印出来'],
        ],
      ),
    ],
    quiz: [
      '金额刚好为 100 时，会走哪一条路？',
      ['按原价结算', '进入优惠分支', '程序报错'],
      1,
      '>= 包含了等于，因此 100 也符合条件。',
    ],
  },
];
export function activeLesson(id) {
  return lessons.find((it) => it.id === id) || lessons[0];
}
