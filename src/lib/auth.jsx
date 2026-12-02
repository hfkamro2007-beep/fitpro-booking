// Who is logged in, and his row from the "users" table (name, role).
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from './supabase.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = still loading
  const [profile, setProfile] = useState(null)
  const [profileFor, setProfileFor] = useState(null) // which user the profile was loaded for

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id
  const loadProfile = useCallback(async () => {
    if (!userId) {
      setProfile(null)
      setProfileFor(null)
      return
    }
    const { data } = await supabase.from('users').select('*').eq('id', userId).maybeSingle()
    setProfile(data)
    setProfileFor(userId)
  }, [userId])

  useEffect(() => {
    loadProfile()
  }, [loadProfile])

  const loading = session === undefined || Boolean(session && profileFor !== userId)

  const value = {
    session,
    profile,
    loading,
    signOut: () => supabase.auth.signOut(),
    reloadProfile: loadProfile,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
