// Secretary Home: greeting and the "Book for a client" button.
import { Link } from 'react-router-dom'
import { useAuth } from '../../lib/auth.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { Icon, Screen } from '../../components/ui.jsx'

export default function SecretaryHome() {
  const { profile } = useAuth()
  const { t } = useLang()
  return (
    <Screen title={t('nav.home')}>
      <h2 className="hello">{t('home.welcome', { name: profile.full_name })}</h2>
      <p className="sub">{t('secretary.intro')}</p>
      <Link className="btn btn-block btn-big" to="/book-for-client"><Icon name="calendar" /> {t('nav.bookForClient')}</Link>
    </Screen>
  )
}
