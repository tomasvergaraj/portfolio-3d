// HTML que ya viene en index.html, armado con los mismos datos de la página
// (src/data). Lo usa vite.config.js.
//   cover: la portada, visible antes de que cargue JavaScript; React la reemplaza.
//   full:  todo el contenido, para quien no tiene JavaScript (y para los robots de
//          buscadores y redes que no lo ejecutan). Va dentro de <noscript>.
import { CONTACT, PROFILE, SITE_2D, SITE_URL as DEFAULT_URL, TOOLS } from '../src/data/profile.js'
import { PROJECTS } from '../src/data/projects.js'

// Con un dominio propio en Vercel, se usa ese sin tocar el código: Vercel lo informa al
// compilar. Si no, la dirección de siempre.
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL
const SITE_URL = domain && !domain.endsWith('.vercel.app') ? `https://${domain}/` : DEFAULT_URL
const OG_IMAGE = `${SITE_URL}og-isla.jpg`

const p = PROFILE.es
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const plain = (s) => esc(s.replace(/\*\*/g, ''))
const each = (list, f) => list.map(f).join('')

const cover = `<div class="sky"></div><main class="cover"><div class="cover-in">
<h1>${esc(p.name)}</h1><p class="cover-role">${esc(p.role)}</p><p class="cover-pitch">${esc(p.pitch)}</p>
<div class="cover-act"><a class="btn-primary" href="#proyectos">Ver proyectos</a></div>
<div class="cover-links"><a href="${SITE_2D}">Versión rápida en 2D</a></div>
</div></main>`

const full = `<style>html,body,#root{height:auto}body{overflow:auto;background:#fbf8f2}.cover,.sky{position:static;width:auto}.sky{display:none}.plain{max-width:720px;margin:0 auto;padding:24px;line-height:1.6}</style>
<div class="plain">
<section id="sobre-mi"><h2>Sobre mí</h2>${each(p.about.paragraphs, (x) => `<p>${plain(x)}</p>`)}</section>
<section id="proyectos"><h2>Proyectos</h2>${each(
  PROJECTS,
  (x) =>
    `<article id="proyectos/${x.slug}"><h3>${esc(x.name)}</h3><p>${esc(x.es.summary)}</p><p>${esc(x.es.solution)}</p><p>${esc(x.stack.join(' · '))}</p><p>${[
      x.live && `<a href="${x.live}">Ver en línea</a>`,
      x.repo && `<a href="${x.repo}">Ver código</a>`,
    ]
      .filter(Boolean)
      .join(' · ')}</p></article>`
)}</section>
<section id="stack"><h2>Stack</h2><ul>${each(TOOLS, (g, i) => `<li>${esc(p.stack.groups[i])}: ${esc(g.items.join(', '))}</li>`)}</ul></section>
<section id="experiencia"><h2>Experiencia</h2>${each(p.experience.items, (x) => `<h3>${esc(x.role)}, ${esc(x.org)}</h3><p>${esc(x.when)}. ${esc(x.text)}</p>`)}</section>
<section id="contacto"><h2>Contacto</h2><p><a href="mailto:${CONTACT.email}">${CONTACT.email}</a> · <a href="${CONTACT.phoneHref}">${CONTACT.phoneDisplay}</a> · <a href="${CONTACT.linkedin}">LinkedIn</a> · <a href="${CONTACT.github}">GitHub</a> · <a href="${CONTACT.cv}">CV</a></p></section>
</div>`

const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: p.name,
  jobTitle: p.role,
  url: SITE_URL,
  image: OG_IMAGE,
  email: `mailto:${CONTACT.email}`,
  address: { '@type': 'PostalAddress', addressLocality: 'Quillota', addressCountry: 'CL' },
  worksFor: [
    { '@type': 'Organization', name: 'Laudus' },
    { '@type': 'Organization', name: 'Nexo Software SpA', url: CONTACT.nexo },
  ],
  sameAs: [CONTACT.github, CONTACT.linkedin, CONTACT.instagram, SITE_2D],
}

const title = `${p.name} — ${p.role}`
const head = `<title>${esc(title)}</title>
    <meta name="description" content="${esc(p.pitch)}" />
    <link rel="canonical" href="${SITE_URL}" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="es_CL" />
    <meta property="og:site_name" content="${esc(p.name)}" />
    <meta property="og:url" content="${SITE_URL}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(p.pitch)}" />
    <meta property="og:image" content="${OG_IMAGE}" />
    <meta property="og:image:secure_url" content="${OG_IMAGE}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Isla 3D del portafolio de ${esc(p.name)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content="${OG_IMAGE}" />
    <script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>`

// Los mismos datos en /contenido.json, para que el portafolio 2D los tome de aquí.
const content = { contact: CONTACT, profile: PROFILE, tools: TOOLS, projects: PROJECTS }

// Plugin de Vite: llena las marcas <!--head-->, <!--cover--> y <!--full--> de index.html.
export const staticHtml = () => ({
  name: 'static-html',
  generateBundle() {
    const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source })
    emit('contenido.json', JSON.stringify(content, null, 2))
    emit('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`)
    emit(
      'sitemap.xml',
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE_URL}</loc></url>\n</urlset>\n`
    )
  },
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html
        .replace('<!--head-->', () => head)
        .replace('<!--cover-->', () => cover)
        .replace('<!--full-->', () => `<noscript>${full}</noscript>`),
  },
})
