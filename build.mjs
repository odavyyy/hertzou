import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { groups, pages, home, notFound } from './src/pages.mjs';

const OUT = 'docs', URL_BASE = 'https://odavyyy.github.io/hertzou/';
const WAVE = 'M2 28V6H16V28H27V6H35V28H42V6';
const logo = `<svg viewBox="0 0 44 34" aria-hidden="true"><path d="${WAVE}"/></svg><span>hertzou</span>`;

const layout = ({ slug, title, desc, body, script, root }) => {
  const group = groups.find((g) => g.pages.includes(slug));
  const nav = groups.map((g) => `<a href="${root}${g.pages[0]}/"${g === group ? ' aria-current="true"' : ''}>${g.name}</a>`).join('');
  const sub = group?.pages.length > 1 ? `<nav class="sub" aria-label="Testes de ${g(group)}">${group.pages.map((p) => `<a href="${root}${p}/"${p === slug ? ' aria-current="page"' : ''}>${pages[p].short}</a>`).join('')}</nav>` : '';
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="#0C2C33">
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:image" content="${URL_BASE}capa.png">
<meta name="twitter:card" content="summary_large_image">
${slug === '404' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${URL_BASE}${slug ? slug + '/' : ''}">`}
${slug === '404' ? '' : `<script type="application/ld+json">${JSON.stringify(slug ? { '@context': 'https://schema.org', '@type': 'WebApplication', name: title.split(' | ')[0], description: desc, url: `${URL_BASE}${slug}/`, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: 'pt-BR', isAccessibleForFree: true, isPartOf: { '@type': 'WebSite', name: 'Hertzou', url: URL_BASE } } : { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Hertzou', url: URL_BASE, description: desc, inLanguage: 'pt-BR' })}</script>`}
<link rel="icon" href="${root}icone.svg" type="image/svg+xml">
<link rel="preload" href="${root}fonts/chakra-petch-700-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}estilo.css">
</head>
<body data-page="${slug}">
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header class="top"><a class="logo" href="${root}" aria-label="Hertzou, início">${logo}</a>
<nav class="main" aria-label="Principal">${nav}<a class="report" href="${root}relatorio/"${slug === 'relatorio' ? ' aria-current="page"' : ''}>Relatório</a></nav></header>
${sub}
<main id="conteudo">
${body}
</main>
<footer><p>Os testes rodam no seu navegador. O Hertzou não tem cadastro e não envia seus dados nem o áudio do microfone.</p><p><a href="https://github.com/odavyyy/hertzou">Código no GitHub</a></p></footer>
${script ? `<script type="module" src="${root}js/pages/${script}.js"></script>` : ''}
</body>
</html>
`;
};
const g = (x) => x.name.toLowerCase();

const testBody = (slug, p) => {
  const all = groups.flatMap((x) => x.pages);
  const next = all[all.indexOf(slug) + 1];
  return `<div class="intro"><h1>${p.h1}</h1><p>${p.lead}</p></div>
${p.body}
<noscript><p class="note">Este teste precisa de JavaScript ligado.</p></noscript>
${p.help ? `<section class="help"><h2>Como ler o resultado</h2>${p.help}</section>` : ''}
${slug === 'relatorio' ? '' : `<nav class="next" aria-label="Continuar"><a href="../${next ?? 'relatorio'}/">Próximo: ${next ? pages[next].short : 'relatório do setup'}</a></nav>`}`;
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
cpSync('src/site', OUT, { recursive: true });
writeFileSync(`${OUT}/.nojekyll`, '');
writeFileSync(`${OUT}/index.html`, layout({ slug: '', title: 'Teste de monitor, mouse, teclado e microfone | Hertzou', desc: home.desc, body: home.body(groups, pages), script: 'inicio', root: '' }));
for (const [slug, p] of Object.entries(pages)) {
  mkdirSync(`${OUT}/${slug}`);
  writeFileSync(`${OUT}/${slug}/index.html`, layout({ slug, title: `${p.title} | Hertzou`, desc: p.desc, body: testBody(slug, p), script: p.script ?? slug, root: '../' }));
}
writeFileSync(`${OUT}/404.html`, layout({ slug: '404', title: 'Página não encontrada | Hertzou', desc: '', body: notFound, root: '/hertzou/' }));
writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', ...Object.keys(pages).map((s) => s + '/')].map((s) => `<url><loc>${URL_BASE}${s}</loc></url>`).join('')}</urlset>`);
console.log(`${Object.keys(pages).length + 2} páginas em ${OUT}/`);
