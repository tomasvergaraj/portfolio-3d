// Proyectos del portafolio. Cada uno tiene su enlace propio: #proyectos/<slug>.
//   group: 'destacados' | 'productos' | 'clientes' | 'otros'
//   shot:  captura real (1280×800) en public/proyectos/, si la hay
//   logo:  { src, bg, zoom }; `zoom` compensa el aire alrededor del dibujo
//   status: en qué está hoy; solo hechos comprobables (opcional)
//   live / repo: enlaces; `demo: true` si el enlace es una demostración

export const GROUPS = ['destacados', 'productos', 'clientes', 'otros']

const DARK = '#16202e'
const ROLE = {
  full: { es: 'Diseño, frontend, backend e infraestructura', en: 'Design, frontend, backend and infrastructure' },
  web: { es: 'Diseño y desarrollo', en: 'Design and development' },
}

export const PROJECTS = [
  {
    slug: 'nexo-factura',
    group: 'destacados',
    name: 'Nexo Factura',
    tag: 'SaaS · SII',
    logo: { src: '/logo-nexofactura.png', bg: DARK, zoom: 1.45 },
    shot: '/proyectos/nexo-factura.webp',
    stack: ['Java 21', 'Spring Boot 3', 'React', 'TypeScript', 'PostgreSQL', 'Docker'],
    repo: 'https://github.com/tomasvergaraj/nexo-factura',
    role: ROLE.full,
    es: {
      summary: 'Facturación electrónica para Chile: emite, timbra, firma y envía documentos al SII. En producción.',
      problem:
        'Emitir una factura electrónica en Chile exige folios autorizados, timbre, firma digital y envío al SII. Basta que falle un paso para quedarse sin documento válido.',
      solution:
        'Construí una plataforma multiempresa que cubre el ciclo completo: calcula el IVA, arma y valida el XML, lo timbra, lo firma y lo envía. Si el SII no responde, el documento queda en contingencia y se reintenta.',
      status: [
        'Nexo Software opera con este sistema, autorizado por el SII',
        'Emite 6 tipos de documento tributario',
        'Más de 300 pruebas automáticas',
      ],
      features: [
        'Facturas, boletas y notas de crédito y débito',
        'Folios seguros aunque se emita en paralelo',
        'Libros de compra y venta firmados y enviados al SII',
        'Certificado digital cifrado por empresa',
      ],
    },
    en: {
      summary: "E-invoicing for Chile: issues, stamps, signs and sends documents to the tax authority (SII). In production.",
      problem:
        'Issuing an electronic invoice in Chile requires authorized folio numbers, an electronic stamp, a digital signature and delivery to the tax authority. If one step fails, there is no valid document.',
      solution:
        'I built a multi-company platform that covers the full cycle: it calculates VAT, builds and validates the XML, stamps it, signs it and sends it. If the tax authority is unavailable, the document is held and retried.',
      status: [
        'Nexo Software runs on this system, authorized by the SII',
        'Issues 6 types of tax document',
        'More than 300 automated tests',
      ],
      features: [
        'Invoices, receipts, and credit and debit notes',
        'Safe folio numbering under concurrent issuing',
        'Purchase and sales ledgers signed and sent to the SII',
        'Digital certificate encrypted per company',
      ],
    },
  },
  {
    slug: 'hambuscador',
    group: 'destacados',
    name: 'Hambuscador',
    tag: 'Web · PWA',
    logo: { src: '/logo-hambuscador.png' },
    shot: '/proyectos/hambuscador.webp',
    demoData: true,
    stack: ['Next.js 15', 'React 19', 'PostgreSQL', 'PostGIS', 'Drizzle', 'MapLibre'],
    live: 'https://hambuscador.cl',
    repo: 'https://github.com/tomasvergaraj/hambuscador',
    role: ROLE.full,
    es: {
      summary: 'Buscador y ranking de hamburgueserías de todo Chile, con más de 1.450 locales y mapa propio.',
      problem:
        'No existía un lugar dedicado en Chile para descubrir hamburgueserías con reseñas confiables. Las apps generalistas mezclan rubros.',
      solution:
        'Construí una plataforma pensada primero para el celular, con búsqueda geográfica, mapa interactivo, reseñas con fotos y un flujo para que los dueños reclamen su local. Cubre las 16 regiones.',
      status: [
        'En línea en hambuscador.cl',
        'Más de 1.450 locales publicados en las 16 regiones',
      ],
      features: [
        'Búsqueda por cercanía con PostGIS',
        'Mapa vectorial servido por el propio sitio',
        'App instalable con notificaciones',
        'Panel de moderación y analítica de búsquedas',
      ],
    },
    en: {
      summary: 'Search and ranking of burger places across Chile, with more than 1,450 listings and a self-hosted map.',
      problem:
        'Chile had no dedicated place to discover burger spots with reliable reviews. General-purpose apps mix every kind of business.',
      solution:
        'I built a mobile-first platform with geographic search, an interactive map, photo reviews and a flow for owners to claim their listing. It covers all 16 regions.',
      status: [
        'Live at hambuscador.cl',
        'More than 1,450 published listings across all 16 regions',
      ],
      features: [
        'Proximity search with PostGIS',
        'Self-hosted vector map',
        'Installable app with notifications',
        'Moderation panel and search analytics',
      ],
    },
  },
  {
    slug: 'navaxa',
    group: 'destacados',
    name: 'Navaxa',
    tag: 'SaaS · IA',
    logo: { src: '/logo-navaxa.svg' },
    shot: '/proyectos/navaxa.webp',
    stack: ['Next.js', 'TypeScript', 'Prisma', 'PostgreSQL', 'Claude API', 'Turborepo'],
    live: 'https://navaxa.cl',
    repo: 'https://github.com/tomasvergaraj/navaxa',
    role: ROLE.full,
    es: {
      summary: 'Sistema para barberías que recuerda a cada cliente: agenda, historial de cortes en fotos y recomendación con IA.',
      problem:
        'Una barbería necesita saber qué corte lleva cada cliente, cuándo hay hora libre y cuánto le toca a cada barbero, todo en un mismo lugar.',
      solution:
        'Construí un SaaS que reúne un CRM con historial visual de cortes, agenda con disponibilidad real, comisiones por barbero y mensajes automáticos, y que sugiere el próximo corte con IA.',
      status: [
        'En línea en navaxa.cl, con prueba gratis de 14 días',
      ],
      features: [
        'Historial de cortes en imágenes por cliente',
        'Agenda con disponibilidad real',
        'Comisiones por barbero',
        'Mensajes automáticos por WhatsApp y correo',
      ],
    },
    en: {
      summary: 'A system for barbershops that remembers every client: bookings, photo history of cuts and AI recommendations.',
      problem:
        "A barbershop needs to know each client's usual cut, which slots are free and what each barber has earned, all in one place.",
      solution:
        'I built a SaaS that combines a CRM with a visual history of cuts, bookings with real availability, commissions per barber and automated messages, and that suggests the next cut with AI.',
      status: [
        'Live at navaxa.cl, with a 14-day free trial',
      ],
      features: [
        'Photo history of cuts per client',
        'Bookings with real availability',
        'Commissions per barber',
        'Automated WhatsApp and email messages',
      ],
    },
  },
  {
    slug: 'nexo-fitness',
    shot: '/proyectos/nexo-fitness.webp',
    group: 'productos',
    name: 'Nexo Fitness',
    tag: 'SaaS',
    logo: { src: '/logo-nexofitness.webp', bg: DARK, zoom: 1.2 },
    stack: ['React', 'TypeScript', 'FastAPI', 'PostgreSQL', 'Webpay', 'Docker'],
    live: 'https://nexofitness.cl/',
    role: ROLE.full,
    es: {
      summary: 'Gestión integral de gimnasios: socios, planes, pagos y vencimientos. En producción.',
      problem:
        'Los gimnasios pequeños y medianos no tienen herramientas accesibles para gestionar socios, controlar vencimientos y administrar pagos.',
      solution:
        'Desarrollé un SaaS con panel de administración, gestión de socios y control de membresías, donde varios gimnasios operan aislados en una misma plataforma.',
      status: [
        'En línea en nexofitness.cl, con prueba gratis de 14 días',
        'Cobra con Webpay y Transbank',
      ],
      features: ['Socios, planes y membresías', 'Alertas de vencimiento', 'Administración de pagos', 'Panel de estadísticas'],
    },
    en: {
      summary: 'Full gym management: members, plans, payments and renewals. In production.',
      problem: 'Small and medium gyms lack accessible tools to manage members, track renewals and handle payments.',
      solution:
        'I built a SaaS with an admin panel, member management and membership control, where several gyms run in isolation on the same platform.',
      status: [
        'Live at nexofitness.cl, with a 14-day free trial',
        'Takes payments with Webpay and Transbank',
      ],
      features: ['Members, plans and memberships', 'Renewal alerts', 'Payment management', 'Statistics dashboard'],
    },
  },
  {
    slug: 'nexo-pos',
    shot: '/proyectos/nexo-pos.webp',
    demoData: true,
    group: 'productos',
    name: 'Nexo POS',
    tag: 'Retail',
    logo: { src: '/logo-nexopos.png' },
    stack: ['FastAPI', 'React', 'Electron', 'PostgreSQL'],
    repo: 'https://github.com/tomasvergaraj/minimarket-pos',
    role: ROLE.full,
    es: {
      summary: 'Punto de venta para minimarkets que funciona sin internet, con caja de escritorio y app en red local.',
      problem:
        'Los minimarkets necesitan un punto de venta accesible, rápido y confiable que no dependa de internet.',
      solution:
        'Desarrollé una caja de escritorio con Electron, una app para celular y tablet en la red local y un panel de administración con reportes.',
      features: ['Ventas e inventario sin internet', 'Uso con teclado y escáner', 'App instalable en la red local', 'Reportes en el panel web'],
    },
    en: {
      summary: 'Point of sale for minimarkets that works offline, with a desktop register and a local-network app.',
      problem: "Minimarkets need an affordable, fast and reliable point of sale that doesn't depend on the internet.",
      solution:
        'I built a desktop register with Electron, a phone and tablet app for the local network, and an admin panel with reports.',
      features: ['Offline sales and inventory', 'Keyboard and scanner friendly', 'Installable app on the local network', 'Reports in the web panel'],
    },
  },
  {
    slug: 'nexocotiza',
    group: 'productos',
    name: 'NexoCotiza',
    tag: 'PWA',
    logo: { src: '/logo-nexocotiza.png', bg: DARK, zoom: 1.35 },
    shot: '/proyectos/nexocotiza.webp',
    stack: ['Astro', 'React', 'IndexedDB', 'PWA'],
    live: 'https://cotiza.nexosoftware.cl',
    repo: 'https://github.com/tomasvergaraj/nexo-cotiza',
    role: ROLE.full,
    es: {
      summary: 'Cotizaciones profesionales en PDF o Word, 100% en el navegador y sin registro.',
      problem:
        'Las pymes y freelancers necesitan enviar cotizaciones de aspecto profesional sin pagar software contable ni crear una cuenta.',
      solution:
        'Desarrollé una herramienta gratuita que calcula el IVA, valida el RUT y exporta la cotización directamente en el navegador, sin servidores.',
      features: ['Exporta a PDF y Word', 'Neto, IVA y total automáticos', 'Datos guardados solo en el dispositivo', 'Funciona sin conexión'],
    },
    en: {
      summary: 'Professional quotes in PDF or Word, 100% in the browser with no sign-up.',
      problem: 'Small businesses and freelancers need professional-looking quotes without paying for accounting software or creating an account.',
      solution: 'I built a free tool that calculates VAT, validates the Chilean tax ID and exports the quote right in the browser, with no servers.',
      features: ['Exports to PDF and Word', 'Automatic net, VAT and total', 'Data stored only on the device', 'Works offline'],
    },
  },
  {
    slug: 'nexo-transcriptor',
    shot: '/proyectos/nexo-transcriptor.webp',
    demoData: true,
    group: 'productos',
    name: 'Nexo Transcriptor',
    tag: 'IA',
    logo: { src: '/logo-nexotranscriptor.png', bg: DARK },
    stack: ['FastAPI', 'faster-whisper', 'Redis', 'Celery', 'React', 'Docker'],
    repo: 'https://github.com/tomasvergaraj/nexo-transcribe',
    role: ROLE.full,
    es: {
      summary: 'Transcribe audio a texto con Whisper y lo exporta a Word, con progreso en tiempo real.',
      problem:
        'Transcribir reuniones o entrevistas a mano es lento, y las herramientas en la nube obligan a subir audio sensible a terceros.',
      solution:
        'Construí una app autohospedable que transcribe en el propio servidor con una cola de trabajos, deja editar el texto y borra el audio apenas termina.',
      status: ['En desarrollo: funciona en local y aún no está en producción'],
      features: ['Progreso real por segmento', 'Edición con marcas de tiempo', 'Exporta a Word', 'Cola que escala con más procesos'],
    },
    en: {
      summary: 'Transcribes audio to text with Whisper and exports it to Word, with real-time progress.',
      problem: 'Transcribing meetings or interviews by hand is slow, and cloud tools force you to upload sensitive audio to third parties.',
      solution:
        'I built a self-hostable app that transcribes on its own server through a job queue, lets you edit the text and deletes the audio as soon as it finishes.',
      status: ['In development: it runs locally and is not in production yet'],
      features: ['Real progress per segment', 'Editing with timestamps', 'Exports to Word', 'Queue that scales with more workers'],
    },
  },
  {
    slug: 'fertomart',
    shot: '/proyectos/fertomart.webp',
    group: 'clientes',
    name: 'Fertomart',
    tag: 'Landing',
    logo: { src: '/logo-fertomart.svg' },
    stack: ['Astro', 'TypeScript', 'SEO local', 'WhatsApp'],
    live: 'https://fertomart.cl/',
    repo: 'https://github.com/tomasvergaraj/fertomart-landing',
    role: ROLE.web,
    es: {
      summary: 'Sitio para una banquetería con 25 años en la Región de Valparaíso.',
      problem:
        'Una empresa familiar con 25 años de trayectoria no aparecía en búsquedas locales ni tenía cómo recibir cotizaciones en línea.',
      solution:
        'Construí un sitio rápido con galería, videos y posicionamiento local, y un formulario que abre WhatsApp con la cotización ya escrita.',
      features: ['Galería y videos que cargan al verse', 'Cotización por WhatsApp', 'Reseñas de Google integradas', 'Datos estructurados para buscadores'],
    },
    en: {
      summary: 'Website for a catering company with 25 years in the Valparaíso Region.',
      problem: "A family business with 25 years of history didn't show up in local searches and had no way to receive quote requests online.",
      solution: 'I built a fast site with a gallery, videos and local SEO, plus a form that opens WhatsApp with the quote request already written.',
      features: ['Gallery and videos loaded on view', 'Quotes through WhatsApp', 'Google reviews built in', 'Structured data for search engines'],
    },
  },
  {
    slug: 'bugueno-hormigones',
    shot: '/proyectos/bugueno-hormigones.webp',
    group: 'clientes',
    name: 'Bugueño Hormigones',
    tag: 'Landing',
    logo: { src: '/logo-bugueno.webp', bg: DARK },
    stack: ['React', 'Vite', 'SEO local', 'WhatsApp'],
    live: 'https://buguenohormigones.cl/',
    role: ROLE.web,
    es: {
      summary: 'Sitio corporativo para una planta certificada de hormigón en Hijuelas.',
      problem:
        'Una planta certificada con clientela técnica necesitaba una vitrina que diera confianza y permitiera cotizar rápido.',
      solution:
        'Construí un sitio limpio con la planta, las certificaciones, la flota y las obras, y accesos directos a WhatsApp, teléfono y correo.',
      features: ['Mensajes de WhatsApp ya escritos', 'Galería de faenas y flota', 'Cobertura regional visible', 'Posicionamiento local'],
    },
    en: {
      summary: 'Corporate website for a certified concrete plant in Hijuelas.',
      problem: 'A certified plant with technical clients needed a showcase that builds trust and makes it quick to request a quote.',
      solution: 'I built a clean site showing the plant, certifications, fleet and completed works, with direct access to WhatsApp, phone and email.',
      features: ['Pre-written WhatsApp messages', 'Gallery of works and fleet', 'Visible regional coverage', 'Local SEO'],
    },
  },
  {
    slug: 'sistema-sumariales',
    shot: '/proyectos/sistema-sumariales.webp',
    demoData: true,
    group: 'otros',
    name: 'Sistema de Sumariales',
    tag: 'Full-stack',
    logo: { icon: 'scale', bg: '#3b6ef0' },
    stack: ['React', 'TypeScript', 'Firebase', 'Zustand', 'Zod'],
    live: 'https://sistema-sumariales-demo.vercel.app/',
    demo: true,
    repo: 'https://github.com/tomasvergaraj/sistema-sumariales',
    role: ROLE.full,
    es: {
      summary: 'Registro y seguimiento de procesos sumariales, con cálculo automático de plazos legales.',
      problem:
        'Llevar procesos sumariales a mano se presta para errores, dificulta controlar los plazos legales y no deja trazabilidad para auditorías.',
      solution:
        'Desarrollé un sistema que calcula los plazos, ordena las etapas y los cambios de fiscal, avisa en tiempo real y guarda el historial completo.',
      features: ['Plazos legales automáticos', 'Permisos por rol', 'Notificaciones en tiempo real', 'Exportación a Excel'],
    },
    en: {
      summary: 'Case tracking for administrative investigations, with automatic legal deadlines.',
      problem: 'Handling administrative investigations by hand invites mistakes, makes legal deadlines hard to track and leaves no audit trail.',
      solution: 'I built a system that calculates deadlines, organizes stages and changes of investigator, sends real-time alerts and keeps the full history.',
      features: ['Automatic legal deadlines', 'Role-based access', 'Real-time notifications', 'Excel export'],
    },
  },
]

export const projectBySlug = (slug) => PROJECTS.find((p) => p.slug === slug) || null
