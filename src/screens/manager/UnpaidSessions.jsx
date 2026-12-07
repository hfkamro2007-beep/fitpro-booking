// FR-08: sessions that ended without any payment recorded.
// (Sessions paid from a package are not listed: they are already covered.)
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useLang } from '../../lib/i18n.jsx'
import { asList, fmtDateTime } from '../../lib/format.js'
import { Card, Empty, Loading, Screen } from '../../components/ui.jsx'

export async function unpaidSessions() {
  const { data } = await supabase.from('sessions')
    .select('id, date_time, package_id, payments(id), client:users!sessions_client_id_fkey(full_name, phone), trainer:users!sessions_trainer_id_fkey(full_name)')
    .eq('status', 'Ended').is('package_id', null)
    .order('date_time', { ascending: false })
  return (data || []).filter((s) => asList(s.payments).length === 0) // payment is one object or null
}

export default function UnpaidSessions() {
  const { t, lang } = useLang()
  const [rows, setRows] = useState(null)

  useEffect(() => { unpaidSessions().then(setRows) }, [])

  return (
    <Screen title={t('nav.unpaid')}>
      <p className="sub">{t('unpaid.intro')}</p>
      {rows === null ? <Loading /> : rows.length === 0 ? <Empty>{t('unpaid.none')}</Empty> : (
        rows.map((s) => (
          <Card key={s.id} className="row-card">
            <div className="grow">
              <strong>{fmtDateTime(s.date_time, lang)}</strong>
              <p>{t('field.client')}: {s.client?.full_name} <span className="muted small" dir="ltr">{s.client?.phone}</span></p>
              <p className="muted">{t('field.trainer')}: {s.trainer?.full_name}</p>
            </div>
          </Card>
        ))
      )}
    </Screen>
  )
}
