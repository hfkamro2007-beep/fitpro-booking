// Payments list (FR-07 payments recorded by trainers, FR-14 unpaid late cancellations).
// A payment has no client column: the client is found through its session
// (payments.session_id -> sessions.client_id).
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useLang } from '../../lib/i18n.jsx'
import { fmtDate, fmtDateTime, jod } from '../../lib/format.js'
import { Badge, Card, Empty, Loading, Screen } from '../../components/ui.jsx'

export default function Payments() {
  const { t, lang } = useLang()
  const [rows, setRows] = useState(null)

  useEffect(() => {
    supabase.from('payments')
      .select('*, session:sessions(date_time, status, client:users!sessions_client_id_fkey(full_name))')
      .order('date', { ascending: false })
      .then(({ data }) => setRows(data || []))
  }, [])

  const total = (paid) => (rows || []).filter((p) => p.paid === paid).reduce((a, p) => a + Number(p.amount), 0)

  return (
    <Screen title={t('nav.payments')}>
      {rows === null ? <Loading /> : (
        <>
          <div className="tiles two">
            <div className="tile"><strong>{jod(total(true), lang)}</strong><span>{t('dash.paidTotal')}</span></div>
            <div className="tile warn"><strong>{jod(total(false), lang)}</strong><span>{t('dash.unpaidTotal')}</span></div>
          </div>
          {rows.length === 0 && <Empty>{t('pay.none')}</Empty>}
          {rows.map((p) => (
            <Card key={p.id}>
              <div className="row-between">
                <strong>{p.session?.client?.full_name}</strong>
                <strong>{jod(p.amount, lang)}</strong>
              </div>
              <div className="row-between">
                <span className="muted small">
                  {fmtDate(p.date, lang)} · {p.method ? t(`method.${p.method}`) : t('pay.noMethod')}
                </span>
                <Badge kind={p.paid ? 'ok' : 'bad'}>{p.paid ? t('pay.paid') : t('pay.unpaid')}</Badge>
              </div>
              {p.session && (
                <p className="muted small">
                  {t('field.session')}: {fmtDateTime(p.session.date_time, lang)} · {t(`status.${p.session.status}`)}
                </p>
              )}
            </Card>
          ))}
        </>
      )}
    </Screen>
  )
}
