// Trainer Home: today's sessions, and past Booked sessions the trainer
// forgot to end (FR-06; they can still be ended). NFR-02: the database only returns
// this trainer's own sessions and clients.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../../lib/auth.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { ammanDateOf, ammanToday, fmtDay, fmtTime } from '../../lib/format.js'
import { Card, Empty, Icon, Loading, Screen, StatusBadge } from '../../components/ui.jsx'

export default function TrainerHome() {
  const { profile } = useAuth()
  const { t, lang } = useLang()
  const [sessions, setSessions] = useState(null)
  const [pastOpen, setPastOpen] = useState([])
  const today = ammanToday()

  useEffect(() => {
    const from = new Date(Date.now() - 2 * 86400000).toISOString()
    const to = new Date(Date.now() + 2 * 86400000).toISOString()
    supabase.from('sessions')
      .select('*, client:users!sessions_client_id_fkey(full_name)')
      .eq('trainer_id', profile.id).gte('date_time', from).lte('date_time', to)
      .order('date_time')
      .then(({ data }) => setSessions((data || []).filter((s) => ammanDateOf(s.date_time) === today)))
    // Booked sessions that started before today (Amman), newest first
    supabase.from('sessions')
      .select('*, client:users!sessions_client_id_fkey(full_name)')
      .eq('trainer_id', profile.id).eq('status', 'Booked')
      .lt('date_time', `${today}T00:00:00+03:00`)
      .order('date_time', { ascending: false })
      .then(({ data }) => setPastOpen(data || []))
  }, [profile.id, today])

  return (
    <Screen title={t('nav.home')}>
      <h2 className="hello">{t('home.welcome', { name: profile.full_name })}</h2>
      <p className="sub">{t('trainer.today')} · {fmtDay(today, lang)}</p>
      {sessions === null ? <Loading /> : sessions.length === 0 ? <Empty>{t('trainer.noToday')}</Empty> : (
        sessions.map((s) => (
          <Link key={s.id} to={`/session/${s.id}`} className="card row-card link-card">
            <div className="time-pill">{fmtTime(s.date_time, lang)}</div>
            <div className="grow">
              <strong>{s.client?.full_name}</strong>
              <div><StatusBadge status={s.status} /></div>
            </div>
            <span className="chev flip"><Icon name="back" /></span>
          </Link>
        ))
      )}
      {pastOpen.length > 0 && (
        <>
          <p className="sub">{t('trainer.pastNotEnded')}</p>
          {pastOpen.map((s) => (
            <Link key={s.id} to={`/session/${s.id}`} className="card row-card link-card">
              <div className="time-pill">{fmtTime(s.date_time, lang)}</div>
              <div className="grow">
                <strong>{s.client?.full_name}</strong>
                <div className="muted small">{fmtDay(ammanDateOf(s.date_time), lang)}</div>
              </div>
              <span className="chev flip"><Icon name="back" /></span>
            </Link>
          ))}
        </>
      )}
      <Link className="btn btn-block btn-ghost" to="/my-times"><Icon name="clock" /> {t('nav.myTimes')}</Link>
    </Screen>
  )
}
