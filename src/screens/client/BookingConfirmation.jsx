// Booking confirmation (FR-02 / FR-12): the session was created as Booked.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../../lib/auth.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { fmtDateTime } from '../../lib/format.js'
import { Card, Icon, Loading, Screen, StatusBadge } from '../../components/ui.jsx'

export default function BookingConfirmation() {
  const { id } = useParams()
  const { profile } = useAuth()
  const { t, lang } = useLang()
  const [s, setS] = useState(null)

  useEffect(() => {
    supabase.from('sessions')
      .select('*, client:users!sessions_client_id_fkey(full_name), trainer:users!sessions_trainer_id_fkey(full_name)')
      .eq('id', id).maybeSingle()
      .then(({ data }) => setS(data))
  }, [id])

  return (
    <Screen title={t('confirm.title')}>
      {!s ? <Loading /> : (
        <>
          <div className="success-mark"><Icon name="check" size={40} /></div>
          <h2 className="center">{t('confirm.done')}</h2>
          <Card>
            <dl className="details">
              <dt>{t('field.client')}</dt><dd>{s.client?.full_name}</dd>
              <dt>{t('field.trainer')}</dt><dd>{s.trainer?.full_name}</dd>
              <dt>{t('field.dateTime')}</dt><dd>{fmtDateTime(s.date_time, lang)}</dd>
              <dt>{t('field.bookedBy')}</dt><dd>{t(`role.${s.booked_by}`)}</dd>
              <dt>{t('field.status')}</dt><dd><StatusBadge status={s.status} /></dd>
            </dl>
          </Card>
          {profile.role === 'Client' ? (
            <Link className="btn btn-block" to="/my-sessions">{t('nav.mySessions')}</Link>
          ) : (
            <Link className="btn btn-block" to="/book-for-client">{t('confirm.another')}</Link>
          )}
          <Link className="btn btn-block btn-ghost" to="/home">{t('nav.home')}</Link>
        </>
      )}
    </Screen>
  )
}
