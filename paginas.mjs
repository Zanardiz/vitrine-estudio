// Monta as páginas de serviço, o blog, os dados para o Google (JSON-LD) e o sitemap.xml.
// Os textos vêm de content/paginas.json; o build.mjs chama buildPaginas() e grava os arquivos.
import { escapeHtml as esc } from './build.mjs';

export const SITE = 'https://vitrineestudio.com.br';
const INSTAGRAM = 'https://www.instagram.com/vitrineestudio.sites/';
const EMPRESA_ID = `${SITE}/#empresa`;
const ARROW = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const url = (slug) => `${SITE}/${slug ? `${slug}/` : ''}`;

// JSON dentro de <script>: "<" vira \u003c para nenhum texto fechar a tag antes da hora
export const jsonLd = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

export function empresa(site) {
  return {
    '@type': 'ProfessionalService',
    '@id': EMPRESA_ID,
    name: 'Vitrine Estúdio',
    url: `${SITE}/`,
    image: `${SITE}/share.jpg`,
    email: site.orcamento.email,
    description: site.seo.descricao,
    address: { '@type': 'PostalAddress', addressRegion: 'RS', addressCountry: 'BR' },
    areaServed: { '@type': 'Country', name: 'Brasil' },
    sameAs: [INSTAGRAM],
    knowsAbout: ['Criação de sites', 'Otimização de sites', 'SEO', 'WordPress', 'Velocidade de sites'],
  };
}

const faqLd = (itens) => ({
  '@type': 'FAQPage',
  mainEntity: itens.map((i) => ({ '@type': 'Question', name: i.pergunta, acceptedAnswer: { '@type': 'Answer', text: i.resposta } })),
});

const servicoLd = (s) => ({ '@type': 'Service', name: s.nome, url: url(s.slug), description: s.descricao, provider: { '@id': EMPRESA_ID }, areaServed: { '@type': 'Country', name: 'Brasil' } });

const trilhaLd = (passos) => ({
  '@type': 'BreadcrumbList',
  itemListElement: passos.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.nome, item: p.url })),
});

// Dados da página inicial: a empresa, o site, o catálogo de serviços e as perguntas
export function homeJsonLd(site, paginas) {
  const catalogo = { '@type': 'OfferCatalog', name: 'Serviços', itemListElement: paginas.servicos.map((s) => ({ '@type': 'Offer', itemOffered: servicoLd(s) })) };
  const graph = [
    { ...empresa(site), hasOfferCatalog: catalogo },
    { '@type': 'WebSite', '@id': `${SITE}/#site`, url: `${SITE}/`, name: 'Vitrine Estúdio', inLanguage: 'pt-BR', publisher: { '@id': EMPRESA_ID } },
    faqLd(site.perguntas.itens),
  ];
  return jsonLd({ '@context': 'https://schema.org', '@graph': graph });
}

