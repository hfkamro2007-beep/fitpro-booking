// Booking flow steps 5-7: show available times (FR-01), choose one, Book.
// The database checks again that the time is still free (step 6) and
// marks it is_booked = true (FR-03) in the same safe step.
// Only times with is_booked = false are listed.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useLang } from '../../lib/i18n.jsx'
import { fmtClock, fmtDay, slotStart } from '../../lib/format.js'
import { Card, Empty, Loading, Message, Screen } from '../../components/ui.jsx'

// Secretary: shows for which client she is booking.
export function ClientBanner({ clientId }) {
  const { t } = useLang()
  const [name, setName] = useState('')
  useEffect(() => {
    supabase.from('users').select('full_name').eq('id', clientId).maybeSingle()
      .then(({ data }) => setName(data?.full_name || ''))
  }, [clientId])
  return <div className="banner">{t('book.forClient', { name })}</div>
}

export default function AvailableTimes() {
  const { t, lang, errMsg } = useLang()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const trainerId = params.get('trainer')
  const date = params.get('date')
  const clientId = params.get('client')
  const [trainerName, setTrainerName] = useState('')
  const [times, setTimes] = useState(null)
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data } = await supabase.from('available_times').select('*')
      .eq('trainer_id', trainerId).eq('date', date).eq('is_booked', false).order('start_time')
    const now = new Date()
    setTimes((data || []).filter((a) => slotStart(a.date, a.start_time) > now))
  }, [trainerId, date])

  useEffect(() => {
    load()
    supabase.from('users').select('full_name').eq('id', trainerId).maybeSingle()
      .then(({ data }) => setTrainerName(data?.full_name || ''))
  }, [load, trainerId])

  async function book() {
    setBusy(true)
    setError('')
    const { data, error } = await supabase.rpc('book_session', {
      p_available_time_id: selected,
      p_client_id: clientId || null,
    })
    setBusy(false)
    if (error) {
      // Step 6 "No": "This time is not available" -> back to the available times.
      setError(errMsg(error))
      setSelected(null)
      load()
      return
    }
    navigate(`/book/done/${data.id}`, { replace: true })
  }

  return (
    <Screen title={t('book.timesTitle')} back>
      {clientId && <ClientBanner clientId={clientId} />}
      <p className="sub">{trainerName} · {fmtDay(date, lang)}</p>
      <Message type="error">{error}</Message>
      {times === null ? <Loading /> : times.length === 0 ? (
        <Card>
          <Empty>{t('book.noTimes')}</Empty>
          <button className="btn btn-block btn-ghost" onClick={() => navigate(-1)}>{t('book.chooseOtherDay')}</button>
        </Card>
      ) : (
        <>
          <div className="time-grid">
            {times.map((a) => (
              <button key={a.id} className={`time ${selected === a.id ? 'on' : ''}`} onClick={() => setSelected(a.id)}>
                {fmtClock(a.start_time, lang)}
                <span className="small">– {fmtClock(a.end_time, lang)}</span>
              </button>
            ))}
          </div>
          <button className="btn btn-block btn-big" disabled={!selected || busy} onClick={book}>
            {busy ? t('common.wait') : t('book.book')}
          </button>
        </>
      )}
    </Screen>
  )
}
