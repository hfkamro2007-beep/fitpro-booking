// Secretary Home: greeting and the Booked sessions of all trainers,
// today's and upcoming (earliest first).
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../../lib/auth.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { ammanDateOf, ammanToday, fmtDay, fmtTime } from '../../lib/format.js'
import { Card, Empty, Loading, Screen, StatusBadge } from '../../components/ui.jsx'

export default function SecretaryHome() {
  const { profile } = useAuth()
  const { t, lang } = useLang()
  const [sessions, setSessions] = useState(null)
  const today = ammanToday()

  useEffect(() => {
    supabase.from('sessions')
      .select('id, date_time, status, client:users!sessions_client_id_fkey(full_name), trainer:users!sessions_trainer_id_fkey(full_name)')
      .eq('status', 'Booked')
      .gte('date_time', `${today}T00:00:00+03:00`)   // from the start of today (Amman)
      .order('date_time')
      .then(({ data }) => setSessions(data || []))
  }, [today])

  const card = (s) => (
    <Card key={s.id} className="row-card">
      <div className="time-pill">{fmtTime(s.date_time, lang)}</div>
      <div className="grow">
        <strong>{s.client?.full_name}</strong>
        <div className="muted small">{fmtDay(ammanDateOf(s.date_time), lang)} · {s.trainer?.full_name}</div>
        <div><StatusBadge status={s.status} /></div>
      </div>
    </Card>
  )

  const todays = (sessions || []).filter((s) => ammanDateOf(s.date_time) === today)
  const upcoming = (sessions || []).filter((s) => ammanDateOf(s.date_time) > today)

  return (
    <Screen title={t('nav.home')}>
      <h2 className="hello">{t('home.welcome', { name: profile.full_name })}</h2>
      {sessions === null ? <Loading /> : (
        <>
          <p className="sub">{t('secretary.today')}</p>
          {todays.length === 0 ? <Empty>{t('secretary.noToday')}</Empty> : todays.map(card)}
          <p className="sub">{t('secretary.upcoming')}</p>
          {upcoming.length === 0 ? <Empty>{t('secretary.noUpcoming')}</Empty> : upcoming.map(card)}
        </>
      )}
    </Screen>
  )
}
