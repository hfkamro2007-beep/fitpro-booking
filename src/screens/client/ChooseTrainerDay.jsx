// Booking flow step 3-4: choose the trainer and the day.
// Used by the Client (FR-02) and by the Secretary for a client (FR-12, ?client=<id>).
import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../../lib/auth.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { addDays, ammanToday, dayButtonLabels, slotStart } from '../../lib/format.js'
import { Card, Empty, Loading, Message, Screen } from '../../components/ui.jsx'
import { ClientBanner } from './AvailableTimes.jsx'

const DAYS_AHEAD = 14

export default function ChooseTrainerDay() {
  const { profile } = useAuth()
  const { t, lang } = useLang()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const clientId = params.get('client')
  const [trainers, setTrainers] = useState(null)
  const [trainer, setTrainer] = useState(params.get('trainer') || '')
  const [day, setDay] = useState(params.get('date') || '')
  const [daysWithTimes, setDaysWithTimes] = useState(new Set())
  const [message, setMessage] = useState('')

  const today = ammanToday()
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i))

  useEffect(() => {
    supabase.from('users').select('id, full_name').eq('role', 'Trainer').order('full_name')
      .then(({ data }) => {
        setTrainers(data || [])
        if (data?.length === 1) setTrainer(data[0].id)
      })
  }, [])

  // Mark the days that have free times for the chosen trainer (FR-01).
  // Only times with is_booked = false are shown (FR-03).
  useEffect(() => {
    if (!trainer) return
    supabase.from('available_times').select('date, start_time')
      .eq('trainer_id', trainer).eq('is_booked', false).gte('date', today).lte('date', days[days.length - 1])
      .then(({ data }) => {
        const now = new Date()
        setDaysWithTimes(new Set((data || []).filter((a) => slotStart(a.date, a.start_time) > now).map((a) => a.date)))
      })
  }, [trainer]) // eslint-disable-line react-hooks/exhaustive-deps

  if (profile.role === 'Secretary' && !clientId) return <Navigate to="/book-for-client" replace />

  function showTimes() {
    setMessage('')
    // Step 4: no available times on that day -> message, choose another day.
    if (!daysWithTimes.has(day)) {
      setMessage(t('book.noTimes'))
      return
    }
    const q = new URLSearchParams({ trainer, date: day })
    if (clientId) q.set('client', clientId)
    navigate(`/book/times?${q}`)
  }

  return (
    <Screen title={t('book.chooseTitle')} back={profile.role === 'Secretary'}>
      {clientId && <ClientBanner clientId={clientId} />}
      <Card>
        <h2>1. {t('book.chooseTrainer')}</h2>
        {trainers === null ? <Loading /> : trainers.length === 0 ? <Empty>{t('book.noTrainers')}</Empty> : (
          <div className="choice-list">
            {trainers.map((tr) => (
              <button key={tr.id} className={`choice ${trainer === tr.id ? 'on' : ''}`}
                onClick={() => { setTrainer(tr.id); setMessage('') }}>
                <span className="avatar">{tr.full_name.charAt(0)}</span> {tr.full_name}
              </button>
            ))}
          </div>
        )}
      </Card>
      {trainer && (
        <Card>
          <h2>2. {t('book.chooseDay')}</h2>
          <div className="day-strip">
            {days.map((d) => {
              const l = dayButtonLabels(d, lang)
              return (
                <button key={d} className={`day ${day === d ? 'on' : ''} ${daysWithTimes.has(d) ? 'has' : ''}`}
                  onClick={() => { setDay(d); setMessage('') }}>
                  <span className="small">{l.weekday}</span>
                  <strong>{l.dayMonth}</strong>
                </button>
              )
            })}
          </div>
          <p className="muted small"><span className="dot" /> {t('book.dotHint')}</p>
        </Card>
      )}
      <Message type="warn">{message}</Message>
      <button className="btn btn-block btn-big" disabled={!trainer || !day} onClick={showTimes}>
        {t('book.showTimes')}
      </button>
    </Screen>
  )
}
