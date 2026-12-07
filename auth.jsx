import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from './supabase'
import { setTz } from './dates'
import { useI18n } from './i18n'

const Ctx = createContext(null)

export function AuthProvider({ children }) {
  const { setLang } = useI18n()
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [settings, setSettings] = useState({ timezone: 'Africa/Kigali', booking_min_hours: 24, reschedule_min_hours: 12 })
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState('')

  const loadProfile = useCallback(async (sess) => {
    if (!sess) { setProfile(null); setLoading(false); return }
    const [{ data: p }, { data: s }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', sess.user.id).single(),
      supabase.from('settings').select('*').eq('id', 1).single(),
    ])
    if (s) { setSettings(s); setTz(s.timezone) }
    if (!p || !p.is_active) {
      setAuthError('inactiveAccount'); await supabase.auth.signOut(); setProfile(null)
    } else { setProfile(p); if (p.language) setLang(p.language) }
    setLoading(false)
  }, [setLang])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); loadProfile(data.session) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, sess) => {
      setSession(sess)
      // defer to avoid calling supabase inside the auth callback
      setTimeout(() => loadProfile(sess), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  const signIn = async (email, password) => {
    setAuthError('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw new Error('invalidLogin')
  }
  const signOut = () => supabase.auth.signOut()
  const refreshProfile = () => loadProfile(session)

  return (
    <Ctx.Provider value={{ session, profile, settings, loading, authError, setAuthError, signIn, signOut, refreshProfile, setSettings }}>
      {children}
    </Ctx.Provider>
  )
}
export const useAuth = () => useContext(Ctx)
