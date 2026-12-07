// Session details: the trainer ends the session (FSM Booked -> Ended).
// FR-06: with a package, one session is deducted (done by the database).
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useLang } from '../../lib/i18n.jsx'
import { asList, fmtDate, fmtDateTime, jod } from '../../lib/format.js'
import { Badge, Card, Loading, Message, Screen, StatusBadge } from '../../components/ui.jsx'

export default function SessionDetails() {
  const { id } = useParams()
  const { t, lang, errMsg } = useLang()
  const [s, setS] = useState(null)
  const [pkg, setPkg] = useState(undefined)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })

  const load = useCallback(async () => {
    const { data } = await supabase.from('sessions')
      .select('*, client:users!sessions_client_id_fkey(id, full_name, phone), payments(*)')
      .eq('id', id).maybeSingle()
    setS(data)
    if (data) {
      const { data: p } = await supabase.from('packages').select('*')
        .eq('client_id', data.client_id).eq('active', true).order('expiry_date').limit(1).maybeSingle()
      setPkg(p)
    }
  }, [id])

  useEffect(() => { load() }, [load])

  async function endSession() {
    setBusy(true)
    setMsg({})
    const { data, error } = await supabase.rpc('end_session', { p_session_id: id })
    setBusy(false)
    if (error) setMsg({ type: 'error', text: errMsg(error) })
    else setMsg({
      type: 'success',
      text: data.package_used
        ? t('end.donePackage', { n: data.remaining_sessions })
        : t('end.doneNoPackage'),
    })
    load()
  }

  if (s === null) return <Screen title={t('session.title')} back><Loading /></Screen>
  if (!s) return <Screen title={t('session.title')} back><Message type="error">{t('err.NOT_ALLOWED')}</Message></Screen>

  const started = new Date(s.date_time) <= new Date()
  const payments = asList(s.payments) // one object or null (payments.session_id is unique)
  const paid = payments.some((p) => p.paid)

  return (
    <Screen title={t('session.title')} back>
      <Message type={msg.type}>{msg.text}</Message>
      <Card>
        <dl className="details">
          <dt>{t('field.client')}</dt><dd>{s.client?.full_name}</dd>
          <dt>{t('field.phone')}</dt><dd dir="ltr">{s.client?.phone || '-'}</dd>
          <dt>{t('field.dateTime')}</dt><dd>{fmtDateTime(s.date_time, lang)}</dd>
          <dt>{t('field.bookedBy')}</dt><dd>{t(`role.${s.booked_by}`)}</dd>
          <dt>{t('field.status')}</dt><dd><StatusBadge status={s.status} /></dd>
          <dt>{t('field.package')}</dt>
          <dd>{pkg ? t('session.pkgInfo', { r: pkg.remaining_sessions, total: pkg.total_sessions, date: fmtDate(pkg.expiry_date, lang) }) : t('home.noPackage')}</dd>
        </dl>
      </Card>

      {s.status === 'Booked' && (
        <>
          {!started && <Message type="info">{t('end.notYet')}</Message>}
          <button className="btn btn-block btn-big" disabled={!started || busy} onClick={endSession}>
            {busy ? t('common.wait') : t('end.button')}
          </button>
        </>
      )}

      {s.status === 'Ended' && (
        <Card>
          <h2>{t('nav.payments')}</h2>
          {payments.length === 0 && <p className="muted">{t('pay.none')}</p>}
          {payments.map((p) => (
            <p key={p.id}>
              {jod(p.amount, lang)} · {p.method ? t(`method.${p.method}`) : '-'} · {fmtDate(p.date, lang)}{' '}
              <Badge kind={p.paid ? 'ok' : 'bad'}>{p.paid ? t('pay.paid') : t('pay.unpaid')}</Badge>
            </p>
          ))}
          {!paid && <Link className="btn btn-block" to={`/session/${s.id}/payment`}>{t('pay.record')}</Link>}
        </Card>
      )}
    </Screen>
  )
}
