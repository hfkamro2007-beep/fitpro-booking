// Client Home: welcome with full name, remaining sessions (FR-05), next session.
// With no usable package (none, used up or expired), the client can buy one.
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../../lib/auth.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { ammanToday, fmtDate, fmtDateTime } from '../../lib/format.js'
import { Card, Icon, Loading, Message, Screen } from '../../components/ui.jsx'

export default function ClientHome() {
  const { profile } = useAuth()
  const { t, lang, errMsg } = useLang()
  const [data, setData] = useState(null)
  const [buying, setBuying] = useState(null) // 4 or 8 while the confirm is open
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    await supabase.rpc('run_scheduled_jobs') // FR-15: ends expired packages first
    const [pkgs, next] = await Promise.all([
      supabase.from('packages').select('*').eq('client_id', profile.id).eq('active', true)
        .order('expiry_date'),
      supabase.from('sessions')
        .select('id, date_time, trainer:users!sessions_trainer_id_fkey(full_name)')
        .eq('client_id', profile.id).eq('status', 'Booked')
        .gt('date_time', new Date().toISOString())
        .order('date_time').limit(1).maybeSingle(),
    ])
    // usable = sessions left and not expired (same rule as the database)
    const today = ammanToday()
    const pkg = (pkgs.data || []).find((p) => p.remaining_sessions > 0 && p.expiry_date > today) || null
    setData({ pkg, next: next.data })
  }, [profile.id])

  useEffect(() => { load() }, [load])

  async function buy() {
    setBusy(true)
    setError('')
    const { error } = await supabase.rpc('buy_package', { p_total: buying })
    setBusy(false)
    setBuying(null)
    if (error) setError(errMsg(error))
    load() // shows the new remaining sessions (FR-05)
  }

  return (
    <Screen title={t('nav.home')}>
      <h2 className="hello">{t('home.welcome', { name: profile.full_name })}</h2>
      <Message type="error">{error}</Message>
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
          {!data.pkg && (
            <Card>
              <h2>{t('buy.title')}</h2>
              <div className="choice-list">
                <button className="choice" onClick={() => setBuying(4)}>{t('buy.option4')}</button>
                <button className="choice" onClick={() => setBuying(8)}>{t('buy.option8')}</button>
              </div>
            </Card>
          )}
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

      {buying && (
        <div className="sheet-backdrop" onClick={() => !busy && setBuying(null)}>
          <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>{t('buy.confirm', { n: buying })}</h2>
            <button className="btn btn-block" disabled={busy} onClick={buy}>
              {busy ? t('common.wait') : t('buy.yes')}
            </button>
            <button className="btn btn-block btn-ghost" disabled={busy} onClick={() => setBuying(null)}>
              {t('buy.no')}
            </button>
          </div>
        </div>
      )}
    </Screen>
  )
}
