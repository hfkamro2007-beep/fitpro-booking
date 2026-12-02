// Account settings: language switch (NFR-04) and log out.
import { useAuth } from '../../lib/auth.jsx'
import { useLang } from '../../lib/i18n.jsx'
import { Card, LanguageSwitch, Screen } from '../../components/ui.jsx'

export default function Settings() {
  const { profile, signOut } = useAuth()
  const { t } = useLang()
  return (
    <Screen title={t('settings.title')} back>
      <Card>
        <dl className="details">
          <dt>{t('field.fullName')}</dt><dd>{profile.full_name}</dd>
          <dt>{t('field.email')}</dt><dd dir="ltr">{profile.email}</dd>
          <dt>{t('field.phone')}</dt><dd dir="ltr">{profile.phone || '-'}</dd>
          <dt>{t('field.role')}</dt><dd>{t(`role.${profile.role}`)}</dd>
        </dl>
      </Card>
      <Card>
        <h2>{t('settings.language')}</h2>
        <LanguageSwitch />
      </Card>
      <button className="btn btn-block btn-danger" onClick={signOut}>{t('settings.logout')}</button>
    </Screen>
  )
}
