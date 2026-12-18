// Account settings: correct own name and phone (FR-18), language switch
// (NFR-04) and log out. Email and role are read-only.
import { useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../../lib/auth.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { checkFullName, checkPhone } from '../../lib/validation.js'
import { Card, LanguageSwitch, Message, Screen } from '../../components/ui.jsx'

const CHECKS = { full_name: checkFullName, phone: checkPhone }

export default function Settings() {
  const { profile, signOut, reloadProfile } = useAuth()
  const { t, errMsg } = useLang()
  const [form, setForm] = useState({ full_name: profile.full_name || '', phone: profile.phone || '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value })
    setInfo('')
    if (fieldErrors[k]) setFieldErrors({ ...fieldErrors, [k]: CHECKS[k](e.target.value) })
  }
  const blur = (k) => () => setFieldErrors({ ...fieldErrors, [k]: CHECKS[k](form[k]) })

  async function save(e) {
    e.preventDefault()
    setError('')
    setInfo('')
    const errs = { full_name: checkFullName(form.full_name), phone: checkPhone(form.phone) }
    setFieldErrors(errs)
    if (errs.full_name || errs.phone) return
    setBusy(true)
    // FR-18: only full_name and phone of the caller's own row change
    const { data, error } = await supabase.rpc('update_my_profile', {
      p_full_name: form.full_name.trim(),
      p_phone: form.phone.trim(),
    })
    setBusy(false)
    if (error) return setError(errMsg(error))
    setForm({ full_name: data.full_name, phone: data.phone })
    setInfo(t('settings.saved'))
    reloadProfile()
  }

  const fieldError = (k) => fieldErrors[k] ? <span className="field-error" role="alert">{t(`err.${fieldErrors[k]}`)}</span> : null

  return (
    <Screen title={t('settings.title')} back>
      <Card>
        <form onSubmit={save} className="stack" noValidate>
          <label>{t('field.fullName')}
            <input value={form.full_name} onChange={set('full_name')} onBlur={blur('full_name')}
              autoComplete="name" aria-invalid={Boolean(fieldErrors.full_name)} />
            {fieldError('full_name')}
          </label>
          <label>{t('field.phone')}
            <input type="tel" inputMode="numeric" value={form.phone} onChange={set('phone')} onBlur={blur('phone')}
              autoComplete="tel" dir="ltr" placeholder="07XXXXXXXX" aria-invalid={Boolean(fieldErrors.phone)} />
            {fieldError('phone')}
          </label>
          <dl className="details">
            <dt>{t('field.email')}</dt><dd dir="ltr">{profile.email}</dd>
            <dt>{t('field.role')}</dt><dd>{t(`role.${profile.role}`)}</dd>
          </dl>
          <Message type="error">{error}</Message>
          <Message type="success">{info}</Message>
          <button className="btn btn-block" disabled={busy}>
            {busy ? t('common.wait') : t('settings.save')}
          </button>
        </form>
      </Card>
      <Card>
        <h2>{t('settings.language')}</h2>
        <LanguageSwitch />
      </Card>
      <button className="btn btn-block btn-danger" onClick={signOut}>{t('settings.logout')}</button>
    </Screen>
  )
}
