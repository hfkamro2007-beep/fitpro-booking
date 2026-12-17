// Sign up: always creates a Client. NFR-03: the consent box must be ticked
// (checked here and again by the database).
// Each field is checked here (error under the field) and again by the database.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useLang } from '../../lib/i18n.jsx'
import { checkEmail, checkFullName, checkPassword, checkPhone } from '../../lib/validation.js'
import { LanguageSwitch, Message } from '../../components/ui.jsx'

const CHECKS = { full_name: checkFullName, email: checkEmail, phone: checkPhone, password: checkPassword }

export default function SignUp() {
  const { t, errMsg } = useLang()
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value })
    if (fieldErrors[k]) setFieldErrors({ ...fieldErrors, [k]: '' })
  }
  // shown under the field when it is left
  const blur = (k) => () => setFieldErrors({ ...fieldErrors, [k]: form[k] ? CHECKS[k](form[k]) : '' })

  async function submit(e) {
    e.preventDefault()
    setError('')
    const errors = Object.fromEntries(Object.entries(CHECKS).map(([k, check]) => [k, check(form[k])]))
    setFieldErrors(errors)
    if (Object.values(errors).some(Boolean)) return
    if (!consent) {
      setError(t('err.CONSENT_REQUIRED'))
      return
    }
    setBusy(true)
    const { data, error } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        emailRedirectTo: window.location.origin + '/',
        data: { full_name: form.full_name.trim(), phone: form.phone.trim(), data_consent: consent },
      },
    })
    setBusy(false)
    if (error) setError(errMsg(error))
    else if (!data.session) setInfo(t('auth.checkEmail')) // only if e-mail confirmation is on
  }

  const fieldError = (k) => fieldErrors[k] ? <span className="field-error" role="alert">{t(`err.${fieldErrors[k]}`)}</span> : null

  return (
    <div className="auth-page">
      <LanguageSwitch />
      <h1>{t('auth.signup')}</h1>
      <form onSubmit={submit} className="stack" noValidate>
        <label>{t('field.fullName')}
          <input required value={form.full_name} onChange={set('full_name')} onBlur={blur('full_name')}
            autoComplete="name" aria-invalid={Boolean(fieldErrors.full_name)} />
          {fieldError('full_name')}
        </label>
        <label>{t('field.email')}
          <input required type="email" value={form.email} onChange={set('email')} onBlur={blur('email')}
            autoComplete="email" dir="ltr" aria-invalid={Boolean(fieldErrors.email)} />
          {fieldError('email')}
        </label>
        <label>{t('field.phone')}
          <input required type="tel" inputMode="numeric" value={form.phone} onChange={set('phone')} onBlur={blur('phone')}
            autoComplete="tel" dir="ltr" placeholder="07XXXXXXXX" aria-invalid={Boolean(fieldErrors.phone)} />
          {fieldError('phone')}
        </label>
        <label>{t('field.password')}
          <input required type="password" value={form.password} onChange={set('password')} onBlur={blur('password')}
            autoComplete="new-password" dir="ltr" aria-invalid={Boolean(fieldErrors.password)} />
          {fieldError('password')}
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
