// FR-04: the trainer adds or removes his available times for each day.
// Booked times (is_booked = true, FR-03) are shown as Booked and cannot be removed.
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../../lib/auth.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { addDays, ammanToday, dayButtonLabels, fmtClock, fmtDay } from '../../lib/format.js'
import { Badge, Card, Empty, Icon, Loading, Message, Screen } from '../../components/ui.jsx'

const DAYS_AHEAD = 14

// Default end time: one hour after the start (latest 23:59).
function plusOneHour(time) {
  const [h, m] = time.split(':').map(Number)
  if (h >= 23) return '23:59'
  return `${String(h + 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export default function MyAvailableTimes() {
  const { profile } = useAuth()
  const { t, lang, errMsg } = useLang()
  const today = ammanToday()
  const days = Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i))
  const [day, setDay] = useState(today)
  const [times, setTimes] = useState(null)
  const [start, setStart] = useState('16:00')
  const [end, setEnd] = useState('17:00')
  const [msg, setMsg] = useState({ type: '', text: '' })

  const load = useCallback(async () => {
    const { data } = await supabase.from('available_times').select('*')
      .eq('trainer_id', profile.id).eq('date', day).order('start_time')
    setTimes(data || [])
  }, [profile.id, day])

  useEffect(() => { load() }, [load])

  async function add(e) {
    e.preventDefault()
    setMsg({})
    const { error } = await supabase.from('available_times')
      .insert({ trainer_id: profile.id, date: day, start_time: start, end_time: end })
    if (error) setMsg({ type: 'error', text: errMsg(error) })
    else {
      setMsg({ type: 'success', text: t('times.added') })
      load()
    }
  }

  async function remove(id) {
    setMsg({})
    const { error } = await supabase.from('available_times').delete().eq('id', id)
    if (error) setMsg({ type: 'error', text: errMsg(error) })
    load()
  }

  return (
    <Screen title={t('nav.myTimes')}>
      <div className="day-strip">
        {days.map((d) => (
          <button key={d} className={`day ${day === d ? 'on' : ''}`} onClick={() => { setDay(d); setMsg({}) }}>
            <span className="small">{dayButtonLabels(d, lang).weekday}</span>
            <strong>{dayButtonLabels(d, lang).dayMonth}</strong>
          </button>
        ))}
      </div>
      <p className="sub">{fmtDay(day, lang)}</p>
      <Message type={msg.type}>{msg.text}</Message>
      <Card>
        <h2>{t('times.list')}</h2>
        {times === null ? <Loading /> : times.length === 0 ? <Empty>{t('book.noTimes')}</Empty> : (
          <ul className="plain-list">
            {times.map((a) => (
              <li key={a.id}>
                <span>{fmtClock(a.start_time, lang)} – {fmtClock(a.end_time, lang)}</span>
                {a.is_booked ? (
                  <Badge kind="neutral">{t('times.booked')}</Badge>
                ) : (
                  <button className="btn btn-small btn-danger-ghost" onClick={() => remove(a.id)}>{t('times.remove')}</button>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="muted small">{t('times.bookedHint')}</p>
      </Card>
      <Card>
        <h2>{t('times.add')}</h2>
        <form onSubmit={add} className="row-form">
          <label>{t('times.start')}
            <input type="time" required value={start} step="900"
              onChange={(e) => { setStart(e.target.value); setEnd(plusOneHour(e.target.value)) }} />
          </label>
          <label>{t('times.end')}
            <input type="time" required value={end} step="900" onChange={(e) => setEnd(e.target.value)} />
          </label>
          <button className="btn"><Icon name="plus" /> {t('times.addButton')}</button>
        </form>
      </Card>
    </Screen>
  )
}
