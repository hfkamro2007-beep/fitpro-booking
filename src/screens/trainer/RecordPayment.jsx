// FR-07: after ending the session the trainer records the payment:
// amount, date, method (Cash or CliQ) and client.
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useLang } from '../../lib/i18n.jsx'
import { ammanToday, fmtDateTime } from '../../lib/format.js'
import { Card, Loading, Message, Screen } from '../../components/ui.jsx'

export default function RecordPayment() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { t, lang, errMsg } = useLang()
  const [s, setS] = useState(null)
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(ammanToday())
  const [method, setMethod] = useState('Cash')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.from('sessions').select('*, client:users!sessions_client_id_fkey(full_name)')
      .eq('id', id).maybeSingle().then(({ data }) => setS(data))
    supabase.from('app_settings').select('session_price_jod').maybeSingle()
      .then(({ data }) => data && setAmount(String(data.session_price_jod)))
  }, [id])

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.rpc('record_payment', {
      p_session_id: id, p_amount: Number(amount), p_date: date, p_method: method,
    })
    setBusy(false)
    if (error) setError(errMsg(error))
    else navigate(`/session/${id}`, { replace: true })
  }

  if (!s) return <Screen title={t('pay.record')} back><Loading /></Screen>

  return (
    <Screen title={t('pay.record')} back>
      <Card>
        <form onSubmit={save} className="stack">
          <label>{t('field.client')}
            <input value={s.client?.full_name || ''} readOnly />
          </label>
          <p className="muted small">{t('field.session')}: {fmtDateTime(s.date_time, lang)}</p>
          <label>{t('field.amount')} (JOD)
            <input type="number" required min="0.01" step="0.01" inputMode="decimal" dir="ltr"
              value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label>{t('field.date')}
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <fieldset className="segmented">
            <legend>{t('field.method')}</legend>
            {['Cash', 'CliQ'].map((m) => (
              <label key={m} className={method === m ? 'on' : ''}>
                <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} />
                {t(`method.${m}`)}
              </label>
            ))}
          </fieldset>
          <Message type="error">{error}</Message>
          <button className="btn btn-block" disabled={busy}>{busy ? t('common.wait') : t('pay.save')}</button>
        </form>
      </Card>
    </Screen>
  )
}
