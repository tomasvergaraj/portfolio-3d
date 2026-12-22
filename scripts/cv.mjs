// Genera el CV en PDF (public/CV_Tomas_Vergara_FullStack.pdf) desde este archivo.
// Uso: node scripts/cv.mjs   (requiere Playwright con Chromium; CHROMIUM=/ruta usa otro)
// Los datos de contacto salen de src/data/profile.js; el correo del CV es el personal.
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { CONTACT, SITE_2D, SITE_URL } from '../src/data/profile.js'

const { chromium } = createRequire(import.meta.url)('playwright')
const OUT = fileURLToPath(new URL('../public' + CONTACT.cv, import.meta.url))
const EMAIL = 'tomas.dv.j@hotmail.com'

const jobs = [
  {
    role: 'Full-Stack Developer',
    org: 'Laudus',
    when: '2026 – Presente',
    points: ['Desarrollo full-stack en un ERP/POS SaaS.'],
  },
  {
    role: 'Fundador y Desarrollador Full-Stack',
    org: 'Nexo Software SpA · Quillota, Chile',
    when: '2023 – Presente',
    points: [
      'Plataforma de facturación electrónica (DTE) en producción ante el SII: timbre, firma digital, folios y libros de compra y venta, con Java 21, Spring Boot y PostgreSQL.',
      'Productos SaaS multiempresa con autenticación segura e integración de pagos (Transbank/Webpay), con Next.js, React y TypeScript.',
      'Backends con FastAPI y Node.js, APIs REST y modelos de datos en PostgreSQL con Prisma y Drizzle.',
      'Despliegue y administración con Docker sobre VPS Linux y Cloudflare, con Nginx y Caddy.',
    ],
  },
  {
    role: 'Técnico TIC y Desarrollador de Sistemas Internos',
    org: 'Hospital Biprovincial Quillota–Petorca · Quillota, Chile',
    when: '2021 – 2026',
    points: [
      'Plataforma de seguimiento de rutas para hospitalización domiciliaria, con geolocalización y optimización de rutas mediante OR-Tools (React, FastAPI y PostgreSQL).',
      'Sistema de gestión de horas extraordinarias (FastAPI y Next.js), con OCR para digitalizar documentos en PDF y generación automática de planillas oficiales.',
      'Fichas y formularios clínicos para un entorno de alta seguridad sin conexión a internet, con validación de RUT, autenticación TOTP, registro de auditoría e integridad de documentos.',
      'Mantención y nuevas funcionalidades de un ERP hospitalario en PHP, JavaScript y PostgreSQL.',
    ],
  },
]

const projects = [
  ['Nexo Factura', 'Facturación electrónica para Chile, autorizada por el SII. Emite 6 tipos de documento y tiene más de 300 pruebas automáticas.', 'Java 21 · Spring Boot · React · PostgreSQL'],
  ['Hambuscador', 'Buscador y ranking con más de 1.450 hamburgueserías en las 16 regiones, con búsqueda geográfica y mapa propio. hambuscador.cl', 'Next.js · PostGIS · Drizzle · MapLibre'],
  ['Navaxa', 'SaaS para barberías: agenda, historial visual de cortes, comisiones y recomendación con IA. navaxa.cl', 'Next.js · Prisma · Claude API · Turborepo'],
  ['Nexo Fitness', 'SaaS para gimnasios: socios, planes, clases y pagos integrados. nexofitness.cl', 'React · TypeScript · FastAPI · PostgreSQL · Webpay'],
]

const skills = [
  ['Frontend', 'React, Next.js (App Router), Vite, TypeScript, Astro, Tailwind CSS, PWA'],
  ['Backend', 'Java, Spring Boot, Python, FastAPI, Node.js, PHP, APIs REST, Auth.js, OR-Tools'],
  ['Bases de datos', 'PostgreSQL, PostGIS, SQLite, Redis, Prisma, Drizzle ORM, SQL'],
  ['DevOps e infraestructura', 'Docker, Docker Compose, VPS Linux, Cloudflare, Nginx, Caddy, Git, CI/CD'],
  ['Integraciones', 'SII (DTE), Transbank/Webpay, Claude API, OpenAI API, OCR, Whisper, WhatsApp, Cloudflare R2'],
]

