// Testes da montagem da página: node tests/build.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { render, escapeHtml, validate, build, buildAll } from '../build.mjs';
import { jsonLd } from '../paginas.mjs';

let passed = 0;
const test = (name, fn) => { fn(); passed += 1; console.log(`ok - ${name}`); };
const content = JSON.parse(readFileSync(new URL('../content/site.json', import.meta.url), 'utf8'));

test('escapa texto que quebraria o HTML', () => {
  assert.equal(escapeHtml('<b>"A & B"</b>'), '&lt;b&gt;&quot;A &amp; B&quot;&lt;/b&gt;');
});

test('preenche campos e repete listas', () => {
  const html = render('<h1>{{a.t}}</h1>{{#each a.l}}<i>{{n}}</i>{{/each}}', { a: { t: 'Oi', l: [{ n: '1' }, { n: '2' }] } });
  assert.equal(html, '<h1>Oi</h1><i>1</i><i>2</i>');
});

test('recusa campo que falta, dizendo qual', () => {
  assert.throws(() => render('{{a.b}}', { a: {} }), /a\.b/);
});

test('recusa lista vazia', () => {
  assert.throws(() => render('{{#each l}}x{{/each}}', { l: [] }), /ao menos um item/);
});

test('aponta título vazio, e-mail e endereço de formulário errados', () => {
  const bad = structuredClone(content);
  bad.inicio.titulo = ' ';
  bad.orcamento.email = 'sem-arroba';
  bad.orcamento.endereco_formulario = 'http://x';
  const problems = validate(bad).join(' ');
  assert.match(problems, /inicio\.titulo/);
  assert.match(problems, /não parece um e-mail/);
  assert.match(problems, /https:\/\//);
});

test('o conteúdo atual passa na validação', () => {
  assert.deepEqual(validate(content), []);
});

test('a página montada é a que está publicada', () => {
  assert.equal(build(), readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
});

test('não sobra nenhum {{campo}} na página', () => {
  assert.doesNotMatch(build(), /\{\{/);
});

// SEO: páginas de serviço, blog, dados para o Google e sitemap
const files = buildAll();
const pages = files.filter(([f]) => f.endsWith('.html'));
const ldBlocks = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

test('todos os arquivos gerados estão em dia no disco', () => {
  files.forEach(([file, html]) => assert.equal(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), html, file));
});

test('o JSON-LD não deixa texto fechar a tag script', () => {
  assert.doesNotMatch(jsonLd({ a: '</script><b>' }), /<\/script><b>/);
  assert.deepEqual(JSON.parse(jsonLd({ a: '</script>' }).replace(/^<script[^>]*>|<\/script>$/g, '')), { a: '</script>' });
});

test('cada página tem dados para o Google válidos', () => {
  pages.forEach(([file, html]) => {
    const blocks = ldBlocks(html);
    assert.ok(blocks.length >= 1, file);
    blocks.forEach((b) => assert.equal(b['@context'], 'https://schema.org', file));
  });
});

test('a página inicial descreve a empresa, os serviços e as perguntas', () => {
  const types = ldBlocks(build())[0]['@graph'].map((n) => n['@type']);
  assert.deepEqual(types, ['ProfessionalService', 'WebSite', 'FAQPage']);
});

test('cada página tem título único, uma só h1 e canonical com o próprio endereço', () => {
  const titles = new Set();
  pages.forEach(([file, html]) => {
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    assert.ok(!titles.has(title), `título repetido: ${title}`);
    titles.add(title);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, file);
    const expected = `https://vitrineestudio.com.br/${file.replace(/index\.html$/, '')}`;
    assert.match(html, new RegExp(`<link rel="canonical" href="${expected}">`), file);
    assert.doesNotMatch(html, /\{\{|<!-- (dados-google|links-paginas) -->/, file);
  });
});

test('o sitemap lista todas as páginas, e o robots aponta para ele', () => {
  const map = files.find(([f]) => f === 'sitemap.xml')[1];
  pages.forEach(([file]) => assert.match(map, new RegExp(`<loc>https://vitrineestudio.com.br/${file.replace(/index\.html$/, '')}</loc>`), file));
  assert.match(readFileSync(new URL('../robots.txt', import.meta.url), 'utf8'), /^Sitemap: https:\/\/vitrineestudio\.com\.br\/sitemap\.xml$/m);
});

test('a página inicial tem link para todas as páginas novas', () => {
  const home = build();
  pages.filter(([f]) => f !== 'index.html').forEach(([file]) => assert.ok(home.includes(`href="/${file.replace(/index\.html$/, '')}"`), file));
});

test('a publicação copia as pastas novas e o sitemap', () => {
  const yml = readFileSync(new URL('../.github/workflows/publicar.yml', import.meta.url), 'utf8');
  const copy = yml.split(/\r?\n/).find((line) => line.trim().startsWith('cp -r ')).trim().split(/\s+/);
  ['sitemap.xml', 'servicos', 'blog'].forEach((item) => assert.ok(copy.includes(item), item));
});

console.log(`${passed} testes passaram`);
