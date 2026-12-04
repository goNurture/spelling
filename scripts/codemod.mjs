#!/usr/bin/env node
// First-pass codemod for an app adopting @gonurture/spelling.
//
//   node node_modules/@gonurture/spelling/scripts/codemod.mjs src/**/*.tsx [--dry]
//
// Wraps every piece of JSX text that has a British spelling in <Sp>…</Sp> and
// adds the import. <Sp> works in server and client components alike, and adds
// no DOM. It does not touch attributes or plain strings: run the lint rule
// afterwards (spelling/wrap-copy) and wrap what it lists with sp(), choosing
// useSp() in client components or speller(spelling) on the server.
//
// Needs `typescript`, which every app adopting this already has.

import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

import { hasBritishSpelling } from "../dist/src/index.js";

const require = createRequire(resolve(process.cwd(), "package.json"));
const ts = require("typescript");

const IMPORT_FROM = "@gonurture/spelling/react";
const args = process.argv.slice(2);
const dry = args.includes("--dry");
const files = args.filter((a) => !a.startsWith("--"));

let changedFiles = 0;
let wrapped = 0;

for (const file of files) {
  const text = readFileSync(file, "utf8");
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const edits = [];

  const visit = (node) => {
    if (ts.isJsxText(node) && hasBritishSpelling(node.text) && !insideSp(node)) {
      const start = node.getFullStart();
      const raw = text.slice(start, node.getEnd());
      const lead = raw.match(/^\s*/)[0];
      const trail = raw.match(/\s*$/)[0];
      const inner = raw.slice(lead.length, raw.length - trail.length);
      edits.push({
        start: start + lead.length,
        end: start + lead.length + inner.length,
        text: `<Sp>${inner}</Sp>`,
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  if (edits.length === 0) continue;

  let out = text;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
  }
  out = addImport(out, source);

  changedFiles += 1;
  wrapped += edits.length;
  if (!dry) writeFileSync(file, out);
}

console.log(`${dry ? "Would wrap" : "Wrapped"} ${wrapped} pieces of JSX text in ${changedFiles} files.`);

function insideSp(node) {
  const parent = node.parent;
  return ts.isJsxElement(parent) && parent.openingElement.tagName.getText() === "Sp";
}

function addImport(out, source) {
  const already = source.statements.some(
    (s) =>
      ts.isImportDeclaration(s) &&
      s.moduleSpecifier.text === IMPORT_FROM &&
      /\bSp\b/.test(s.importClause?.getText() ?? ""),
  );
  if (already) return out;
  const line = `import { Sp } from "${IMPORT_FROM}";\n`;
  // After a "use client" / "use server" directive and any leading imports.
  const imports = source.statements.filter(ts.isImportDeclaration);
  const anchor = imports.at(-1) ?? source.statements.find(isDirective);
  if (!anchor) return line + out;
  // Edits were made after the anchor, so its offsets are still valid.
  const at = anchor.getEnd();
  return `${out.slice(0, at)}\n${line.trimEnd()}${out.slice(at)}`;
}

function isDirective(statement) {
  return ts.isExpressionStatement(statement) && ts.isStringLiteral(statement.expression);
}
