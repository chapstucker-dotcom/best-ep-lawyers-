import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { sitemapUrls, publicPaths, normalizeLink } from './policy.mjs';

const virtualId = 'virtual:epbl-canonical-public-links';
const resolvedId = '\0' + virtualId;
const helper = '__epblNormalizePublicLink';

// AST-only transform: actual anchor hrefs and imported React Router Link/
// NavLink to attributes. NOT route definitions, navigation, hooks, data,
// canonical tags, schemas, or arbitrary string literals.
export function transformLinks(code, filename, paths) {
  if (!/\.(tsx|jsx)$/.test(filename)) return null;
  const source = ts.createSourceFile(filename, code, ts.ScriptTarget.Latest, true,
    filename.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.JSX);
  if (source.parseDiagnostics.length) throw Error('Cannot parse JSX for canonical links: ' + filename);
  const routerLinks = new Set();
  for (const stmt of source.statements) {
    if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteral(stmt.moduleSpecifier) ||
        stmt.moduleSpecifier.text !== 'react-router-dom') continue;
    const bindings = stmt.importClause?.namedBindings;
    if (bindings && ts.isNamedImports(bindings)) {
      for (const item of bindings.elements) {
        if (['Link', 'NavLink'].includes((item.propertyName ?? item.name).text)) routerLinks.add(item.name.text);
      }
    }
  }
  const edits = [];
  let runtime = false;
  function visit(node) {
    if (ts.isJsxAttribute(node) && node.initializer && ts.isIdentifier(node.name)) {
      const tag = node.parent.parent.tagName;
      const name = node.name.text;
      if (tag && ts.isIdentifier(tag) &&
          ((tag.text === 'a' && name === 'href') || (routerLinks.has(tag.text) && name === 'to'))) {
        const init = node.initializer;
        if (ts.isStringLiteral(init)) {
          const raw = code.slice(init.getStart(source)+1, init.getEnd()-1);
          const next = normalizeLink(raw, paths);
          if (raw !== next) edits.push([init.getStart(source)+1, init.getEnd()-1, next]);
        } else if (ts.isJsxExpression(init) && init.expression) {
          const expr = init.expression;
          if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) {
            const next = normalizeLink(expr.text, paths);
            if (next !== expr.text) edits.push([expr.getStart(source), expr.getEnd(), JSON.stringify(next)]);
          } else {
            // Leave object/relative/external/private targets unchanged at runtime.
            const start = expr.getStart(source), end = expr.getEnd();
            edits.push([start, end, helper + '((' + code.slice(start,end) + '))']);
            runtime = true;
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  if (!edits.length) return null;
  if (runtime) {
    if (code.includes(helper)) throw Error('Canonical link helper name conflict: ' + filename);
    // Preserve top-level directives, if any.
    let offset = code.charCodeAt(0) === 0xfeff ? 1 : 0;
    for (const statement of source.statements) {
      if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) break;
      offset = statement.getEnd();
    }
    edits.push([offset, offset, '\nimport { normalizePublicLink as ' + helper + ' } from "' + virtualId + '";\n']);
  }
  edits.sort((a,b) => b[0]-a[0] || b[1]-a[1]);
  let result = code, boundary = code.length;
  for (const [start,end,replacement] of edits) {
    if (end > boundary) throw Error('Overlapping JSX edits: ' + filename);
    result = result.slice(0,start) + replacement + result.slice(end);
    boundary = start;
  }
  return { code: result, map: null };
}

export default function canonicalPublicLinks() {
  let root, paths;
  return {
    name: 'epbl-canonical-public-links',
    enforce: 'pre',
    configResolved(config) {
      root = resolve(config.root).replace(/\\/g, '/');
      paths = new Set(publicPaths(sitemapUrls(readFileSync(resolve(config.root,'public/sitemap.xml'),'utf8'))));
      if (!paths.size) throw Error('No canonical public link targets');
    },
    resolveId(id) { return id === virtualId ? resolvedId : null; },
    load(id) {
      if (id !== resolvedId) return null;
      return 'const paths = new Set(' + JSON.stringify([...paths]) + ');\n' +
        normalizeLink.toString() + '\nexport function normalizePublicLink(value) { return normalizeLink(value, paths); }';
    },
    transform(code,id) {
      const file = id.split('?')[0].replace(/\\/g,'/');
      if (!file.startsWith(root + '/src/') || !/\.(tsx|jsx)$/.test(file)) return null;
      return transformLinks(code,file,paths);
    },
  };
}
