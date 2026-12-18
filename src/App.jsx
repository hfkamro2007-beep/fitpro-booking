// All screens and who may open them.
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth.jsx'
import { useLang } from './lib/i18n.jsx'
import { Loading } from './components/ui.jsx'

import Welcome from './screens/shared/Welcome.jsx'
import SignUp from './screens/shared/SignUp.jsx'
import LogIn from './screens/shared/LogIn.jsx'
import Settings from './screens/shared/Settings.jsx'
import Notifications from './screens/shared/Notifications.jsx'

import ClientHome from './screens/client/ClientHome.jsx'
import ChooseTrainerDay from './screens/client/ChooseTrainerDay.jsx'
import AvailableTimes from './screens/client/AvailableTimes.jsx'
import BookingConfirmation from './screens/client/BookingConfirmation.jsx'
import MySessions from './screens/client/MySessions.jsx'

import TrainerHome from './screens/trainer/TrainerHome.jsx'
import MyAvailableTimes from './screens/trainer/MyAvailableTimes.jsx'
import SessionDetails from './screens/trainer/SessionDetails.jsx'
import RecordPayment from './screens/trainer/RecordPayment.jsx'

import SecretaryHome from './screens/secretary/SecretaryHome.jsx'
import BookForClient from './screens/secretary/BookForClient.jsx'

import Dashboard from './screens/manager/Dashboard.jsx'
import UnpaidSessions from './screens/manager/UnpaidSessions.jsx'
import UsersRoles from './screens/manager/UsersRoles.jsx'
import Packages from './screens/manager/Packages.jsx'
import Payments from './screens/manager/Payments.jsx'
import AllBookings from './screens/manager/AllBookings.jsx'

const HOME = {
  Client: <ClientHome />,
  Trainer: <TrainerHome />,
  Secretary: <SecretaryHome />,
  Manager: <Dashboard />,
}

// Opens the screen only for the given roles; otherwise goes to Home.
function Only({ roles, children }) {
  const { profile } = useAuth()
  return roles.includes(profile.role) ? children : <Navigate to="/home" replace />
}

export default function App() {
  const { session, profile, loading, signOut } = useAuth()
  const { t } = useLang()

  if (loading) return <div className="center-page"><Loading /></div>

  if (!session) {
    return (
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/login" element={<LogIn />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    )
  }

  if (!profile) {
    return (
      <div className="center-page">
        <p>{t('auth.noProfile')}</p>
        <button className="btn" onClick={signOut}>{t('settings.logout')}</button>
      </div>
    )
  }

  const C = ['Client']
  const T = ['Trainer']
  const CS = ['Client', 'Secretary']
  const M = ['Manager']

  return (
    <Routes>
      <Route path="/home" element={HOME[profile.role]} />
      <Route path="/settings" element={<Settings />} />
      <Route path="/notifications" element={<Only roles={['Client', 'Trainer']}><Notifications /></Only>} />

      {/* Booking flow: Client (FR-02) and Secretary (FR-12) */}
      <Route path="/book" element={<Only roles={CS}><ChooseTrainerDay /></Only>} />
      <Route path="/book/times" element={<Only roles={CS}><AvailableTimes /></Only>} />
      <Route path="/book/done/:id" element={<Only roles={CS}><BookingConfirmation /></Only>} />
      <Route path="/my-sessions" element={<Only roles={C}><MySessions /></Only>} />

      {/* Trainer */}
      <Route path="/my-times" element={<Only roles={T}><MyAvailableTimes /></Only>} />
      <Route path="/session/:id" element={<Only roles={T}><SessionDetails /></Only>} />
      <Route path="/session/:id/payment" element={<Only roles={T}><RecordPayment /></Only>} />

      {/* Secretary */}
      <Route path="/book-for-client" element={<Only roles={['Secretary']}><BookForClient /></Only>} />

      {/* Manager */}
      <Route path="/unpaid" element={<Only roles={M}><UnpaidSessions /></Only>} />
      <Route path="/users" element={<Only roles={M}><UsersRoles /></Only>} />
      <Route path="/packages" element={<Only roles={M}><Packages /></Only>} />
      <Route path="/payments" element={<Only roles={M}><Payments /></Only>} />
      <Route path="/bookings" element={<Only roles={M}><AllBookings /></Only>} />

      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  )
}
