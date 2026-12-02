// Notifications (in-app):
//  Client  - FR-10 reminder 1 hour before, FR-11 reminder 24 hours before
//  Trainer - FR-09 the client cancelled a session
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../../lib/auth.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { fmtDateTime } from '../../lib/format.js'
import { Card, Empty, Icon, Loading, Screen, StatusBadge } from '../../components/ui.jsx'

export default function Notifications() {
  const { profile } = useAuth()
  const { t, lang } = useLang()
  const [items, setItems] = useState(null)

  useEffect(() => {
    async function load() {
      await supabase.rpc('run_scheduled_jobs') // creates any reminders that are due
      const { data } = await supabase
        .from('notifications')
        .select('id, type, created_at, session:sessions(date_time, status, client:users!sessions_client_id_fkey(full_name), trainer:users!sessions_trainer_id_fkey(full_name))')
        .order('created_at', { ascending: false })
      setItems(data || [])
    }
    load()
  }, [])

  function text(n) {
    const when = fmtDateTime(n.session.date_time, lang)
    if (n.type === 'Cancellation') {
      return t('notif.cancelled', { client: n.session.client?.full_name || '', when })
    }
    const key = n.type === 'Reminder 1h' ? 'notif.reminder1h' : 'notif.reminder24h'
    return t(key, { trainer: n.session.trainer?.full_name || '', when })
  }

  return (
    <Screen title={t('nav.notifications')}>
      {items === null ? <Loading /> : items.length === 0 ? (
        <Empty>{profile.role === 'Trainer' ? t('notif.emptyTrainer') : t('notif.emptyClient')}</Empty>
      ) : (
        items.map((n) => (
          <Card key={n.id} className="row-card">
            <span className={`notif-icon ${n.type === 'Cancellation' ? 'warn' : ''}`}>
              <Icon name={n.type === 'Cancellation' ? 'alert' : 'bell'} />
            </span>
            <div className="grow">
              <strong>{t(`notifType.${n.type}`)}</strong>
              <p>{text(n)}</p>
              {n.type === 'Cancellation' && <StatusBadge status={n.session.status} />}
              <p className="muted small">{fmtDateTime(n.created_at, lang)}</p>
            </div>
          </Card>
        ))
      )}
    </Screen>
  )
}
