// Small building blocks used by every screen.
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { useLang } from '../lib/i18n.jsx'

const ICONS = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  calendar: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
  clock: 'M12 7v5l3 2M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .3-1.5-1.5L17 5l-3-1-1 2h-2L10 4 7 5l.5 1.8L6 8.3 4 8l-1 3 2 1-2 1 1 3 2-.3 1.5 1.5L7 19l3 1 1-2h2l1 2 3-1-.5-1.8 1.5-1.5 2 .3 1-3z',
  users: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM21 19v-1a4 4 0 0 0-3-3.9M15.5 4.1a3 3 0 0 1 0 5.8',
  box: 'M21 8l-9-5-9 5 9 5zM3 8v8l9 5 9-5V8M12 13v8',
  cash: 'M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 10v.01M18 14v.01',
  alert: 'M12 9v4M12 17h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  plus: 'M12 5v14M5 12h14',
  back: 'M15 18l-6-6 6-6',
  check: 'M5 12l5 5 9-10',
  dashboard: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
}

export function Icon({ name, size = 22 }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  )
}

const NAV = {
  Client: [
    ['/home', 'home', 'nav.home'],
    ['/book', 'calendar', 'nav.book'],
    ['/my-sessions', 'list', 'nav.mySessions'],
    ['/notifications', 'bell', 'nav.notifications'],
  ],
  Trainer: [
    ['/home', 'home', 'nav.home'],
    ['/my-times', 'clock', 'nav.myTimesShort'],
    ['/notifications', 'bell', 'nav.notifications'],
  ],
  Secretary: [
    ['/home', 'home', 'nav.home'],
    ['/book-for-client', 'calendar', 'nav.bookForClient'],
  ],
  Manager: [
    ['/home', 'dashboard', 'nav.dashboard'],
    ['/unpaid', 'alert', 'nav.unpaidShort'],
    ['/users', 'users', 'nav.usersShort'],
    ['/packages', 'box', 'nav.packages'],
    ['/payments', 'cash', 'nav.payments'],
  ],
}

// A full screen: top bar with title (and back / settings buttons), content, bottom menu.
export function Screen({ title, back, children }) {
  const { profile } = useAuth()
  const { t } = useLang()
  const navigate = useNavigate()
  const items = profile ? NAV[profile.role] || [] : []
  return (
    <div className="screen">
      <header className="topbar">
        {back ? (
          <button className="icon-btn flip" onClick={() => navigate(-1)} aria-label={t('common.back')}>
            <Icon name="back" />
          </button>
        ) : (
          <span className="brand-dot" aria-hidden="true">F</span>
        )}
        <h1>{title}</h1>
        {profile && (
          <Link className="icon-btn" to="/settings" aria-label={t('settings.title')}>
            <Icon name="gear" />
          </Link>
        )}
      </header>
      <main className="content">{children}</main>
      {items.length > 0 && (
        <nav className="bottomnav">
          {items.map(([to, icon, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
              <Icon name={icon} />
              <span>{t(label)}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}

export function Card({ children, className = '' }) {
  return <section className={`card ${className}`}>{children}</section>
}

export function Loading() {
  const { t } = useLang()
  return <div className="loading"><span className="spinner" /> {t('common.loading')}</div>
}

export function Message({ type = 'info', children }) {
  if (!children) return null
  return <div className={`msg msg-${type}`} role={type === 'error' ? 'alert' : 'status'}>{children}</div>
}

export function Empty({ children }) {
  return <p className="empty">{children}</p>
}

// FSM state badge: Booked, Ended, Cancelled, Late Cancelled
export function StatusBadge({ status }) {
  const { t } = useLang()
  const cls = status.toLowerCase().replace(' ', '-')
  return <span className={`badge badge-${cls}`}>{t(`status.${status}`)}</span>
}

export function Badge({ kind = 'neutral', children }) {
  return <span className={`badge badge-${kind}`}>{children}</span>
}

export function LanguageSwitch() {
  const { lang, setLang } = useLang()
  return (
    <div className="lang-switch" role="group" aria-label="Language / اللغة">
      <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>English</button>
      <button className={lang === 'ar' ? 'on' : ''} onClick={() => setLang('ar')}>العربية</button>
    </div>
  )
}
