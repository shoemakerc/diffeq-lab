/**
 * A small parser for the formulas typed into the sandbox: + − × ÷ ^, brackets,
 * the usual functions, and multiplication by writing things side by side
 * (2x, xy, 3sin(x)).
 */

type Node = (env: number[]) => number;

const FUNCS: Record<string, (x: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  exp: Math.exp,
  ln: Math.log,
  log: Math.log,
  sqrt: Math.sqrt,
  abs: Math.abs,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
};

const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E };

type Token =
  | { kind: "num"; value: number }
  | { kind: "var"; index: number }
  | { kind: "func"; name: string }
  | { kind: "op"; op: string };

export type Compiled = { ok: true; fn: (...args: number[]) => number } | { ok: false; error: string };

function tokenize(src: string, vars: string[]): Token[] {
  const names = [...Object.keys(FUNCS), ...Object.keys(CONSTS), ...vars].sort((a, b) => b.length - a.length);
  const out: Token[] = [];
  const text = src.replace(/[−–]/g, "-").replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/π/g, "pi");
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      i++;
    } else if (/[0-9.]/.test(ch)) {
      const m = /^(\d+\.?\d*|\.\d+)/.exec(text.slice(i));
      if (!m) throw new Error("A stray decimal point");
      out.push({ kind: "num", value: Number(m[0]) });
      i += m[0].length;
    } else if (/[a-zA-Z]/.test(ch)) {
      // A run of letters is split greedily, so "xy" is x·y and "xsin" is x·sin.
      const name = names.find((n) => text.startsWith(n, i));
      if (!name) throw new Error(`Unknown name “${/^[a-zA-Z]+/.exec(text.slice(i))![0]}”`);
      if (name in FUNCS) out.push({ kind: "func", name });
      else if (vars.includes(name)) out.push({ kind: "var", index: vars.indexOf(name) });
      else out.push({ kind: "num", value: CONSTS[name] });
      i += name.length;
    } else if ("+-*/^()".includes(ch)) {
      out.push({ kind: "op", op: ch });
      i++;
    } else {
      throw new Error(`Unexpected “${ch}”`);
    }
  }
  return out;
}

/** Compiles a formula in the given variables into a function of them, in order. */
export function compile(src: string, vars: string[]): Compiled {
  try {
    if (!src.trim()) throw new Error("Type a formula");
    const tokens = tokenize(src, vars);
    let pos = 0;
    const peek = () => tokens[pos];
    const isOp = (op: string) => {
      const t = peek();
      return t?.kind === "op" && t.op === op;
    };

    const primary = (): Node => {
      const t = tokens[pos++];
      if (!t) throw new Error("The formula stops short");
      if (t.kind === "num") return () => t.value;
      if (t.kind === "var") return (env) => env[t.index];
      if (t.kind === "func") {
        if (!isOp("(")) throw new Error(`${t.name} needs brackets: ${t.name}(…)`);
        pos++;
        const arg = sum();
        if (!isOp(")")) throw new Error("Missing a closing bracket");
        pos++;
        const fn = FUNCS[t.name];
        return (env) => fn(arg(env));
      }
      if (t.op === "(") {
        const inner = sum();
        if (!isOp(")")) throw new Error("Missing a closing bracket");
        pos++;
        return inner;
      }
      throw new Error(`Unexpected “${t.op}”`);
    };

    const power = (): Node => {
      const base = primary();
      if (!isOp("^")) return base;
      pos++;
      const exponent = unary();
      return (env) => Math.pow(base(env), exponent(env));
    };

    function unary(): Node {
      if (isOp("-")) {
        pos++;
        const inner = unary();
        return (env) => -inner(env);
      }
      if (isOp("+")) {
        pos++;
        return unary();
      }
      return power();
    }

    const product = (): Node => {
      let left = unary();
      for (;;) {
        const t = peek();
        if (isOp("*") || isOp("/")) {
          const divide = isOp("/");
          pos++;
          const a = left;
          const b = unary();
          left = divide ? (env) => a(env) / b(env) : (env) => a(env) * b(env);
        } else if (t && (t.kind !== "op" || t.op === "(")) {
          // Two things side by side multiply.
          const a = left;
          const b = power();
          left = (env) => a(env) * b(env);
        } else {
          return left;
        }
      }
    };

    function sum(): Node {
      let left = product();
      while (isOp("+") || isOp("-")) {
        const minus = isOp("-");
        pos++;
        const a = left;
        const b = product();
        left = minus ? (env) => a(env) - b(env) : (env) => a(env) + b(env);
      }
      return left;
    }

    const root = sum();
    if (pos < tokens.length) {
      const t = tokens[pos];
      throw new Error(t.kind === "op" ? `Unexpected “${t.op}”` : "Something is left over at the end");
    }
    return { ok: true, fn: (...args) => root(args) };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
