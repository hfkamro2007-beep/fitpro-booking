// My sessions: the client cancels a Booked session (FR-13).
// Before cancelling, warn when less than 24 hours are left (FR-14 rule).
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../../lib/auth.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { fmtDateTime, HOURS_24, jod } from '../../lib/format.js'
import { Card, Empty, Loading, Message, Screen, StatusBadge } from '../../components/ui.jsx'

export default function MySessions() {
  const { profile } = useAuth()
  const { t, lang, errMsg } = useLang()
  const [sessions, setSessions] = useState(null)
  const [price, setPrice] = useState(null)
  const [cancelling, setCancelling] = useState(null) // session being cancelled
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })

  const load = useCallback(async () => {
    const { data } = await supabase.from('sessions')
      .select('*, trainer:users!sessions_trainer_id_fkey(full_name)')
      .eq('client_id', profile.id).order('date_time', { ascending: false })
    setSessions(data || [])
  }, [profile.id])

  useEffect(() => {
    load()
    supabase.from('app_settings').select('session_price_jod').maybeSingle()
      .then(({ data }) => setPrice(data?.session_price_jod))
  }, [load])

  const now = Date.now()
  const upcoming = (sessions || []).filter((s) => s.status === 'Booked' && new Date(s.date_time) > now).reverse()
  const others = (sessions || []).filter((s) => !upcoming.includes(s))
  const isLate = cancelling && new Date(cancelling.date_time) - now < HOURS_24

  async function confirmCancel() {
    setBusy(true)
    const { data, error } = await supabase.rpc('cancel_session', { p_session_id: cancelling.id })
    setBusy(false)
    setCancelling(null)
    if (error) setMsg({ type: 'error', text: errMsg(error) })
    else setMsg({ type: 'success', text: t(data.status === 'Cancelled' ? 'cancel.doneFree' : 'cancel.doneLate') })
    load()
  }

  return (
    <Screen title={t('nav.mySessions')}>
      <Message type={msg.type}>{msg.text}</Message>
      {sessions === null ? <Loading /> : (
        <>
          <h2>{t('sessions.upcoming')}</h2>
          {upcoming.length === 0 && <Empty>{t('home.noNext')}</Empty>}
          {upcoming.map((s) => (
            <Card key={s.id} className="row-card">
              <div className="grow">
                <strong>{fmtDateTime(s.date_time, lang)}</strong>
                <p className="muted">{s.trainer?.full_name}</p>
                <StatusBadge status={s.status} />
              </div>
              <button className="btn btn-small btn-danger-ghost" onClick={() => { setMsg({}); setCancelling(s) }}>
                {t('cancel.button')}
              </button>
            </Card>
          ))}
          <h2>{t('sessions.history')}</h2>
          {others.length === 0 && <Empty>{t('sessions.none')}</Empty>}
          {others.map((s) => (
            <Card key={s.id} className="row-card">
              <div className="grow">
                <strong>{fmtDateTime(s.date_time, lang)}</strong>
                <p className="muted">{s.trainer?.full_name}</p>
              </div>
              <StatusBadge status={s.status} />
            </Card>
          ))}
        </>
      )}

      {cancelling && (
        <div className="sheet-backdrop" onClick={() => !busy && setCancelling(null)}>
          <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>{t('cancel.title')}</h2>
            <p>{fmtDateTime(cancelling.date_time, lang)} · {cancelling.trainer?.full_name}</p>
            {isLate ? (
              <Message type="warn">
                <strong>{t('cancel.lateTitle')}</strong><br />
                {t('cancel.lateRule', { price: price != null ? jod(price, lang) : '' })}
              </Message>
            ) : (
              <Message type="info">{t('cancel.freeRule')}</Message>
            )}
            <button className="btn btn-block btn-danger" disabled={busy} onClick={confirmCancel}>
              {busy ? t('common.wait') : t('cancel.confirm')}
            </button>
            <button className="btn btn-block btn-ghost" disabled={busy} onClick={() => setCancelling(null)}>
              {t('cancel.keep')}
            </button>
          </div>
        </div>
      )}
    </Screen>
  )
}
