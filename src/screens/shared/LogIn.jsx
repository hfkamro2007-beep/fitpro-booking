import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useLang } from '../../lib/i18n.jsx'
import { LanguageSwitch, Message } from '../../components/ui.jsx'

export default function LogIn() {
  const { t, errMsg } = useLang()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) setError(errMsg(error))
    else navigate('/home', { replace: true })
  }

  return (
    <div className="auth-page">
      <LanguageSwitch />
      <h1>{t('auth.login')}</h1>
      <form onSubmit={submit} className="stack">
        <label>{t('field.email')}
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" dir="ltr" />
        </label>
        <label>{t('field.password')}
          <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" dir="ltr" />
        </label>
        <Message type="error">{error}</Message>
        <button className="btn btn-block" disabled={busy}>{busy ? t('common.wait') : t('auth.login')}</button>
      </form>
      <p className="muted center">{t('auth.noAccount')} <Link to="/signup">{t('auth.signup')}</Link></p>
    </div>
  )
}
