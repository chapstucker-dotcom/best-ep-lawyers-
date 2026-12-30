import { build } from 'esbuild';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const result = await build({
  entryPoints: ['src/data/articles.ts'],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  logLevel: 'silent',
});

const { articles } = await import(
  'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64')
);
const fields = ['id', 'slug', 'title', 'summary', 'topic', 'readTime'];
const summaries = articles.slice(0, 6).map(article =>
  Object.fromEntries(fields.map(key => [key, article[key]]))
);
if (summaries.length !== 6 || new Set(summaries.map(a => a.slug)).size !== 6 ||
    summaries.some(a => fields.some(key => typeof a[key] !== 'string' || !a[key].trim()))) {
  throw Error('Invalid homepage guide summaries');
}

const target = 'src/data/homepageGuideSummaries.ts';
const content = '// Generated from articles.ts; do not edit manually.\n' +
  'export const homepageGuideSummaries = ' + JSON.stringify(summaries, null, 2) + ';\n';
if (!existsSync(target) || readFileSync(target, 'utf8').replace(/\r\n/g, '\n') !== content) {
  writeFileSync(target, content, 'utf8');
}
console.log('PASS: six homepage guide summaries generated from canonical article data.');
