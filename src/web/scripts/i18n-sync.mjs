/**
 * Keeps the translations in step with messages/es.json (the source language).
 *
 *   node scripts/i18n-sync.mjs check            -> lists missing or outdated keys, exit 1 if any
 *   node scripts/i18n-sync.mjs extract <dir>    -> writes <dir>/<locale>.json with the Spanish texts to translate
 *   node scripts/i18n-sync.mjs merge <dir>      -> merges <dir>/<locale>.json into messages/<locale>.json
 *                                                 and drops keys that no longer exist in Spanish
 *
 * A key is "missing" when it does not exist, when its type differs, or (for lists) when the number
 * of items or the item keys differ from Spanish. Placeholders such as {year} and tags such as <link>
 * must be kept by the translation; merge refuses files that drop them.
 */
import fs from "node:fs";
import path from "node:path";

const DIR = path.resolve("messages");
const SOURCE = "es";
const LOCALES = ["en", "ca", "eu", "gl"];
const read = (l) => JSON.parse(fs.readFileSync(path.join(DIR, `${l}.json`), "utf8"));
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function shape(v) {
  if (Array.isArray(v)) return `[${v.map(shape).join(",")}]`;
  if (isObj(v)) return `{${Object.keys(v).sort().map((k) => `${k}:${shape(v[k])}`).join(",")}}`;
  return typeof v;
}

/** Part of `src` that `dst` lacks (whole lists are re-sent when their shape changed). */
function missing(src, dst) {
  const out = {};
  for (const [k, v] of Object.entries(src)) {
    if (isObj(v) && isObj(dst?.[k])) {
      const sub = missing(v, dst[k]);
      if (Object.keys(sub).length) out[k] = sub;
    } else if (dst?.[k] === undefined || shape(v) !== shape(dst[k])) {
      out[k] = v;
    }
  }
  return out;
}

function merge(base, extra) {
  const out = { ...base };
  for (const [k, v] of Object.entries(extra)) out[k] = isObj(v) && isObj(base[k]) ? merge(base[k], v) : v;
  return out;
}

/** Drops keys that no longer exist in Spanish (only inside objects; lists are kept as translated). */
function prune(src, dst) {
  if (!isObj(src) || !isObj(dst)) return dst;
  const out = {};
  for (const k of Object.keys(dst)) if (k in src) out[k] = prune(src[k], dst[k]);
  return out;
}

/** Keeps the key order of Spanish so the files stay easy to compare. */
function order(src, dst) {
  if (!isObj(src) || !isObj(dst)) return dst;
  const out = {};
  for (const k of Object.keys(src)) if (k in dst) out[k] = order(src[k], dst[k]);
  for (const k of Object.keys(dst)) if (!(k in out)) out[k] = dst[k];
  return out;
}

function tokens(s) {
  return (s.match(/\{[a-zA-Z0-9_]+\}|<\/?[a-z]+>/g) ?? []).sort().join(" ");
}

function checkTokens(src, dst, at = "") {
  const errors = [];
  if (typeof src === "string") {
    if (typeof dst !== "string") errors.push(`${at}: not a text`);
    else if (tokens(src) !== tokens(dst)) errors.push(`${at}: placeholders ${tokens(src)} vs ${tokens(dst)}`);
  } else if (Array.isArray(src) || isObj(src)) {
    for (const k of Object.keys(src)) {
      if (dst?.[k] === undefined) errors.push(`${at}.${k}: missing`);
      else errors.push(...checkTokens(src[k], dst[k], `${at}.${k}`));
    }
  }
  return errors;
}

const count = (o) => (isObj(o) || Array.isArray(o) ? Object.values(o).reduce((n, v) => n + count(v), 0) : 1);
const [cmd, dirArg] = process.argv.slice(2);
const es = read(SOURCE);

if (cmd === "check") {
  let bad = 0;
  for (const l of LOCALES) {
    const m = missing(es, read(l));
    const n = count(m);
    bad += n;
    console.log(`${l}: ${n === 0 ? "complete" : `${n} texts missing in ${Object.keys(m).join(", ")}`}`);
  }
  process.exit(bad ? 1 : 0);
} else if (cmd === "extract") {
  fs.mkdirSync(dirArg, { recursive: true });
  for (const l of LOCALES) {
    const m = missing(es, read(l));
    fs.writeFileSync(path.join(dirArg, `${l}.json`), `${JSON.stringify(m, null, 2)}\n`);
    console.log(`${l}: ${count(m)} texts -> ${path.join(dirArg, `${l}.json`)}`);
  }
} else if (cmd === "merge") {
  let failed = false;
  for (const l of LOCALES) {
    const file = path.join(dirArg, `${l}.json`);
    if (!fs.existsSync(file)) continue;
    const todo = missing(es, read(l));
    const done = JSON.parse(fs.readFileSync(file, "utf8"));
    const errors = checkTokens(todo, done, l);
    if (errors.length) {
      failed = true;
      console.log(`${l}: NOT merged\n  ${errors.slice(0, 20).join("\n  ")}`);
      continue;
    }
    const next = order(es, prune(es, merge(read(l), done)));
    fs.writeFileSync(path.join(DIR, `${l}.json`), `${JSON.stringify(next, null, 2)}\n`);
    console.log(`${l}: merged ${count(done)} texts`);
  }
  process.exit(failed ? 1 : 0);
} else {
  console.log("usage: node scripts/i18n-sync.mjs check | extract <dir> | merge <dir>");
  process.exit(2);
}
