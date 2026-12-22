import React from 'react'
import emailjs from '@emailjs/browser'
import { useProfile, useT } from '../../i18n'
import { CONTACT } from '../../data/profile'
import { formSent } from '../../analytics'
import { BrandIcon } from '../BrandIcon'

// Claves de EmailJS — las mismas del portafolio 2D (mismo servicio/plantilla, así
// los correos llegan con el formato ya conocido). La public key de EmailJS está
// pensada para vivir en el cliente; igualmente se puede sobreescribir por entorno
// (VITE_EMAILJS_*) sin tocar el código. Los defaults garantizan que el deploy
// funcione sin configurar variables en Vercel.
const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || 'service_uovgy7p'
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'template_yverecl'
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '3XKJiU8u1UJFijKn8'

// Formulario de contacto controlado. Envía el correo automáticamente vía EmailJS
// (sin abrir el cliente de correo del usuario) usando el mismo servicio/plantilla
// que el portafolio 2D. Réplica del Contact.tsx del 2D.
function ContactForm() {
  const t = useT().form
  const [form, setForm] = React.useState({ name: '', email: '', subject: '', message: '' })
  const [status, setStatus] = React.useState('idle') // idle | sending | success | error
  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const onSubmit = async (e) => {
    e.preventDefault()
    setStatus('sending')
    try {
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          from_name: form.name,
          from_email: form.email,
          subject: form.subject,
          message: form.message,
          reply_to: form.email,
        },
        EMAILJS_PUBLIC_KEY
      )
      setStatus('success')
      formSent()
      setForm({ name: '', email: '', subject: '', message: '' })
    } catch (err) {
      console.error('Error al enviar el correo:', err)
      setStatus('error')
    } finally {
      setTimeout(() => setStatus('idle'), 6000)
    }
  }

  const sending = status === 'sending'

  return (
    <form className="contact-form" onSubmit={onSubmit}>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label" htmlFor="cf-name">{t.name}</label>
          <input id="cf-name" name="name" className="form-field" value={form.name} onChange={onChange} required placeholder={t.namePh} autoComplete="name" />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="cf-email">{t.email}</label>
          <input id="cf-email" name="email" type="email" className="form-field" value={form.email} onChange={onChange} required placeholder={t.emailPh} autoComplete="email" />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="cf-subject">{t.subject}</label>
        <input id="cf-subject" name="subject" className="form-field" value={form.subject} onChange={onChange} required placeholder={t.subjectPh} />
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="cf-message">{t.message}</label>
        <textarea id="cf-message" name="message" className="form-field" value={form.message} onChange={onChange} required rows={5} placeholder={t.messagePh} />
      </div>

      <div aria-live="polite">
        {status === 'success' && (
          <p className="form-status success">{t.ok}</p>
        )}
        {status === 'error' && (
          <p className="form-status error">{t.fail} {CONTACT.email}.</p>
        )}
      </div>

      <button type="submit" className="btn-submit" disabled={sending} aria-busy={sending}>
        {sending ? (
          <>
            <span className="spinner" aria-hidden="true" />
            {t.sending}
          </>
        ) : (
          <>
            {t.send}
            <BrandIcon id="arrow-up-right" size={16} color="#fff" />
          </>
        )}
      </button>
    </form>
  )
}

export function CvButton() {
  const t = useT()
  return (
    <a className="btn-secondary" href={CONTACT.cv} download="CV-Tomas-Vergara.pdf">
      <BrandIcon id="download" size={16} />
      {t.downloadCv}
    </a>
  )
}

const SOCIAL = [
  ['github', 'GitHub'],
  ['linkedin', 'LinkedIn'],
  ['instagram', 'Instagram'],
  ['whatsapp', 'WhatsApp'],
]

export function Contact() {
  const t = useT()
  const { contact } = useProfile()
  const [before, link, after] = contact.lead
  const direct = [
    ['mail', t.email, CONTACT.email, `mailto:${CONTACT.email}`],
    ['phone', t.phone, CONTACT.phoneDisplay, CONTACT.phoneHref],
    ['mappin', t.location, CONTACT.location],
  ]
  return (
    <>
      <h1 className="ov-title">{contact.title}</h1>
      <p className="ov-lead">
        {before}
        <a className="lead-link" href={CONTACT.nexo} target="_blank" rel="noopener noreferrer">
          {link}
        </a>
        {after}
      </p>

      <ul className="contact-info">
        {direct.map(([icon, label, value, href]) => (
          <li key={icon}>
            <BrandIcon id={icon} size={18} />
            <span>
              <small>{label}</small>
              {href ? <a href={href}>{value}</a> : value}
            </span>
          </li>
        ))}
      </ul>

      <div className="contact-row">
        <a className="btn-secondary" href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer">
          <BrandIcon id="whatsapp" size={18} />
          {t.whatsapp}
        </a>
        <CvButton />
        <p>{t.whatsappNote}</p>
      </div>

      <ContactForm />

      <div className="contact-socials" role="group" aria-label={t.social}>
        {SOCIAL.map(([id, name]) => (
          <a key={id} href={CONTACT[id]} target="_blank" rel="noopener noreferrer" aria-label={name}>
            <BrandIcon id={id} size={20} />
          </a>
        ))}
      </div>
    </>
  )
}
