// Joins the sources and the example into one offline page.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { interviewReference } from '../src/talk.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const SCRIPTS = ['src/text.js', 'src/sha256.js', 'src/interview.js', 'src/testset.js', 'src/limits.js', 'src/work.js', 'src/profile.js', 'src/blind.js', 'src/score.js', 'src/notes.js', 'src/talk.js',
  'page/ui.js', 'page/view-interview.js', 'page/view-profile.js', 'page/view-test.js', 'page/view-result.js', 'page/app.js'];

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => s.split(/(`[^`]+`)/).map((part) => (part.startsWith('`') && part.length > 2
  ? `<code>${escape(part.slice(1, -1))}</code>`
  : escape(part).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>'))).join('');

export function markdownToHtml(text, { shift = 1, picture } = {}) {
  return text.replace(/^\n+|\s+$/g, '').split(/\n\s*\n/).map((block) => {
    const lines = block.split('\n');
    const heading = /^(#+) (.*)$/.exec(block);
    if (heading) return `<h${heading[1].length + shift}>${inline(heading[2])}</h${heading[1].length + shift}>`;
    const image = /^!\[([^\]]+)\]\(([^)]+)\)$/.exec(block);
    if (image && picture) return picture(escape(image[1]), image[2]);
    if (lines.every((l) => l.startsWith('    '))) return `<pre><code>${escape(lines.map((l) => l.slice(4)).join('\n'))}</code></pre>`;
    if (lines[0].startsWith('|')) {
      const row = (l, tag) => `<tr>${l.split('|').slice(1, -1).map((c) => `<${tag}>${inline(c.trim())}</${tag}>`).join('')}</tr>`;
      return `<div class="scroll"><table><thead>${row(lines[0], 'th')}</thead><tbody>${lines.slice(2).map((l) => row(l, 'td')).join('')}</tbody></table></div>`;
    }
    const list = /^(- |\d+\. )/.exec(lines[0]);
    if (list) {
      const items = [];
      for (const l of lines) { if (/^(- |\d+\. )/.test(l)) items.push(l.replace(/^(- |\d+\. )/, '')); else items[items.length - 1] += ' ' + l.trim(); }
      const tag = list[1] === '- ' ? 'ul' : 'ol';
      return `<${tag}>${items.map((i) => `<li>${inline(i)}</li>`).join('')}</${tag}>`;
    }
    return `<p>${inline(block)}</p>`;
  }).join('\n');
}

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

export function buildGuide() {
  const picture = (alt, path) => {
    const png = readFileSync(new URL(`docs/${path}`, root));
    return `<img width="${Math.round(png.readUInt32BE(16) / 2)}" src="data:image/png;base64,${png.toString('base64')}" alt="${alt}">`; // taken at double size
  };
  const parts = { GUIDE: markdownToHtml(read('docs/GUIDE.md'), { shift: 0, picture }), VERSION: JSON.parse(read('package.json')).version };
  return read('page/guide.html').replace(/\{\{(\w+)\}\}/g, (_, k) => parts[k]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(new URL('dist/', root), { recursive: true });
  writeFileSync(new URL('dist/Digital Understudy.html', root), buildPage());
  writeFileSync(new URL('dist/Guide.html', root), buildGuide());
  mkdirSync(new URL('skill/digital-understudy/references/', root), { recursive: true });
  writeFileSync(new URL('skill/digital-understudy/references/interview.md', root), interviewReference());
  console.log('Built dist/Digital Understudy.html, dist/Guide.html and the questions of the skill');
}
