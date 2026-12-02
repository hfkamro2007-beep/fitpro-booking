// FR-12: the secretary books for a client who called or sent a WhatsApp
// message. Step 1: choose the client; then the same booking flow as the client.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useLang } from '../../lib/i18n.jsx'
import { Empty, Icon, Loading, Screen } from '../../components/ui.jsx'

export default function BookForClient() {
  const { t } = useLang()
  const [clients, setClients] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    supabase.from('users').select('id, full_name, phone').eq('role', 'Client').order('full_name')
      .then(({ data }) => setClients(data || []))
  }, [])

  const q = search.trim().toLowerCase()
  const shown = (clients || []).filter((c) =>
    !q || c.full_name.toLowerCase().includes(q) || (c.phone || '').includes(q))

  return (
    <Screen title={t('nav.bookForClient')}>
      <label className="search">
        {t('secretary.chooseClient')}
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('secretary.search')} />
      </label>
      {clients === null ? <Loading /> : shown.length === 0 ? <Empty>{t('secretary.noClients')}</Empty> : (
        shown.map((c) => (
          <Link key={c.id} to={`/book?client=${c.id}`} className="card row-card link-card">
            <span className="avatar">{c.full_name.charAt(0)}</span>
            <div className="grow">
              <strong>{c.full_name}</strong>
              <p className="muted small" dir="ltr">{c.phone}</p>
            </div>
            <span className="chev flip"><Icon name="back" /></span>
          </Link>
        ))
      )}
    </Screen>
  )
}
