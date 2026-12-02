// Users and roles: only the Manager can set someone as Trainer or Secretary.
// (Also enforced by the database security rules.)
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../../lib/auth.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { Card, Loading, Message, Screen } from '../../components/ui.jsx'

const ROLES = ['Client', 'Trainer', 'Secretary', 'Manager']

export default function UsersRoles() {
  const { profile } = useAuth()
  const { t, errMsg } = useLang()
  const [users, setUsers] = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })

  async function load() {
    const { data } = await supabase.from('users').select('*').order('role').order('full_name')
    setUsers(data || [])
  }
  useEffect(() => { load() }, [])

  async function changeRole(user, role) {
    setMsg({})
    const { error } = await supabase.from('users').update({ role }).eq('id', user.id)
    if (error) setMsg({ type: 'error', text: errMsg(error) })
    else setMsg({ type: 'success', text: t('users.saved', { name: user.full_name, role: t(`role.${role}`) }) })
    load()
  }

  return (
    <Screen title={t('nav.users')}>
      <Message type={msg.type}>{msg.text}</Message>
      {users === null ? <Loading /> : users.map((u) => (
        <Card key={u.id} className="row-card">
          <div className="grow">
            <strong>{u.full_name}</strong>
            <p className="muted small" dir="ltr">{u.email} · {u.phone || '-'}</p>
            <p className="muted small">{t('field.consent')}: {u.data_consent ? '✓' : '✗'}</p>
          </div>
          <select value={u.role} disabled={u.id === profile.id} aria-label={t('field.role')}
            onChange={(e) => changeRole(u, e.target.value)}>
            {ROLES.map((r) => <option key={r} value={r}>{t(`role.${r}`)}</option>)}
          </select>
        </Card>
      ))}
    </Screen>
  )
}
