// Client Home: welcome with full name, remaining sessions (FR-05), next session.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../../lib/auth.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { fmtDate, fmtDateTime } from '../../lib/format.js'
import { Card, Icon, Loading, Screen } from '../../components/ui.jsx'

export default function ClientHome() {
  const { profile } = useAuth()
  const { t, lang } = useLang()
  const [data, setData] = useState(null)

  useEffect(() => {
    async function load() {
      await supabase.rpc('run_scheduled_jobs') // FR-15: ends expired packages first
      const [pkg, next] = await Promise.all([
        supabase.from('packages').select('*').eq('client_id', profile.id).eq('active', true)
          .order('expiry_date').limit(1).maybeSingle(),
        supabase.from('sessions')
          .select('id, date_time, trainer:users!sessions_trainer_id_fkey(full_name)')
          .eq('client_id', profile.id).eq('status', 'Booked')
          .gt('date_time', new Date().toISOString())
          .order('date_time').limit(1).maybeSingle(),
      ])
      setData({ pkg: pkg.data, next: next.data })
    }
    load()
  }, [profile.id])

  return (
    <Screen title={t('nav.home')}>
      <h2 className="hello">{t('home.welcome', { name: profile.full_name })}</h2>
      {!data ? <Loading /> : (
        <>
          {/* FR-05 remaining sessions in the package */}
          <Card className="stat-card">
            <p className="muted">{t('home.remaining')}</p>
            {data.pkg ? (
              <>
                <p className="big-number">{data.pkg.remaining_sessions}<span> / {data.pkg.total_sessions}</span></p>
                <p className="muted small">{t('home.expires', { date: fmtDate(data.pkg.expiry_date, lang) })}</p>
              </>
            ) : (
              <p>{t('home.noPackage')}</p>
            )}
          </Card>
          <Card>
            <p className="muted">{t('home.nextSession')}</p>
            {data.next ? (
              <p className="strong">{fmtDateTime(data.next.date_time, lang)} · {data.next.trainer?.full_name}</p>
            ) : (
              <p>{t('home.noNext')}</p>
            )}
          </Card>
          <Link className="btn btn-block btn-big" to="/book"><Icon name="calendar" /> {t('home.bookNow')}</Link>
        </>
      )}
    </Screen>
  )
}
