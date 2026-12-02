import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.jsx'
import { LanguageProvider } from './lib/i18n.jsx'
import { AuthProvider } from './lib/auth.jsx'
import { isConfigured } from './lib/supabase.js'
import './styles.css'

// Shown when the two Supabase values are missing (see README, step 3).
function NotConfigured() {
  return (
    <div className="center-page">
      <h1>FitPro Booking System</h1>
      <p>
        The app is not connected to the database yet. Add <code>VITE_SUPABASE_URL</code> and{' '}
        <code>VITE_SUPABASE_ANON_KEY</code> (see README).
      </p>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isConfigured ? (
      <LanguageProvider>
        <HashRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </HashRouter>
      </LanguageProvider>
    ) : (
      <NotConfigured />
    )}
  </React.StrictMode>,
)
