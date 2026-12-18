// Manager Dashboard: key numbers and links to the manager screens
// (Today / Upcoming open All bookings, FR-21).
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../../lib/auth.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { ammanDateOf, ammanToday, jod } from '../../lib/format.js'
import { Icon, Loading, Screen } from '../../components/ui.jsx'
import { unpaidSessions } from './UnpaidSessions.jsx'

export default function Dashboard() {
  const { profile } = useAuth()
  const { t, lang } = useLang()
  const [stats, setStats] = useState(null)

  useEffect(() => {
    async function load() {
      await supabase.rpc('run_scheduled_jobs') // FR-15 package expiry
      const today = ammanToday()
      const [sessions, unpaid, packages, payments] = await Promise.all([
        supabase.from('sessions').select('date_time, status'),
        unpaidSessions(),
        supabase.from('packages').select('active'),
        supabase.from('payments').select('amount, paid'),
      ])
      const s = sessions.data || []
      const p = payments.data || []
      setStats({
        today: s.filter((x) => ammanDateOf(x.date_time) === today && x.status !== 'Cancelled').length,
        upcoming: s.filter((x) => x.status === 'Booked' && new Date(x.date_time) > new Date()).length,
        unpaid: unpaid.length,
        activePkgs: (packages.data || []).filter((x) => x.active).length,
        expiredPkgs: (packages.data || []).filter((x) => !x.active).length,
        paidTotal: p.filter((x) => x.paid).reduce((a, x) => a + Number(x.amount), 0),
        unpaidTotal: p.filter((x) => !x.paid).reduce((a, x) => a + Number(x.amount), 0),
      })
    }
    load()
  }, [])

  const tiles = stats && [
    ['dash.today', stats.today, '/bookings', 'calendar'],
    ['dash.upcoming', stats.upcoming, '/bookings', 'list'],
    ['nav.unpaid', stats.unpaid, '/unpaid', 'alert', stats.unpaid > 0],
    ['dash.activePkgs', stats.activePkgs, '/packages', 'box'],
    ['dash.expiredPkgs', stats.expiredPkgs, '/packages', 'box'],
    ['dash.paidTotal', jod(stats.paidTotal, lang), '/payments', 'cash'],
    ['dash.unpaidTotal', jod(stats.unpaidTotal, lang), '/payments', 'cash', stats.unpaidTotal > 0],
  ]

  return (
    <Screen title={t('nav.dashboard')}>
      <h2 className="hello">{t('home.welcome', { name: profile.full_name })}</h2>
      {!stats ? <Loading /> : (
        <div className="tiles">
          {tiles.map(([label, value, to, icon, warn]) => {
            const Tile = to ? Link : 'div'
            return (
              <Tile key={label} to={to || undefined} className={`tile ${warn ? 'warn' : ''}`}>
                <Icon name={icon} />
                <strong>{value}</strong>
                <span>{t(label)}</span>
              </Tile>
            )
          })}
        </div>
      )}
      <Link className="btn btn-block btn-ghost" to="/bookings"><Icon name="list" /> {t('nav.allBookings')}</Link>
      <Link className="btn btn-block btn-ghost" to="/users"><Icon name="users" /> {t('nav.users')}</Link>
    </Screen>
  )
}
