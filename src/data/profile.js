// Datos y textos de Sobre mí, Stack, Experiencia y Contacto, en español e inglés.
// **Así** se marca la negrita. También los usa el HTML sin JavaScript (vite.config.js).

export const SITE_URL = 'https://portfolio-3d-six-topaz.vercel.app/'
export const SITE_2D = 'https://portfolio-tvj.vercel.app/'

export const CONTACT = {
  email: 'contacto@nexosoftware.cl',
  phoneDisplay: '+56 9 8196 4119',
  phoneHref: 'tel:+56981964119',
  location: 'Quillota, Chile',
  whatsapp: 'https://wa.me/56981964119',
  github: 'https://github.com/tomasvergaraj',
  linkedin: 'https://www.linkedin.com/in/tomasvergaraj/',
  instagram: 'https://www.instagram.com/tomasvergar4/',
  nexo: 'https://nexosoftware.cl/',
  cv: '/CV_Tomas_Vergara_FullStack.pdf',
}

export const PROFILE = {
  es: {
    name: 'Tomás Vergara',
    role: 'Desarrollador full-stack',
    pitch:
      'Construyo software de punta a punta para pymes, retail y salud pública en Chile: desde el modelo de datos hasta producción.',
    about: {
      title: 'Construyo software con foco en usuarios reales.',
      paragraphs: [
        'Hola, soy **Tomás Vergara**, desarrollador full-stack desde Quillota, Región de Valparaíso. Trabajo como Full-Stack Developer en **Laudus** (ERP/POS SaaS) y fundé **Nexo Software SpA**, donde desarrollo productos propios y software a medida. He construido sistemas para salud pública, retail y pymes chilenas.',
        'Me gustan los sistemas que funcionan de verdad y las interfaces que se sienten bien. Diseño, programo el frontend y el backend, levanto la infraestructura y dejo todo andando. Si algo no existe todavía, lo construyo.',
      ],
      facts: [
        ['Ubicación', 'Quillota, Chile'],
        ['Rol', 'Full-stack'],
        ['Foco', 'Web · SaaS · a medida'],
        ['Disponible', 'Remoto'],
      ],
      cta: { title: '¿Conversamos?', text: 'Descarga mi CV o escríbeme directamente.' },
    },
    projects: {
      title: 'Cosas que diseñé, programé y puse en línea.',
      lead: 'Una selección de productos propios y trabajos para clientes, construidos de punta a punta.',
    },
    stack: {
      title: 'Las herramientas con las que trabajo a diario.',
      lead: 'De confianza, no por moda. Elijo según el problema y mantengo todo simple de operar.',
      groups: ['Frontend', 'Backend', 'Datos', 'Infraestructura', 'Integraciones'],
    },
    experience: {
      title: 'Dónde he estado construyendo.',
      items: [
        {
          when: '2026 — Presente',
          role: 'Full-Stack Developer',
          org: 'Laudus',
          text: 'Desarrollo full-stack en un ERP/POS SaaS.',
        },
        {
          when: '2023 — Presente',
          role: 'Fundador y desarrollador full-stack',
          org: 'Nexo Software SpA',
          text: 'Empresa de software a medida y productos SaaS propios. Diseño, desarrollo y operación de plataformas. Lancé Nexo Fitness como primer producto; hoy también están Nexo POS, NexoCotiza y Nexo Factura, que ya emite documentos ante el SII.',
        },
        {
          when: '2021 — 2026',
          role: 'Técnico TIC y desarrollador de sistemas internos',
          org: 'Hospital Biprovincial Quillota–Petorca',
          text: 'Desarrollé una plataforma de rutas para hospitalización domiciliaria, un sistema de horas extraordinarias que lee los PDF con OCR y arma las planillas oficiales, y fichas clínicas para una red aislada de internet. También mantuve el ERP del hospital.',
        },
        {
          when: '2023 — 2025',
          role: 'Ingeniería en Informática',
          org: 'IACC',
          text: 'Formación en desarrollo de software, bases de datos y arquitectura de sistemas.',
        },
        {
          when: '2017 — 2019',
          role: 'Técnico Superior en TIC',
          org: 'CFT PUCV',
          text: 'Base técnica en programación, redes y soporte.',
        },
      ],
    },
    contact: {
      title: 'Conversemos sobre tu proyecto.',
      lead: ['¿Tienes una idea o necesitas software a medida? Escríbeme directamente o cotiza con ', 'Nexo Software', '.'],
    },
  },

  en: {
    name: 'Tomás Vergara',
    role: 'Full-stack developer',
    pitch:
      'I build software end to end for small businesses, retail and public health in Chile: from the data model to production.',
    about: {
      title: 'I build software around real users.',
      paragraphs: [
        "Hi, I'm **Tomás Vergara**, a full-stack developer from Quillota, in Chile's Valparaíso Region. I work as a Full-Stack Developer at **Laudus** (ERP/POS SaaS) and founded **Nexo Software SpA**, where I build my own products and custom software. I have built systems for public health, retail and Chilean small businesses.",
        "I like systems that actually work and interfaces that feel good. I design, write the frontend and the backend, set up the infrastructure and leave everything running. If something doesn't exist yet, I build it.",
      ],
      facts: [
        ['Location', 'Quillota, Chile'],
        ['Role', 'Full-stack'],
        ['Focus', 'Web · SaaS · custom'],
        ['Available', 'Remote'],
      ],
      cta: { title: "Let's talk", text: 'Download my CV (in Spanish) or write to me directly.' },
    },
    projects: {
      title: 'Things I designed, built and put online.',
      lead: 'A selection of my own products and client work, built end to end.',
    },
    stack: {
      title: 'The tools I work with every day.',
      lead: 'Trusted, not trendy. I choose based on the problem and keep everything simple to operate.',
      groups: ['Frontend', 'Backend', 'Data', 'Infrastructure', 'Integrations'],
    },
    experience: {
      title: "Where I've been building.",
      items: [
        {
          when: '2026 — Present',
          role: 'Full-Stack Developer',
          org: 'Laudus',
          text: 'Full-stack development on an ERP/POS SaaS.',
        },
        {
          when: '2023 — Present',
          role: 'Founder and full-stack developer',
          org: 'Nexo Software SpA',
          text: "Custom software company with its own SaaS products. I design, build and run the platforms. Nexo Fitness was the first product; today there are also Nexo POS, NexoCotiza and Nexo Factura, which already issues documents with Chile's tax authority (SII).",
        },
        {
          when: '2021 — 2026',
          role: 'ICT technician and internal systems developer',
          org: 'Hospital Biprovincial Quillota–Petorca',
          text: 'I built a route-planning platform for home hospitalization, an overtime system that reads PDFs with OCR and produces the official spreadsheets, and clinical records for a network isolated from the internet. I also maintained the hospital ERP.',
        },
        {
          when: '2023 — 2025',
          role: 'Computer Engineering',
          org: 'IACC',
          text: 'Software development, databases and systems architecture.',
        },
        {
          when: '2017 — 2019',
          role: 'Higher technical degree in ICT',
          org: 'CFT PUCV',
          text: 'Technical foundation in programming, networks and support.',
        },
      ],
    },
    contact: {
      title: "Let's talk about your project.",
      lead: ['Have an idea or need custom software? Write to me directly or get a quote from ', 'Nexo Software', '.'],
    },
  },
}

// Herramientas por grupo, en el orden de `stack.groups`. Las primeras `lead` se destacan.
export const TOOLS = [
  { lead: 2, items: ['React', 'Next.js', 'Astro', 'TypeScript', 'Tailwind'] },
  { lead: 3, items: ['Node.js', 'FastAPI', 'Spring Boot', 'Java', 'Python', 'Express'] },
  { lead: 1, items: ['PostgreSQL', 'Prisma', 'Drizzle', 'PostGIS', 'Firebase', 'Redis'] },
  { lead: 1, items: ['Docker', 'Vercel', 'VPS Linux', 'Cloudflare', 'Nginx · Caddy'] },
  { lead: 0, items: ['Whisper · OCR', 'OpenAI · Claude API', 'SII · DTE', 'Transbank · Webpay', 'WhatsApp'] },
]