const education = [
  ['Ingeniería en Informática', 'IACC (Online)', '2023 – 2025'],
  ['Técnico Superior en TIC', 'CFT PUCV, Quillota', '2017 – 2019'],
]

const link = (url) => {
  const clean = url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
  return `<a href="${url}">${clean}</a>`
}
const each = (list, f) => list.map(f).join('')

const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>CV Tomás Vergara Jeldes, Desarrollador Full-Stack</title><style>
@page{size:letter;margin:11.5mm 15.5mm}
*{box-sizing:border-box;margin:0;padding:0}
body{font:8.9pt/1.29 "Liberation Sans",Arial,sans-serif;color:#222}
h1{font-size:19pt;color:#16304d;line-height:1.1}
.sub{font-size:11.5pt;color:#1f78c8;margin:2pt 0 3pt}
.c{font-size:8.6pt;color:#555;line-height:1.5}
a{color:#1f78c8}
h2{font-size:10pt;letter-spacing:.09em;color:#16304d;border-bottom:.8pt solid #16304d;padding-bottom:1.5pt;margin:6.5pt 0 3pt;break-after:avoid}
.r{display:flex;justify-content:space-between;align-items:baseline;gap:12pt;break-after:avoid}
.r b{font-size:9.7pt}.r span{color:#666;white-space:nowrap}
.o{color:#1f78c8;font-style:italic;break-after:avoid}
ul{padding-left:12pt;margin:1.5pt 0 5pt}li{margin-bottom:.8pt}li::marker{color:#1f78c8}
i.t{color:#666;font-size:8.4pt}
</style></head><body>
<h1>TOMÁS VERGARA JELDES</h1><p class="sub">Desarrollador Full-Stack</p>
<p class="c">${CONTACT.phoneDisplay} · ${EMAIL} · Quillota, V Región, Chile</p>
<p class="c">Portafolio: ${link(SITE_2D)} · 3D: ${link(SITE_URL)}<br>GitHub: ${link(CONTACT.github)} · LinkedIn: ${link(CONTACT.linkedin)}</p>
<h2>PERFIL PROFESIONAL</h2>
<p>Desarrollador Full-Stack con más de 4 años construyendo y desplegando aplicaciones web en producción, de extremo a extremo. Trabajo en Laudus (ERP/POS SaaS) y fundé Nexo Software, donde desarrollo productos SaaS propios y software a medida para clientes reales. Manejo el ciclo completo: frontend (React, Next.js, TypeScript), backend (Java, Spring Boot, FastAPI, Node.js), bases de datos (PostgreSQL) e infraestructura (Docker, VPS, Cloudflare).</p>
<h2>EXPERIENCIA PROFESIONAL</h2>
${each(jobs, (j) => `<div class="r"><b>${j.role}</b><span>${j.when}</span></div><p class="o">${j.org}</p><ul>${each(j.points, (x) => `<li>${x}</li>`)}</ul>`)}
<h2>PROYECTOS DESTACADOS</h2>
<ul>${each(projects, ([n, d, t]) => `<li><b>${n}:</b> ${d} <i class="t">${t}</i></li>`)}</ul>
<h2>HABILIDADES TÉCNICAS</h2>
${each(skills, ([k, v]) => `<p><b>${k}:</b> ${v}</p>`)}
<h2>EDUCACIÓN</h2>
${each(education, ([a, b, w]) => `<div class="r"><p><b>${a}</b> · ${b}</p><span>${w}</span></div>`)}
<h2>IDIOMAS</h2>
<p><b>Español:</b> nativo · <b>Inglés:</b> intermedio</p>
</body></html>`

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined })
const page = await browser.newPage()
await page.setContent(html)
await page.pdf({ path: OUT, preferCSSPageSize: true, printBackground: true, tagged: true })
await browser.close()
console.log(OUT)
