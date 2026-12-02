// Packages: active and expired ones. FR-15: a package ends two months
// after the purchase date (expiry date = purchase date + 2 months).
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useLang } from '../../lib/i18n.jsx'
import { fmtDate } from '../../lib/format.js'
import { Badge, Card, Empty, Loading, Screen } from '../../components/ui.jsx'

export default function Packages() {
  const { t, lang } = useLang()
  const [rows, setRows] = useState(null)

  useEffect(() => {
    async function load() {
      await supabase.rpc('run_scheduled_jobs') // ends packages that reached their expiry date
      const { data } = await supabase.from('packages')
        .select('*, client:users!packages_client_id_fkey(full_name)')
        .order('expiry_date', { ascending: false })
      setRows(data || [])
    }
    load()
  }, [])

  const section = (title, list) => (
    <>
      <h2>{title} ({list.length})</h2>
      {list.length === 0 && <Empty>-</Empty>}
      {list.map((p) => (
        <Card key={p.id}>
          <div className="row-between">
            <strong>{p.client?.full_name}</strong>
            <Badge kind={p.active ? 'ok' : 'bad'}>{p.active ? t('pkg.active') : t('pkg.expired')}</Badge>
          </div>
          <dl className="details compact">
            <dt>{t('pkg.remaining')}</dt><dd>{p.remaining_sessions} / {p.total_sessions}</dd>
            <dt>{t('pkg.purchase')}</dt><dd>{fmtDate(p.purchase_date, lang)}</dd>
            <dt>{t('pkg.expiry')}</dt><dd>{fmtDate(p.expiry_date, lang)}</dd>
          </dl>
        </Card>
      ))}
    </>
  )

  return (
    <Screen title={t('nav.packages')}>
      {rows === null ? <Loading /> : (
        <>
          {section(t('pkg.expiredList'), rows.filter((p) => !p.active))}
          {section(t('pkg.activeList'), rows.filter((p) => p.active))}
        </>
      )}
    </Screen>
  )
}
