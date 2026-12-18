// All bookings (FR-21): every session with its client, trainer, status and
// payment, newest first. Payments are linked by payments.session_id.
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useLang } from '../../lib/i18n.jsx'
import { asList, fmtDateTime, jod } from '../../lib/format.js'
import { Badge, Card, Empty, Loading, Screen, StatusBadge } from '../../components/ui.jsx'

const STATUSES = ['Booked', 'Ended', 'Cancelled', 'Late Cancelled']

export default function AllBookings() {
  const { t, lang } = useLang()
  const [rows, setRows] = useState(null)
  const [status, setStatus] = useState('All')

  useEffect(() => {
    supabase.from('sessions')
      .select('id, date_time, status, client:users!sessions_client_id_fkey(full_name), trainer:users!sessions_trainer_id_fkey(full_name), payments(amount, paid)')
      .order('date_time', { ascending: false })
      .then(({ data }) => setRows(data || []))
  }, [])

  const shown = (rows || []).filter((s) => status === 'All' || s.status === status)

  const payment = (s) => {
    const p = asList(s.payments)[0] // one-to-one: a session has at most one payment
    if (!p) return <Badge>{t('bookings.noPayment')}</Badge>
    return <Badge kind={p.paid ? 'ok' : 'bad'}>{p.paid ? t('pay.paid') : t('pay.unpaid')} · {jod(p.amount, lang)}</Badge>
  }

  return (
    <Screen title={t('nav.allBookings')} back>
      <label>{t('bookings.status')}
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="All">{t('bookings.all')}</option>
          {STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
        </select>
      </label>
      {rows === null ? <Loading /> : shown.length === 0 ? <Empty>{t('bookings.none')}</Empty> : (
        shown.map((s) => (
          <Card key={s.id}>
            <div className="row-between">
              <strong>{fmtDateTime(s.date_time, lang)}</strong>
              <StatusBadge status={s.status} />
            </div>
            <p className="muted small">
              {t('field.client')}: {s.client?.full_name} · {t('field.trainer')}: {s.trainer?.full_name}
            </p>
            <div>{payment(s)}</div>
          </Card>
        ))
      )}
    </Screen>
  )
}
