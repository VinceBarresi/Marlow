import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import cookie from "@fastify/cookie";
import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import Redis from "ioredis";
import pg from "pg";

const scryptAsync = promisify(scrypt);
const WEEK = 60 * 60 * 24 * 7;
const ROW_LIMIT = 200;
const READ = new Set(["select", "with", "explain"]);
const WRITE = new Set(["insert", "update", "delete"]);
const BLOCKED = new Set(["drop", "alter", "truncate", "create", "grant", "revoke"]);

type Role = "customer" | "staff" | "admin";
type SessionUser = { id: string; email: string; name: string; role: Role };

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? "postgres://datalab:datalab@localhost:5432/datalab",
});
const redis = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379");

async function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hex] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hex) return false;
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  const expected = Buffer.from(hex, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

function keywordOf(sql: string) {
  return (
    sql
      .replace(/^\/\*[\s\S]*?\*\//, "")
      .trim()
      .split(/\s+/)[0]
      ?.toLowerCase() ?? ""
  );
}

function prepareSql(input: unknown) {
  if (typeof input !== "string") return { error: "Enter a SQL statement." };
  let sql = input.trim();
  if (sql.endsWith(";")) sql = sql.slice(0, -1).trim();
  if (!sql) return { error: "Enter a SQL statement." };
  if (sql.includes(";")) return { error: "Run one statement at a time." };
  return { sql, keyword: keywordOf(sql) };
}

function permissionError(role: Role, sql: string, keyword: string) {
  if (role === "customer") return "Customers cannot query the database.";
  if (BLOCKED.has(keyword)) return "Schema changes are not allowed here.";
  const writes = WRITE.has(keyword) || /\b(insert|update|delete)\b/i.test(sql);
  if (writes && role !== "admin") return "Only an admin can change data.";
  if (!READ.has(keyword) && !(role === "admin" && WRITE.has(keyword))) {
    return "That statement is not allowed.";
  }
  return null;
}

function cell(value: unknown) {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "bigint") return value.toString();
  return value;
}

async function sessionUser(request: FastifyRequest) {
  const sid = request.cookies.datalab_db_session;
  if (!sid) return null;
  const raw = await redis.get(`db-session:${sid}`);
  if (!raw) return null;
  return JSON.parse(raw) as SessionUser;
}

async function requireUser(request: FastifyRequest, reply: FastifyReply) {
  const user = await sessionUser(request);
  if (!user) {
    reply.code(401).send({ error: "Sign in required." });
    return null;
  }
  return user;
}

const page = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Marlow database</title>
  <style>
    :root { color: #1c1915; background: #f3efe6; font: 16px/1.45 "Avenir Next", "Segoe UI", sans-serif; }
    * { box-sizing: border-box; }
    body { margin: 0; }
    main { width: min(1120px, calc(100% - 32px)); margin: 0 auto; padding: 24px 0 40px; }
    h1 { font-family: Palatino, Georgia, serif; font-weight: 500; font-size: 2rem; margin: 0 0 8px; }
    p, label { color: #6f685c; }
    label { display: grid; gap: 4px; font-size: 0.85rem; }
    .login { max-width: 420px; background: #fffdf8; border: 1px solid #e3dacb; border-radius: 12px; padding: 24px; display: grid; gap: 12px; }
    .bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .layout { display: grid; grid-template-columns: 200px 1fr; gap: 16px; }
    button, textarea, input { font: inherit; color: inherit; }
    input, textarea { width: 100%; border: 1px solid #e3dacb; border-radius: 8px; padding: 10px; background: #fffdf8; }
    textarea { min-height: 140px; }
    .editor { position: relative; border: 1px solid #e3dacb; border-radius: 8px; background: #fffdf8; }
    .editor pre, .editor textarea {
      margin: 0; border: 0; border-radius: 8px; width: 100%; min-height: 220px; padding: 10px 12px;
      font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; font-size: 14px; line-height: 1.5;
      white-space: pre-wrap; overflow-wrap: break-word; tab-size: 2;
    }
    .editor pre {
      position: absolute; inset: 0; overflow: auto; pointer-events: none; color: #1c1915; scrollbar-width: none;
    }
    .editor pre::-webkit-scrollbar { display: none; }
    .editor textarea {
      position: relative; display: block; resize: vertical; background: transparent; color: transparent; caret-color: #1c1915;
    }
    .editor .kw { color: #1f6b45; }
    .editor .str { color: #9a3412; }
    .editor .num { color: #1d4e89; }
    .editor .ident { color: #5c4d7a; }
    .editor .cmt { color: #6f685c; }
    .predict {
      position: absolute; z-index: 3; list-style: none; margin: 0; padding: 4px; background: #fffdf8;
      border: 1px solid #e3dacb; border-radius: 8px; box-shadow: 0 8px 20px rgba(28, 25, 21, 0.08);
      min-width: 220px; max-height: 220px; overflow: auto;
    }
    .predict button {
      display: flex; justify-content: space-between; gap: 16px; width: 100%; background: transparent;
      color: #1c1915; border: 0; border-radius: 4px; text-align: left; padding: 6px 8px;
    }
    .predict button.on, .predict button:hover { background: #e7f3ec; }
    .predict .kind { color: #6f685c; font-size: 0.72rem; letter-spacing: 0.04em; text-transform: uppercase; }
    button { background: #1f6b45; color: #f4fff8; border: 0; border-radius: 6px; padding: 9px 14px; cursor: pointer; }
    button.quiet { background: transparent; color: #1c1915; border: 1px solid #e3dacb; }
    .tables { display: grid; align-content: start; gap: 6px; }
    .tables button { background: #fffdf8; color: #1c1915; border: 1px solid #e3dacb; text-align: left; }
    .error { color: #8e2e2e; }
    .meta { color: #6f685c; font-size: 0.9rem; }
    table { width: 100%; border-collapse: collapse; background: #fffdf8; margin-top: 12px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e3dacb; vertical-align: top; }
    th { font-size: 0.78rem; letter-spacing: 0.04em; text-transform: uppercase; color: #6f685c; }
    [hidden] { display: none !important; }
    @media (max-width: 800px) { .layout { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <main data-testid="db-page">
    <h1 data-testid="db-title">Database</h1>
    <form class="login" data-testid="db-login" hidden>
      <p data-testid="db-login-lede">Staff can read. Admins can also insert, update, and delete.</p>
      <label>Email <input data-testid="db-email" name="email" autocomplete="username" value="staff@marlow.test" /></label>
      <label>Password <input data-testid="db-password" name="password" type="password" autocomplete="current-password" value="datalab" /></label>
      <p class="error" data-testid="db-login-error" hidden></p>
      <button type="submit" data-testid="db-login-submit">Sign in</button>
    </form>
    <section data-testid="db-console" hidden>
      <div class="bar">
        <p data-testid="db-role"></p>
        <button class="quiet" type="button" data-testid="db-logout">Log out</button>
      </div>
      <p class="error" data-testid="db-denied" hidden>Customers cannot query the database.</p>
      <div class="layout" data-testid="db-workspace">
        <div class="tables" data-testid="db-tables"></div>
        <form data-testid="db-form">
          <div class="editor">
            <pre data-testid="db-highlight" aria-hidden="true"></pre>
            <textarea data-testid="db-sql" name="sql" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off">SELECT
  table_name
FROM
  information_schema.tables
WHERE
  table_schema = 'public'
ORDER BY
  table_name</textarea>
            <ul class="predict" data-testid="db-predict" hidden></ul>
          </div>
          <p><button type="submit" data-testid="db-run">Run</button></p>
          <p class="error" data-testid="db-error" hidden></p>
          <p class="meta" data-testid="db-meta"></p>
          <div data-testid="db-results"></div>
        </form>
      </div>
    </section>
  </main>
  <script>
    const login = document.querySelector("[data-testid=db-login]");
    const loginError = document.querySelector("[data-testid=db-login-error]");
    const consolePanel = document.querySelector("[data-testid=db-console]");
    const roleLine = document.querySelector("[data-testid=db-role]");
    const denied = document.querySelector("[data-testid=db-denied]");
    const workspace = document.querySelector("[data-testid=db-workspace]");
    const tables = document.querySelector("[data-testid=db-tables]");
    const form = document.querySelector("[data-testid=db-form]");
    const sql = document.querySelector("[data-testid=db-sql]");
    const highlight = document.querySelector("[data-testid=db-highlight]");
    const predict = document.querySelector("[data-testid=db-predict]");
    const error = document.querySelector("[data-testid=db-error]");
    const meta = document.querySelector("[data-testid=db-meta]");
    const results = document.querySelector("[data-testid=db-results]");

    const KEYWORD_LIST = "select from where and or not in is null like ilike order by asc desc limit offset group having join left right inner outer full cross on as distinct insert into values update set delete with explain union all case when then else end between exists true false count sum avg min max cast coalesce returning using natural".split(" ");
    const KEYWORDS = new Set(KEYWORD_LIST);
    let tableNames = [];
    let columnNames = [];
    let items = [];
    let active = 0;

    function escapeHtml(value) {
      return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    }

    function quoteAt(text, index) {
      let quote = "";
      for (let i = 0; i < index; i++) {
        const ch = text[i];
        if (quote) {
          if (ch === quote) {
            if (text[i + 1] === quote) i += 1;
            else quote = "";
          }
          continue;
        }
        if (ch === "'" || ch === '"') quote = ch;
      }
      return quote;
    }

    function longerThan(word) {
      const lower = word.toLowerCase();
      const longer = (label) => {
        const value = label.toLowerCase();
        return value.startsWith(lower) && value.length > lower.length;
      };
      return KEYWORD_LIST.some(longer) || tableNames.some(longer) || columnNames.some(longer);
    }

    function applyCase(text, cursor) {
      let out = "";
      let i = 0;
      let quote = "";
      while (i < text.length) {
        const ch = text[i];
        const next = text[i + 1];
        if (!quote && ch === "-" && next === "-") {
          const end = text.indexOf("\\n", i);
          const stop = end === -1 ? text.length : end;
          out += text.slice(i, stop);
          i = stop;
          continue;
        }
        if (!quote && ch === "/" && next === "*") {
          const end = text.indexOf("*/", i + 2);
          const stop = end === -1 ? text.length : end + 2;
          out += text.slice(i, stop);
          i = stop;
          continue;
        }
        if (quote) {
          out += ch;
          if (ch === quote) {
            if (next === quote) {
              out += next;
              i += 2;
              continue;
            }
            quote = "";
          }
          i += 1;
          continue;
        }
        if (ch === "'" || ch === '"') {
          quote = ch;
          out += ch;
          i += 1;
          continue;
        }
        if (/[A-Za-z_]/.test(ch)) {
          const start = i;
          i += 1;
          while (i < text.length && /[A-Za-z0-9_]/.test(text[i])) i += 1;
          const word = text.slice(start, i);
          const keyword = KEYWORDS.has(word.toLowerCase());
          const typing = cursor === i && cursor >= 0;
          out += keyword && !typing ? word.toUpperCase() : word;
          continue;
        }
        out += ch;
        i += 1;
      }
      return out;
    }

    function highlightSql(text) {
      let html = "";
      let i = 0;
      while (i < text.length) {
        const ch = text[i];
        const next = text[i + 1];
        if (ch === "-" && next === "-") {
          const end = text.indexOf("\\n", i);
          const stop = end === -1 ? text.length : end;
          html += '<span class="cmt">' + escapeHtml(text.slice(i, stop)) + "</span>";
          i = stop;
          continue;
        }
        if (ch === "/" && next === "*") {
          const end = text.indexOf("*/", i + 2);
          const stop = end === -1 ? text.length : end + 2;
          html += '<span class="cmt">' + escapeHtml(text.slice(i, stop)) + "</span>";
          i = stop;
          continue;
        }
        if (ch === "'" || ch === '"') {
          const mark = ch;
          let j = i + 1;
          while (j < text.length) {
            if (text[j] === mark) {
              if (text[j + 1] === mark) {
                j += 2;
                continue;
              }
              j += 1;
              break;
            }
            j += 1;
          }
          const cls = mark === "'" ? "str" : "ident";
          html += '<span class="' + cls + '">' + escapeHtml(text.slice(i, j)) + "</span>";
          i = j;
          continue;
        }
        if (/[A-Za-z_]/.test(ch)) {
          const start = i;
          i += 1;
          while (i < text.length && /[A-Za-z0-9_]/.test(text[i])) i += 1;
          const word = text.slice(start, i);
          html += KEYWORDS.has(word.toLowerCase())
            ? '<span class="kw">' + escapeHtml(word) + "</span>"
            : escapeHtml(word);
          continue;
        }
        if (/[0-9]/.test(ch)) {
          const start = i;
          i += 1;
          while (i < text.length && /[0-9.]/.test(text[i])) i += 1;
          html += '<span class="num">' + escapeHtml(text.slice(start, i)) + "</span>";
          continue;
        }
        html += escapeHtml(ch);
        i += 1;
      }
      return html + "\\n";
    }

    function paint() {
      highlight.innerHTML = highlightSql(sql.value);
      highlight.scrollTop = sql.scrollTop;
      highlight.scrollLeft = sql.scrollLeft;
    }

    const NL = "\\n";
    const CLAUSE = new Set(["select", "from", "where", "having", "limit", "offset", "insert", "into", "values", "update", "set", "delete", "with", "explain", "returning", "union"]);
    const JOIN_LEAD = new Set(["left", "right", "inner", "full", "cross", "natural", "outer"]);

    function isSpace(ch) {
      return ch === " " || ch === NL || ch === "\\r" || ch === "\\t";
    }

    function tokenize(text) {
      const tokens = [];
      let i = 0;
      while (i < text.length) {
        const ch = text[i];
        const next = text[i + 1];
        if (ch === "-" && next === "-") {
          const end = text.indexOf(NL, i);
          const stop = end === -1 ? text.length : end;
          tokens.push({ type: "comment", value: text.slice(i, stop), start: i, end: stop });
          i = stop;
          continue;
        }
        if (ch === "/" && next === "*") {
          const end = text.indexOf("*/", i + 2);
          const stop = end === -1 ? text.length : end + 2;
          tokens.push({ type: "comment", value: text.slice(i, stop), start: i, end: stop });
          i = stop;
          continue;
        }
        if (ch === "'" || ch === '"') {
          const mark = ch;
          let j = i + 1;
          while (j < text.length) {
            if (text[j] === mark) {
              if (text[j + 1] === mark) {
                j += 2;
                continue;
              }
              j += 1;
              break;
            }
            j += 1;
          }
          tokens.push({ type: mark === "'" ? "string" : "ident", value: text.slice(i, j), start: i, end: j });
          i = j;
          continue;
        }
        if (isSpace(ch)) {
          const start = i;
          while (i < text.length && isSpace(text[i])) i += 1;
          tokens.push({ type: "ws", value: text.slice(start, i), start: start, end: i });
          continue;
        }
        if (/[A-Za-z_]/.test(ch)) {
          const start = i;
          i += 1;
          while (i < text.length && /[A-Za-z0-9_]/.test(text[i])) i += 1;
          tokens.push({ type: "word", value: text.slice(start, i), start: start, end: i });
          continue;
        }
        if (/[0-9]/.test(ch)) {
          const start = i;
          i += 1;
          while (i < text.length && /[0-9.]/.test(text[i])) i += 1;
          tokens.push({ type: "num", value: text.slice(start, i), start: start, end: i });
          continue;
        }
        if ((ch === "<" || ch === ">" || ch === "!") && next === "=") {
          tokens.push({ type: "op", value: ch + "=", start: i, end: i + 2 });
          i += 2;
          continue;
        }
        if (ch === "<" && next === ">") {
          tokens.push({ type: "op", value: "<>", start: i, end: i + 2 });
          i += 2;
          continue;
        }
        if (ch === "=" || ch === "<" || ch === ">") {
          tokens.push({ type: "op", value: ch, start: i, end: i + 1 });
          i += 1;
          continue;
        }
        tokens.push({ type: "sym", value: ch, start: i, end: i + 1 });
        i += 1;
      }
      return tokens;
    }

    function nextWord(tokens, index) {
      let i = index;
      while (i < tokens.length && tokens[i].type === "ws") i += 1;
      if (i < tokens.length && tokens[i].type === "word") return i;
      return -1;
    }

    function isClauseLine(line) {
      return /^(SELECT( DISTINCT)?|FROM|WHERE|HAVING|LIMIT|OFFSET|SET|VALUES|INTO|UPDATE|INSERT|DELETE|RETURNING|WITH|EXPLAIN|UNION( ALL)?|(LEFT|RIGHT|INNER|FULL|CROSS|NATURAL|OUTER)( OUTER)? JOIN|JOIN|ORDER BY|GROUP BY|ORDER|GROUP)$/.test(line);
    }

    function wantsIndent(clause) {
      return clause === "select" || clause === "from" || clause === "where" || clause === "having" || clause === "order" || clause === "group" || clause === "set" || clause === "join" || clause === "on" || clause === "values" || clause === "limit" || clause === "offset";
    }

    function formatSql(text, cursor) {
      if (!text) return { text: "", cursor: 0 };
      const tokens = tokenize(text);
      let out = "";
      let newCursor = 0;
      let placed = cursor < 0;
      let carry = false;
      let depth = 0;
      let clause = "";
      let breakExpr = false;
      let sticky = false;
      let prevToken = null;

      function typingWord(token) {
        return cursor === token.end && cursor >= 0 && longerThan(token.value);
      }

      function place(start, end, emitted) {
        if (placed || cursor < 0) return;
        if (cursor >= start && cursor <= end) {
          newCursor = out.length + (end - start === emitted.length ? cursor - start : emitted.length);
          placed = true;
        }
      }

      function phraseAt(i) {
        const token = tokens[i];
        if (!token || token.type !== "word" || typingWord(token)) return null;
        const lower = token.value.toLowerCase();
        if (lower === "select") {
          let last = i;
          let shown = "SELECT";
          const n = nextWord(tokens, i + 1);
          if (n !== -1 && tokens[n].value.toLowerCase() === "distinct" && !typingWord(tokens[n])) {
            shown += " DISTINCT";
            last = n;
          }
          return { text: shown, start: token.start, end: tokens[last].end, last: last, kind: "select" };
        }
        if (lower === "union") {
          const n = nextWord(tokens, i + 1);
          if (n !== -1 && tokens[n].value.toLowerCase() === "all" && !typingWord(tokens[n])) {
            return { text: "UNION ALL", start: token.start, end: tokens[n].end, last: n, kind: "union" };
          }
          return { text: "UNION", start: token.start, end: token.end, last: i, kind: "union" };
        }
        if (lower === "order" || lower === "group") {
          const n = nextWord(tokens, i + 1);
          if (n !== -1 && tokens[n].value.toLowerCase() === "by" && !typingWord(tokens[n])) {
            return { text: lower.toUpperCase() + " BY", start: token.start, end: tokens[n].end, last: n, kind: lower };
          }
          return { text: lower.toUpperCase(), start: token.start, end: token.end, last: i, kind: lower };
        }
        if (lower === "join" || JOIN_LEAD.has(lower)) {
          const parts = [];
          let last = i;
          let j = i;
          let word = lower;
          while (word) {
            parts.push(word);
            if (word === "join") break;
            const n = nextWord(tokens, j + 1);
            if (n === -1) break;
            const followed = tokens[n].value.toLowerCase();
            if (followed !== "outer" && followed !== "join") break;
            if (typingWord(tokens[n])) break;
            last = n;
            j = n;
            word = followed;
          }
          if (parts[parts.length - 1] !== "join") return null;
          return {
            text: parts.map((part) => part.toUpperCase()).join(" "),
            start: token.start,
            end: tokens[last].end,
            last: last,
            kind: "join",
          };
        }
        if (CLAUSE.has(lower)) return { text: lower.toUpperCase(), start: token.start, end: token.end, last: i, kind: lower };
        return null;
      }

      function listBreak(token) {
        if (depth !== 0 || !prevToken) return false;
        if (clause !== "select" && clause !== "order" && clause !== "group") return false;
        if (text.slice(prevToken.end, token.start).indexOf(NL) === -1) return false;
        const lower = token.type === "word" ? token.value.toLowerCase() : "";
        if (lower === "asc" || lower === "desc" || lower === "as") return false;
        const prev = prevToken.value.toLowerCase();
        if (prevToken.value === "," || prevToken.value === "(" || prevToken.type === "op") return false;
        if (CLAUSE.has(prev) || prev === "distinct" || prev === "by" || prev === "and" || prev === "or" || prev === "on" || prev === "join" || prev === "as") return false;
        return true;
      }

      for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        if (token.type === "ws") {
          if (!placed && cursor >= token.start && cursor < token.end) carry = true;
          continue;
        }
        if (token.type === "comment") {
          if (out && !out.endsWith(NL)) out += NL;
          if (carry) {
            newCursor = out.length;
            placed = true;
            carry = false;
          }
          place(token.start, token.end, token.value);
          out += token.value;
          sticky = false;
          prevToken = token;
          continue;
        }

        const phrase = depth === 0 ? phraseAt(i) : null;
        if (phrase) {
          if (out && !out.endsWith(NL)) out += NL;
          if (carry) {
            newCursor = out.length;
            placed = true;
            carry = false;
          }
          place(phrase.start, phrase.end, phrase.text);
          out += phrase.text;
          clause = phrase.kind;
          breakExpr = true;
          sticky = false;
          prevToken = tokens[phrase.last];
          i = phrase.last;
          continue;
        }

        const lower = token.type === "word" ? token.value.toLowerCase() : "";
        const typing = token.type === "word" && typingWord(token);
        if (!typing && depth === 0 && (lower === "and" || lower === "or") && (clause === "where" || clause === "having" || clause === "on")) {
          if (out && !out.endsWith(NL)) out += NL;
          out += "  ";
          if (carry) {
            newCursor = out.length;
            placed = true;
            carry = false;
          }
          const shown = lower.toUpperCase();
          place(token.start, token.end, shown);
          out += shown + " ";
          sticky = true;
          breakExpr = false;
          prevToken = token;
          continue;
        }
        if (!typing && depth === 0 && lower === "on") {
          if (out && !out.endsWith(NL)) out += NL;
          out += "  ";
          if (carry) {
            newCursor = out.length;
            placed = true;
            carry = false;
          }
          place(token.start, token.end, "ON");
          out += "ON ";
          clause = "on";
          breakExpr = false;
          sticky = true;
          prevToken = token;
          continue;
        }
        if (token.value === "(") {
          if (carry) {
            newCursor = out.length;
            placed = true;
            carry = false;
          }
          place(token.start, token.end, "(");
          out += "(";
          depth += 1;
          sticky = true;
          breakExpr = false;
          prevToken = token;
          continue;
        }
        if (token.value === ")") {
          if (carry) {
            newCursor = out.length;
            placed = true;
            carry = false;
          }
          place(token.start, token.end, ")");
          out += ")";
          depth = Math.max(0, depth - 1);
          sticky = false;
          prevToken = token;
          continue;
        }
        if (token.value === ",") {
          if (carry) {
            newCursor = out.length;
            placed = true;
            carry = false;
          }
          place(token.start, token.end, ",");
          out += ",";
          sticky = false;
          if (depth === 0 && (clause === "select" || clause === "order" || clause === "group" || clause === "set")) breakExpr = true;
          prevToken = token;
          continue;
        }
        if (token.value === ".") {
          if (carry) {
            newCursor = out.length;
            placed = true;
            carry = false;
          }
          place(token.start, token.end, ".");
          out += ".";
          sticky = true;
          prevToken = token;
          continue;
        }
        if (token.value === ";") {
          if (carry) {
            newCursor = out.length;
            placed = true;
            carry = false;
          }
          place(token.start, token.end, ";");
          out += ";";
          sticky = false;
          prevToken = token;
          continue;
        }
        if (token.type === "op") {
          if (out && !out.endsWith(NL) && !out.endsWith(" ") && !sticky) out += " ";
          if (carry) {
            newCursor = out.length;
            placed = true;
            carry = false;
          }
          place(token.start, token.end, token.value);
          out += token.value + " ";
          sticky = true;
          prevToken = token;
          continue;
        }

        if (listBreak(token)) {
          if (!out.endsWith(",")) out += ",";
          out += NL + "  ";
          breakExpr = false;
          sticky = true;
        } else if (breakExpr && depth === 0) {
          if (out && !out.endsWith(NL)) out += NL;
          out += "  ";
          breakExpr = false;
          sticky = true;
        }
        if (!sticky && out && !out.endsWith(NL) && !out.endsWith(" ") && !out.endsWith("(")) out += " ";
        sticky = false;
        if (carry) {
          newCursor = out.length;
          placed = true;
          carry = false;
        }
        let shown = token.value;
        if (token.type === "word" && KEYWORDS.has(lower) && !typing) shown = token.value.toUpperCase();
        place(token.start, token.end, shown);
        out += shown;
        prevToken = token;
      }

      const atEnd = cursor >= 0 && text.slice(cursor).trim() === "";
      if (atEnd) {
        const pressedEnter = cursor === text.length && text.charAt(text.length - 1) === NL;
        if (pressedEnter) {
          if (!out.endsWith(NL)) out += NL;
          if (wantsIndent(clause)) out += "  ";
          newCursor = out.length;
        } else if (newCursor === out.length && isClauseLine(out.split(NL).pop())) {
          out += NL + "  ";
          newCursor = out.length;
        } else if (!placed) {
          newCursor = out.length;
        }
      } else if (!placed && cursor >= 0) {
        newCursor = out.length;
      }
      if (cursor < 0) newCursor = out.length;
      return { text: out, cursor: newCursor };
    }

    function clauseKind(text) {
      const tokens = tokenize(text);
      let kind = "";
      let depth = 0;
      for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        if (token.value === "(") depth += 1;
        else if (token.value === ")") depth = Math.max(0, depth - 1);
        if (depth !== 0 || token.type !== "word") continue;
        const lower = token.value.toLowerCase();
        if ((lower === "order" || lower === "group") && nextWord(tokens, i + 1) !== -1 && tokens[nextWord(tokens, i + 1)].value.toLowerCase() === "by") {
          kind = lower;
          i = nextWord(tokens, i + 1);
          continue;
        }
        if (CLAUSE.has(lower) || lower === "join" || lower === "on" || JOIN_LEAD.has(lower)) kind = lower === "join" || JOIN_LEAD.has(lower) ? "join" : lower;
      }
      return kind;
    }

    function needsListComma(text) {
      const tokens = tokenize(text);
      let last = null;
      for (const token of tokens) if (token.type !== "ws") last = token;
      if (!last) return false;
      if (last.value === "," || last.value === "(") return false;
      const lower = last.value.toLowerCase();
      if (CLAUSE.has(lower) || JOIN_LEAD.has(lower) || lower === "distinct" || lower === "by" || lower === "and" || lower === "or" || lower === "on" || lower === "join" || lower === "as") return false;
      return true;
    }

    const BREAK_LINES = ["SELECT DISTINCT", "UNION ALL", "ORDER BY", "GROUP BY", "LEFT OUTER JOIN", "RIGHT OUTER JOIN", "FULL OUTER JOIN", "LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "FULL JOIN", "CROSS JOIN", "NATURAL JOIN", "OUTER JOIN", "SELECT", "FROM", "WHERE", "HAVING", "LIMIT", "OFFSET", "SET", "VALUES", "RETURNING", "WITH", "EXPLAIN", "UNION", "JOIN", "ON", "UPDATE", "INSERT", "INTO", "DELETE"];

    function breakIndent(before) {
      const lineStart = before.lastIndexOf(NL) + 1;
      const line = before.slice(lineStart);
      let spaces = 0;
      while (line[spaces] === " ") spaces += 1;
      let end = line.length;
      while (end > spaces && (line[end - 1] === " " || line[end - 1] === "\\t")) end -= 1;
      const trimmed = line.slice(spaces, end).toUpperCase();
      return " ".repeat(BREAK_LINES.includes(trimmed) ? spaces + 2 : spaces);
    }

    function insertBreak() {
      const start = sql.selectionStart;
      const end = sql.selectionEnd;
      const before = sql.value.slice(0, start);
      const after = sql.value.slice(end);
      const insert = NL + breakIndent(before);
      sql.value = before + insert + after;
      const point = before.length + insert.length;
      sql.setSelectionRange(point, point);
      settle(point);
      hidePredict();
    }

    function settle(cursor) {
      const next = applyCase(sql.value, cursor);
      if (next !== sql.value) {
        const point = cursor < 0 ? next.length : cursor;
        sql.value = next;
        sql.setSelectionRange(point, point);
      }
      paint();
    }

    function wordAt(text, cursor) {
      let start = cursor;
      while (start > 0 && /[A-Za-z0-9_]/.test(text[start - 1])) start -= 1;
      return { start: start, word: text.slice(start, cursor) };
    }

    function matches(prefix, quoted) {
      const needle = prefix.toLowerCase();
      const out = [];
      const push = (kind, label) => {
        if (out.length >= 8) return;
        const value = label.toLowerCase();
        if (!value.startsWith(needle)) return;
        if (value === needle && !(kind === "keyword" && prefix !== label)) return;
        if (out.some((item) => item.label.toLowerCase() === value)) return;
        out.push({ kind: kind, label: label });
      };
      if (!quoted) {
        for (const word of KEYWORD_LIST) push("keyword", word.toUpperCase());
      }
      for (const name of tableNames) push("table", name);
      for (const name of columnNames) push("column", name);
      return out;
    }

    function hidePredict() {
      predict.hidden = true;
      predict.replaceChildren();
      items = [];
      active = 0;
    }

    function markActive() {
      const buttons = predict.querySelectorAll("button");
      buttons.forEach((button, index) => button.classList.toggle("on", index === active));
      const current = buttons[active];
      if (current) current.scrollIntoView({ block: "nearest" });
    }

    function caretPos() {
      const box = document.createElement("div");
      const style = getComputedStyle(sql);
      box.style.position = "relative";
      box.style.visibility = "hidden";
      box.style.whiteSpace = "pre-wrap";
      box.style.overflowWrap = "break-word";
      box.style.fontFamily = style.fontFamily;
      box.style.fontSize = style.fontSize;
      box.style.lineHeight = style.lineHeight;
      box.style.padding = style.padding;
      box.style.boxSizing = "border-box";
      box.style.width = sql.clientWidth + "px";
      box.textContent = sql.value.slice(0, sql.selectionStart);
      const mark = document.createElement("span");
      mark.textContent = "\\u200b";
      box.append(mark);
      document.body.append(box);
      const top = mark.offsetTop - sql.scrollTop;
      const left = mark.offsetLeft - sql.scrollLeft;
      box.remove();
      return { top: top, left: left };
    }

    function accept(index) {
      const item = items[index];
      if (!item) return;
      const cursor = sql.selectionStart;
      const found = wordAt(sql.value, cursor);
      const before = sql.value.slice(0, found.start);
      const after = sql.value.slice(cursor);
      let insert = item.label;
      const openQuote = before.endsWith('"');
      if (item.kind !== "keyword" && !openQuote && /[^a-z0-9_]/.test(insert)) {
        insert = '"' + insert.replaceAll('"', '""') + '"';
      }
      if (openQuote && !after.startsWith('"')) insert += '"';
      sql.value = before + insert + after;
      const point = before.length + insert.length;
      sql.setSelectionRange(point, point);
      settle(point);
      hidePredict();
      sql.focus();
    }

    function showPredict() {
      const cursor = sql.selectionStart;
      if (cursor !== sql.selectionEnd) {
        hidePredict();
        return;
      }
      const found = wordAt(sql.value, cursor);
      if (found.word.length < 2) {
        hidePredict();
        return;
      }
      const quote = quoteAt(sql.value, found.start);
      if (quote === "'") {
        hidePredict();
        return;
      }
      items = matches(found.word, quote === '"');
      if (items.length === 0) {
        hidePredict();
        return;
      }
      active = 0;
      predict.replaceChildren();
      items.forEach((item, index) => {
        const li = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.testid = "db-predict-" + index;
        if (index === 0) button.className = "on";
        const label = document.createElement("span");
        label.textContent = item.label;
        const kind = document.createElement("span");
        kind.className = "kind";
        kind.textContent = item.kind;
        button.append(label, kind);
        button.addEventListener("mousedown", (event) => {
          event.preventDefault();
          accept(index);
        });
        li.append(button);
        predict.append(li);
      });
      const pos = caretPos();
      predict.style.top = pos.top + 22 + "px";
      predict.style.left = Math.max(8, Math.min(pos.left, sql.clientWidth - 228)) + "px";
      predict.hidden = false;
    }

    function show(el, message) {
      el.hidden = !message;
      el.textContent = message || "";
    }

    function render(payload) {
      show(error, payload.error || "");
      const count = payload.rowCount ?? 0;
      meta.textContent = payload.columns
        ? count + " rows" + (payload.truncated ? ", showing the first 200" : "")
        : payload.command ? count + " rows affected" : "";
      results.replaceChildren();
      if (!payload.columns || payload.columns.length === 0) return;
      const table = document.createElement("table");
      table.dataset.testid = "db-result-table";
      const head = document.createElement("tr");
      for (const column of payload.columns) {
        const cell = document.createElement("th");
        cell.textContent = column;
        head.append(cell);
      }
      const thead = document.createElement("thead");
      thead.append(head);
      const tbody = document.createElement("tbody");
      for (const [index, row] of payload.rows.entries()) {
        const tr = document.createElement("tr");
        tr.dataset.testid = "db-result-row-" + index;
        for (const column of payload.columns) {
          const td = document.createElement("td");
          const value = row[column];
          td.textContent = value === null || value === undefined ? "" : String(value);
          tr.append(td);
        }
        tbody.append(tr);
      }
      table.append(thead, tbody);
      results.append(table);
    }

    async function run(statement) {
      const response = await fetch("/query", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sql: statement }),
      });
      render(await response.json());
    }

    async function loadTables() {
      tables.replaceChildren();
      const response = await fetch("/tables");
      if (!response.ok) return;
      const listed = await response.json();
      tableNames = listed.tables;
      columnNames = listed.columns || [];
      for (const name of listed.tables) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.testid = "db-table-" + name;
        button.textContent = name;
        button.addEventListener("click", () => {
          sql.value = 'SELECT\\n  *\\nFROM\\n  "' + name.replaceAll('"', '""') + '"\\nLIMIT\\n  50';
          hidePredict();
          settle(-1);
          run(sql.value);
        });
        tables.append(button);
      }
    }

    async function showSession(user) {
      login.hidden = Boolean(user);
      consolePanel.hidden = !user;
      if (!user) return;
      const write = user.role === "admin" ? "Can change rows." : "Read only.";
      roleLine.textContent = user.email + " · " + user.role + " · " + write;
      const allowed = user.role === "staff" || user.role === "admin";
      denied.hidden = allowed;
      workspace.hidden = !allowed;
      if (allowed && tables.childElementCount === 0) {
        await loadTables();
        run(sql.value);
      }
    }

    login.addEventListener("submit", async (event) => {
      event.preventDefault();
      show(loginError, "");
      const response = await fetch("/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: login.email.value,
          password: login.password.value,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        show(loginError, payload.error || "Could not sign in.");
        return;
      }
      await showSession(payload.user);
    });

    document.querySelector("[data-testid=db-logout]").addEventListener("click", async () => {
      await fetch("/logout", { method: "POST" });
      tables.replaceChildren();
      results.replaceChildren();
      meta.textContent = "";
      await showSession(null);
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      hidePredict();
      settle(-1);
      run(sql.value);
    });

    sql.addEventListener("keydown", (event) => {
      if (!predict.hidden && event.key === "ArrowDown") {
        event.preventDefault();
        active = (active + 1) % items.length;
        markActive();
        return;
      }
      if (!predict.hidden && event.key === "ArrowUp") {
        event.preventDefault();
        active = (active + items.length - 1) % items.length;
        markActive();
        return;
      }
      if (!predict.hidden && event.key === "Tab") {
        event.preventDefault();
        accept(active);
        return;
      }
      if (event.key === "Escape") {
        hidePredict();
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        insertBreak();
      }
    });
    sql.addEventListener("input", () => {
      settle(sql.selectionStart);
      showPredict();
    });
    sql.addEventListener("keyup", (event) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight" || event.key === "Home" || event.key === "End") {
        showPredict();
      }
    });
    sql.addEventListener("click", () => showPredict());
    sql.addEventListener("scroll", () => {
      highlight.scrollTop = sql.scrollTop;
      highlight.scrollLeft = sql.scrollLeft;
    });
    sql.addEventListener("blur", () => {
      settle(-1);
      setTimeout(hidePredict, 0);
    });
    settle(-1);

    (async () => {
      const session = await fetch("/me");
      await showSession(session.ok ? (await session.json()).user : null);
    })();
  </script>
</body>
</html>`;

const app = Fastify({ logger: true });
await app.register(cookie);

app.get("/", async (_request, reply) => reply.type("text/html; charset=utf-8").send(page));

app.get("/health", async () => {
  await pool.query("select 1");
  return { ok: true, service: "db" };
});

app.post<{ Body: { email?: string; password?: string } }>("/login", async (request, reply) => {
  const email = request.body?.email?.trim().toLowerCase() ?? "";
  const password = request.body?.password ?? "";
  if (!email || !password) return reply.code(400).send({ error: "Enter an email and password." });

  const result = await pool.query<SessionUser & { password_hash: string }>(
    "select id, email, name, role, password_hash from users where email = $1",
    [email],
  );
  const row = result.rows[0];
  const valid = row ? await verifyPassword(password, row.password_hash) : false;
  if (!row || !valid) return reply.code(401).send({ error: "Email or password is wrong." });

  const user: SessionUser = { id: row.id, email: row.email, name: row.name, role: row.role };
  const sid = randomBytes(32).toString("hex");
  await redis.set(`db-session:${sid}`, JSON.stringify(user), "EX", WEEK);
  reply.setCookie("datalab_db_session", sid, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: WEEK,
  });
  return { user };
});

app.post("/logout", async (request, reply) => {
  const sid = request.cookies.datalab_db_session;
  if (sid) await redis.del(`db-session:${sid}`);
  reply.clearCookie("datalab_db_session", { path: "/" });
  return { ok: true };
});

app.get("/me", async (request, reply) => {
  const user = await requireUser(request, reply);
  if (!user) return;
  return { user };
});

app.get("/tables", async (request, reply) => {
  const user = await requireUser(request, reply);
  if (!user) return;
  if (user.role === "customer")
    return reply.code(403).send({ error: "Customers cannot query the database." });
  const result = await pool.query<{ table_name: string }>(
    `select table_name
     from information_schema.tables
     where table_schema = 'public' and table_type = 'BASE TABLE'
     order by table_name`,
  );
  const columns = await pool.query<{ column_name: string }>(
    `select column_name
     from information_schema.columns
     where table_schema = 'public'
     group by column_name
     order by column_name`,
  );
  return {
    tables: result.rows.map((row) => row.table_name),
    columns: columns.rows.map((row) => row.column_name),
  };
});

app.post<{ Body: { sql?: string } }>("/query", async (request, reply) => {
  const user = await requireUser(request, reply);
  if (!user) return;
  const parsed = prepareSql(request.body?.sql);
  if ("error" in parsed) return reply.code(400).send(parsed);
  const denied = permissionError(user.role, parsed.sql, parsed.keyword);
  if (denied) return reply.code(403).send({ error: denied });

  const write =
    WRITE.has(parsed.keyword) ||
    (user.role === "admin" && /\b(insert|update|delete)\b/i.test(parsed.sql));
  const client = await pool.connect();
  try {
    await client.query("begin");
    if (!write) await client.query("set transaction read only");
    const result = await client.query(parsed.sql);
    if (write) await client.query("commit");
    const rows = result.rows.slice(0, ROW_LIMIT).map((row) => {
      const copy: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(row)) copy[key] = cell(value);
      return copy;
    });
    return {
      command: result.command,
      columns: result.fields.map((field) => field.name),
      rows,
      rowCount: result.rowCount ?? rows.length,
      truncated: result.rows.length > ROW_LIMIT,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Query failed.";
    return reply.code(400).send({ error: message });
  } finally {
    await client.query("rollback").catch(() => {});
    client.release();
  }
});

const port = Number(process.env.PORT ?? 4003);
await app.listen({ port, host: "127.0.0.1" });