function head({ titulo, descricao, endereco, tipo, ld }) {
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
<link rel="canonical" href="${endereco}">
<meta property="og:url" content="${endereco}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:type" content="${tipo}">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="Vitrine Estúdio">
<meta property="og:image" content="${SITE}/share.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0a0a0a">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/schibsted-grotesk-v7.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/v9.css?v=15">
<link rel="stylesheet" href="/css/paginas.css?v=1">
<script>document.documentElement.classList.add('js')</script>
${ld}
</head>`;
}

function barra() {
  return `<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<canvas class="ash" aria-hidden="true" data-ash></canvas>
<header class="bar" data-bar>
  <a class="bar__logo" href="/" aria-label="Vitrine Estúdio, início">Vitrine<span>Estúdio</span></a>
  <nav class="bar__nav" aria-label="Páginas">
    <a href="/#trabalhos">Trabalhos</a>
    <a href="/servicos/criacao-de-sites/">Serviços</a>
    <a href="/blog/">Dicas</a>
  </nav>
  <a class="btn btn--primary btn--small" href="/#pedido">Pedir prévia</a>
</header>`;
}

// Links para todas as páginas novas: ajudam o Google a achar cada uma
export function linksPaginas(paginas) {
  const links = [...paginas.servicos.map((s) => [s.slug, s.nome]), ['blog', 'Dicas para o seu site'], ...paginas.artigos.map((a) => [a.slug, a.h1])];
  return links.map(([slug, nome]) => `<a href="/${slug}/">${esc(nome)}</a>`).join('\n    ');
}

function rodape(site, paginas) {
  return `<footer class="foot">
  <a class="foot__big" href="/#pedido">${esc(site.rodape.titulo)} ${ARROW}</a>
  <p class="foot__lead">${esc(site.rodape.texto)}</p>
  <nav class="foot__nav" aria-label="Serviços e dicas">
    ${linksPaginas(paginas)}
  </nav>
  <div class="foot__row">
    <span><b>Vitrine Estúdio</b> · ${esc(site.rodape.frase)}<br>Atendo todo o Brasil · <a href="mailto:${esc(site.orcamento.email)}">${esc(site.orcamento.email)}</a></span>
    <span>© 2026 Vitrine Estúdio · <a href="/privacidade.html">Privacidade</a> · <a href="/credits.html">Créditos das fotos</a></span>
  </div>
</footer>`;
}

function trilha(passos) {
  const itens = passos.map((p, i) => (i === passos.length - 1 ? `<li aria-current="page">${esc(p.nome)}</li>` : `<li><a href="${p.url.replace(SITE, '')}">${esc(p.nome)}</a></li>`));
  return `<nav class="crumbs" aria-label="Você está em"><ol>${itens.join('')}</ol></nav>`;
}

function secao(s) {
  const paragrafos = (s.paragrafos ?? []).map((p) => `<p>${esc(p)}</p>`).join('\n      ');
  const lista = s.lista ? `<ul>${s.lista.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '';
  const externo = s.link && /^https?:/.test(s.link.href) ? ' target="_blank" rel="noopener"' : '';
  const link = s.link ? `<p><a class="prose__go" href="${esc(s.link.href)}"${externo}>${esc(s.link.texto)} ${ARROW}</a></p>` : '';
  return `<section>
      <h2>${esc(s.titulo)}</h2>
      ${paragrafos}${lista}${link}
    </section>`;
}

function perguntas(itens) {
  if (!itens?.length) return '';
  const lista = itens.map((i) => `<details><summary>${esc(i.pergunta)}<i aria-hidden="true"></i></summary><p>${esc(i.resposta)}</p></details>`).join('\n      ');
  return `<section class="faq page__faq" aria-labelledby="faq-h">
    <h2 id="faq-h">Perguntas</h2>
    <div class="faq__list">
      ${lista}
    </div>
  </section>`;
}

function chamada(texto) {
  return `<aside class="cta" aria-label="Pedir prévia">
    <p>${esc(texto)}</p>
    <a class="btn btn--primary" href="/#pedido">Pedir minha prévia grátis</a>
  </aside>`;
}

function relacionados(titulo, itens) {
  const links = itens.map((i) => `<li><a href="/${i.slug}/"><b>${esc(i.h1)}</b>${i.resumo ? `<span>${esc(i.resumo)}</span>` : ''}</a></li>`).join('');
  return `<section class="related" aria-labelledby="rel-h"><h2 id="rel-h">${esc(titulo)}</h2><ul>${links}</ul></section>`;
}

function pagina({ site, paginas, meta, passos, rotulo, h1, intro, data, corpo }) {
  const quando = data ? ` · <time datetime="${data}">${data.split('-').reverse().join('/')}</time>` : '';
  return `${head(meta)}
<body>
${barra()}
<main id="conteudo" class="page">
  <header class="page__head">
    ${trilha(passos)}
    <p class="page__kicker">${esc(rotulo)}${quando}</p>
    <h1>${esc(h1)}</h1>
    <p class="page__lead">${esc(intro)}</p>
  </header>
  ${corpo}
</main>
${rodape(site, paginas)}
<script src="/js/v9.js?v=2" defer></script>
</body>
</html>
`;
}

const INICIO = { nome: 'Início', url: `${SITE}/` };

export function renderServico(s, site, paginas) {
  const passos = [INICIO, { nome: 'Serviços', url: url('servicos/criacao-de-sites') }, { nome: s.nome, url: url(s.slug) }];
  const graph = [servicoLd(s), trilhaLd(passos), ...(s.perguntas?.length ? [faqLd(s.perguntas)] : [])];
  const ld = jsonLd({ '@context': 'https://schema.org', '@graph': graph });
  const outros = paginas.servicos.filter((o) => o.slug !== s.slug);
  const corpo = `<div class="prose">
    ${s.secoes.map(secao).join('\n    ')}
  </div>
  ${perguntas(s.perguntas)}
  ${chamada('A prévia é grátis: você vê o site pronto e só paga se aprovar.')}
  ${relacionados('Outros serviços', outros)}`;
  const meta = { titulo: s.titulo, descricao: s.descricao, endereco: url(s.slug), tipo: 'website', ld };
  return pagina({ site, paginas, meta, passos, rotulo: s.rotulo, h1: s.h1, intro: s.intro, corpo });
}

export function renderArtigo(a, site, paginas) {
  const passos = [INICIO, { nome: 'Dicas', url: url('blog') }, { nome: a.h1, url: url(a.slug) }];
  const artigo = { '@type': 'BlogPosting', headline: a.h1, description: a.descricao, datePublished: a.data, dateModified: a.data, inLanguage: 'pt-BR', mainEntityOfPage: url(a.slug), image: `${SITE}/share.jpg`, author: { '@id': EMPRESA_ID }, publisher: { '@id': EMPRESA_ID } };
  const ld = jsonLd({ '@context': 'https://schema.org', '@graph': [artigo, trilhaLd(passos), empresa(site)] });
  const outros = paginas.artigos.filter((o) => o.slug !== a.slug);
  const corpo = `<article class="prose">
    ${a.secoes.map(secao).join('\n    ')}
  </article>
  ${chamada(a.fim)}
  ${relacionados('Mais dicas', outros)}`;
  const meta = { titulo: a.titulo, descricao: a.descricao, endereco: url(a.slug), tipo: 'article', ld };
  return pagina({ site, paginas, meta, passos, rotulo: 'Dicas', h1: a.h1, intro: a.intro, data: a.data, corpo });
}

export function renderBlog(site, paginas) {
  const b = paginas.blog;
  const passos = [INICIO, { nome: 'Dicas', url: url('blog') }];
  const blog = { '@type': 'Blog', name: b.h1, url: url('blog'), inLanguage: 'pt-BR', publisher: { '@id': EMPRESA_ID } };
  const ld = jsonLd({ '@context': 'https://schema.org', '@graph': [blog, trilhaLd(passos), empresa(site)] });
  const corpo = `${relacionados('Todas as dicas', paginas.artigos)}
  ${chamada('Quer que eu olhe o seu site? A prévia é grátis.')}`;
  const meta = { titulo: b.titulo, descricao: b.descricao, endereco: url('blog'), tipo: 'website', ld };
  return pagina({ site, paginas, meta, passos, rotulo: 'Blog', h1: b.h1, intro: b.intro, corpo });
}

export function sitemap(paginas, hoje) {
  const entradas = [
    { slug: '', data: hoje },
    ...paginas.servicos.map((s) => ({ slug: s.slug, data: hoje })),
    { slug: 'blog', data: hoje },
    ...paginas.artigos.map((a) => ({ slug: a.slug, data: a.data })),
  ];
  const linhas = entradas.map((e) => `  <url><loc>${url(e.slug)}</loc><lastmod>${e.data}</lastmod></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${linhas}\n</urlset>\n`;
}

// Arquivos a gravar: [caminho a partir da raiz do site, conteúdo]
export function buildPaginas(site, paginas, hoje) {
  return [
    ...paginas.servicos.map((s) => [`${s.slug}/index.html`, renderServico(s, site, paginas)]),
    ['blog/index.html', renderBlog(site, paginas)],
    ...paginas.artigos.map((a) => [`${a.slug}/index.html`, renderArtigo(a, site, paginas)]),
    ['sitemap.xml', sitemap(paginas, hoje)],
  ];
}
