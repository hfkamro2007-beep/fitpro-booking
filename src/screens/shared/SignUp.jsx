// Sign up: always creates a Client. NFR-03: the consent box must be ticked
// (checked here and again by the database).
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useLang } from '../../lib/i18n.jsx'
import { LanguageSwitch, Message } from '../../components/ui.jsx'

export default function SignUp() {
  const { t, errMsg } = useLang()
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' })
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!consent) {
      setError(t('err.CONSENT_REQUIRED'))
      return
    }
    setBusy(true)
    const { data, error } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        data: { full_name: form.full_name.trim(), phone: form.phone.trim(), data_consent: consent },
      },
    })
    setBusy(false)
    if (error) setError(errMsg(error))
    else if (!data.session) setInfo(t('auth.checkEmail')) // only if e-mail confirmation is on
  }

  return (
    <div className="auth-page">
      <LanguageSwitch />
      <h1>{t('auth.signup')}</h1>
      <form onSubmit={submit} className="stack">
        <label>{t('field.fullName')}
          <input required value={form.full_name} onChange={set('full_name')} autoComplete="name" />
        </label>
        <label>{t('field.email')}
          <input required type="email" value={form.email} onChange={set('email')} autoComplete="email" dir="ltr" />
        </label>
        <label>{t('field.phone')}
          <input required type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" dir="ltr" placeholder="07XXXXXXXX" />
        </label>
        <label>{t('field.password')}
          <input required type="password" minLength={6} value={form.password} onChange={set('password')} autoComplete="new-password" dir="ltr" />
        </label>
        {/* NFR-03 data consent */}
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>{t('auth.consent')}</span>
        </label>
        <Message type="error">{error}</Message>
        <Message type="success">{info}</Message>
        <button className="btn btn-block" disabled={busy || !consent}>
          {busy ? t('common.wait') : t('auth.createAccount')}
        </button>
      </form>
      <p className="muted center">{t('auth.haveAccount')} <Link to="/login">{t('auth.login')}</Link></p>
    </div>
  )
}
