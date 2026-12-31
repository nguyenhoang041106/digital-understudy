// Joins the sources and the example into one offline page.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const SCRIPTS = ['src/text.js', 'src/sha256.js', 'src/interview.js', 'src/testset.js', 'src/limits.js', 'src/work.js', 'src/profile.js', 'src/blind.js', 'src/score.js', 'src/notes.js',
  'page/ui.js', 'page/view-interview.js', 'page/view-profile.js', 'page/view-test.js', 'page/view-result.js', 'page/app.js'];

export function buildPage() {
  const example = `const EXAMPLE = ${JSON.stringify(JSON.parse(read('examples/example-person.json')))};`;
  const script = [example, ...SCRIPTS.map((f) => `// ${f}\n` + read(f).replace(/^import .*$/gm, '').replace(/^export /gm, ''))].join('\n');
  const names = [...script.matchAll(/^(?:const|let|function|class) (.*)$/gm)].flatMap(([, rest]) => [/^[\w$]+/.exec(rest)[0], ...[...rest.matchAll(/, ([A-Z_]{3,}) = /g)].map((m) => m[1])]);
  const twice = names.filter((n, k) => names.indexOf(n) !== k);
  if (twice.length) throw new Error(`Two files both define ${twice.join(', ')}.`);
  if (/<\/script|<!--/i.test(script)) throw new Error('A source would close the script tag early.');
  const parts = { STYLE: read('page/style.css'), SCRIPT: `'use strict';\n${script}`, VERSION: JSON.parse(read('package.json')).version };
  return read('page/template.html').replace(/\{\{(\w+)\}\}/g, (_, k) => parts[k]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(new URL('dist/', root), { recursive: true });
  writeFileSync(new URL('dist/Digital Understudy.html', root), buildPage());
  console.log('Built dist/Digital Understudy.html');
}
