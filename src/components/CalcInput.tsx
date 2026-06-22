// BODMAS expression evaluator for the amount field.
// The amount input uses the system keyboard; this just resolves the typed
// expression (e.g. "(500+250)*2") into a number. No eval, no on-screen keypad.

function calcEval(raw: string): number | null {
  const expr = raw.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  if (!expr.trim()) return null;
  try {
    const tokens = tokenize(expr);
    if (!tokens) return null;
    const pos = { i: 0 };
    const result = parseExpr(tokens, pos);
    if (pos.i !== tokens.length) return null; // trailing/unparsed tokens => invalid
    return isFinite(result) && !isNaN(result) ? result : null;
  } catch {
    return null;
  }
}

type Token = { type: 'num'; val: number } | { type: 'op'; val: string } | { type: 'lparen' } | { type: 'rparen' };

function tokenize(expr: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (ch === ' ') { i++; continue; }
    if (/\d|\./.test(ch)) {
      let num = '';
      while (i < expr.length && /[\d.]/.test(expr[i])) num += expr[i++];
      tokens.push({ type: 'num', val: parseFloat(num) });
    } else if ('+-*/'.includes(ch)) {
      tokens.push({ type: 'op', val: ch });
      i++;
    } else if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
    } else if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
    } else {
      return null;
    }
  }
  return tokens;
}

// Recursive descent: expr = term ((+|-) term)*
//                   term = factor ((*|/) factor)*
//                   factor = num | ( expr ) | -factor

function parseExpr(tokens: Token[], pos = { i: 0 }): number {
  let left = parseTerm(tokens, pos);
  while (pos.i < tokens.length) {
    const t = tokens[pos.i];
    if (t.type === 'op' && (t.val === '+' || t.val === '-')) {
      pos.i++;
      const right = parseTerm(tokens, pos);
      left = t.val === '+' ? left + right : left - right;
    } else break;
  }
  return left;
}

function parseTerm(tokens: Token[], pos: { i: number }): number {
  let left = parseFactor(tokens, pos);
  while (pos.i < tokens.length) {
    const t = tokens[pos.i];
    if (t.type === 'op' && (t.val === '*' || t.val === '/')) {
      pos.i++;
      const right = parseFactor(tokens, pos);
      left = t.val === '*' ? left * right : left / right;
    } else break;
  }
  return left;
}

function parseFactor(tokens: Token[], pos: { i: number }): number {
  if (pos.i >= tokens.length) throw new Error('unexpected end');
  const t = tokens[pos.i];
  if (t.type === 'num') { pos.i++; return t.val; }
  if (t.type === 'lparen') {
    pos.i++;
    const val = parseExpr(tokens, pos);
    if (pos.i < tokens.length && tokens[pos.i].type === 'rparen') pos.i++;
    else throw new Error('unbalanced parens');
    return val;
  }
  if (t.type === 'op' && t.val === '-') {
    pos.i++;
    return -parseFactor(tokens, pos);
  }
  throw new Error('unexpected token');
}

export function getCalcResult(expr: string): number | null {
  return calcEval(expr);
}
