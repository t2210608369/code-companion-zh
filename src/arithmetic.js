// Paper arithmetic for a very small, deliberately explicit subset.
// We look up plain numbers by name. No functions, getters, code generation,
// or JavaScript evaluation. Stop at the first unfamiliar statement.
export function arithmeticTrace(tree, source, language, lineAt) {
  const trace = [],
    known = new Map();
  if (!tree || source.length > 15000 || !['JavaScript', 'TypeScript', 'Python'].includes(language))
    return trace;
  const text = (n) => source.slice(n.from, n.to);
  function number(node, depth = 0) {
    if (!node || depth > 18) return null;
    const s = text(node);
    if (
      node.name === 'Number' &&
      /^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s) &&
      Number.isSafeInteger(+s * 100000)
    )
      return { value: +s, formula: s };
    if (node.name === 'VariableName' && known.has(s))
      return { value: known.get(s), formula: String(known.get(s)) };
    if (node.name === 'ParenthesizedExpression') {
      const v = number(node.firstChild?.nextSibling, depth + 1);
      return v ? { value: v.value, formula: '(' + v.formula + ')' } : null;
    }
    if (node.name !== 'BinaryExpression') return null;
    const a = node.firstChild,
      op = a?.nextSibling,
      b = op?.nextSibling;
    if (!a || !op || !b || b.nextSibling) return null;
    const l = number(a, depth + 1),
      r = number(b, depth + 1),
      sign = text(op);
    if (!l || !r || !['+', '-', '*', '/'].includes(sign) || (sign === '/' && r.value === 0))
      return null;
    const value =
      sign === '+'
        ? l.value + r.value
        : sign === '-'
          ? l.value - r.value
          : sign === '*'
            ? l.value * r.value
            : l.value / r.value;
    if (!Number.isFinite(value) || Math.abs(value) > 1e10 || value !== Number(value.toFixed(5)))
      return null;
    return {
      value,
      formula: l.formula + ' ' + ({ '*': '×', '/': '÷' }[sign] || sign) + ' ' + r.formula,
    };
  }
  for (let row = tree.topNode.firstChild; row && trace.length < 60; row = row.nextSibling) {
    if (row.name.endsWith('Comment')) continue;
    const stmt = text(row).trim();
    if (stmt.includes('\n')) break;
    if (row.name === 'ExpressionStatement') {
      const output = stmt.match(/^(console\.log|print)\(\s*([a-zA-Z_$]\w*)\s*\)\s*;?$/);
      if (
        !output ||
        !known.has(output[2]) ||
        (language === 'Python') !== (output[1] === 'print') ||
        known.has('console') ||
        known.has('print')
      )
        break;
      trace.push({ i: lineAt(row.from), key: '输出', formula: output[2], value: known.get(output[2]) });
      continue;
    }
    if (!['VariableDeclaration', 'AssignStatement'].includes(row.name)) break;
    const key = row.getChild(row.name === 'AssignStatement' ? 'VariableName' : 'VariableDefinition');
    const eq = key?.nextSibling,
      expr = eq?.nextSibling;
    if (!expr || text(eq) !== '=' || known.has(text(key))) break;
    const rest = source.slice(expr.to, row.to).trim();
    if (rest && rest !== ';') break;
    const value = number(expr);
    if (!value || value.formula.length > 100) break;
    trace.push({ key: text(key), i: lineAt(row.from), ...value });
    known.set(text(key), value.value);
  }
  return trace;
}
