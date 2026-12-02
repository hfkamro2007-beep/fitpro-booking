import { Link } from 'react-router-dom'
import { useLang } from '../../lib/i18n.jsx'
import { LanguageSwitch } from '../../components/ui.jsx'

export default function Welcome() {
  const { t } = useLang()
  return (
    <div className="welcome">
      <LanguageSwitch />
      <div className="welcome-hero">
        <img src="/icon.svg" alt="" width="72" height="72" />
        <h1>FitPro</h1>
        <p className="welcome-sub">{t('welcome.system')}</p>
        <p className="welcome-text">{t('welcome.text')}</p>
      </div>
      <div className="stack">
        <Link className="btn btn-block" to="/login">{t('auth.login')}</Link>
        <Link className="btn btn-block btn-ghost" to="/signup">{t('auth.signup')}</Link>
      </div>
    </div>
  )
}
