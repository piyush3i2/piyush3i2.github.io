import { useRef, useState } from 'react'
import { gsap, reducedMotion } from '../lib/story'
import { sfx } from '../lib/sfx'
import { profile } from '../data'
import { Glyph } from './System'

/*
  "Send a Summon": a System-window contact form.
  Delivery: FormSubmit (https://formsubmit.co). The very first submission sends
  an activation email to the inbox; after one click there, messages arrive
  directly. If delivery fails, the visitor gets a prefilled email instead.
*/
const ENDPOINT = `https://formsubmit.co/ajax/${profile.email}`
const TYPES = ['Internship', 'Research', 'Collaboration', 'Just saying hi']
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function Summon() {
  const root = useRef(null)
  const [type, setType] = useState(TYPES[0])
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [touched, setTouched] = useState({})
  const [status, setStatus] = useState('idle') // idle | sending | sent | error

  const errors = {
    name: form.name.trim().length < 2 ? 'Tell me who is summoning.' : '',
    email: !EMAIL_RE.test(form.email.trim()) ? 'A reply needs a valid email.' : '',
    message: form.message.trim().length < 10 ? 'A few more words, at least 10 characters.' : '',
  }
  const valid = !errors.name && !errors.email && !errors.message

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }))

  const mailto = `mailto:${profile.email}?subject=${encodeURIComponent(`${type}: summon from ${form.name || 'a visitor'}`)}&body=${encodeURIComponent(
    `${form.message}\n\n${form.name}\n${form.email}`
  )}`

  const submit = async (e) => {
    e.preventDefault()
    setTouched({ name: true, email: true, message: true })
    if (!valid) {
      sfx('deny')
      if (!reducedMotion) gsap.fromTo(root.current, { x: 0 }, { keyframes: { x: [0, -8, 7, -5, 3, 0] }, duration: 0.4 })
      return
    }
    const honey = root.current.querySelector('[name="_honey"]').value
    if (honey) return
    setStatus('sending')
    sfx('open')
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          type,
          message: form.message.trim(),
          _subject: `Portfolio summon: ${type} from ${form.name.trim()}`,
          _template: 'table',
          _captcha: 'false',
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || String(data.success) !== 'true') throw new Error(data.message || 'failed')
      setStatus('sent')
      sfx('notify')
    } catch {
      setStatus('error')
      sfx('deny')
    }
  }

  const field = (k) => `sm-field ${touched[k] && errors[k] ? 'has-error' : ''} ${form[k] ? 'filled' : ''}`

  return (
    <div ref={root} className={`summon sys-window is-open st-${status}`}>
      <span className="sw-c tl" />
      <span className="sw-c tr" />
      <span className="sw-c bl" />
      <span className="sw-c br" />
      <header className="sw-head sm-head">
        <Glyph name="alert" />
        <span className="sw-title">Send a summon</span>
      </header>

      {status === 'sent' ? (
        <div className="sm-done" role="status">
          <span className="sm-sigil" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="52" />
              <circle cx="60" cy="60" r="40" className="in" />
              <path d="M40 61l13 13 27-29" className="ok" />
            </svg>
          </span>
          <p className="sm-done-title">Summon delivered.</p>
          <p className="sm-done-text">
            The Player has been notified and will reply to <b>{form.email.trim()}</b>.
          </p>
          <button
            className="sys-btn ghost"
            onClick={() => {
              setForm({ name: '', email: '', message: '' })
              setTouched({})
              setStatus('idle')
            }}
          >
            Send another
          </button>
        </div>
      ) : (
        <form className="sm-body" onSubmit={submit} noValidate>
          <fieldset className="sm-types">
            <legend>Quest type</legend>
            {TYPES.map((t) => (
              <label key={t} className={`sm-chip ${type === t ? 'on' : ''}`}>
                <input type="radio" name="type" value={t} checked={type === t} onChange={() => (setType(t), sfx('tick'))} />
                {t}
              </label>
            ))}
          </fieldset>

          <div className="sm-row">
            <div className={field('name')}>
              <input id="sm-name" value={form.name} onChange={set('name')} onBlur={blur('name')} autoComplete="name" placeholder=" " aria-invalid={!!(touched.name && errors.name)} aria-describedby="sm-name-err" />
              <label htmlFor="sm-name">Your name</label>
              <span className="sm-err" id="sm-name-err">{touched.name && errors.name}</span>
            </div>
            <div className={field('email')}>
              <input id="sm-email" type="email" value={form.email} onChange={set('email')} onBlur={blur('email')} autoComplete="email" placeholder=" " aria-invalid={!!(touched.email && errors.email)} aria-describedby="sm-email-err" />
              <label htmlFor="sm-email">Email for the reply</label>
              <span className="sm-err" id="sm-email-err">{touched.email && errors.email}</span>
            </div>
          </div>

          <div className={field('message')}>
            <textarea id="sm-msg" rows="4" value={form.message} onChange={set('message')} onBlur={blur('message')} placeholder=" " maxLength={1500} aria-invalid={!!(touched.message && errors.message)} aria-describedby="sm-msg-err" />
            <label htmlFor="sm-msg">Message</label>
            <span className="sm-count" aria-hidden="true">{form.message.length} / 1500</span>
            <span className="sm-err" id="sm-msg-err">{touched.message && errors.message}</span>
          </div>

          {/* spam trap: real people never see this field */}
          <input className="sm-honey" type="text" name="_honey" tabIndex={-1} autoComplete="off" aria-hidden="true" />

          <div className="sm-actions">
            <button className="sys-btn cta-gate sm-send" type="submit" disabled={status === 'sending'}>
              <span className="sm-send-label">{status === 'sending' ? 'Casting' : 'Summon'}</span>
              <span className="sm-send-bar" aria-hidden="true" />
            </button>
            {status === 'error' ? (
              <p className="sm-status err" role="alert">
                The summon did not go through. <a href={mailto}>Send it by email instead.</a>
              </p>
            ) : (
              <p className="sm-status">Replies usually within two days.</p>
            )}
          </div>
        </form>
      )}
    </div>
  )
}
