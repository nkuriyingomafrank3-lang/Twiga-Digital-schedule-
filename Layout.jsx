import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'
import { supabase } from '../supabase'

export const Logo = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" rx="14" fill="#facc15" /><path d="M16 20h32v8H36v20h-8V28H16z" fill="#1e3a8a" />
  </svg>
)

export function LangSwitch({ compact }) {
  const { lang, setLang } = useI18n()
  const { profile } = useAuth()
  const pick = async (l) => {
    setLang(l)
    if (profile) await supabase.from('profiles').update({ language: l }).eq('id', profile.id)
  }
  return (
    <div className={`lang ${compact ? 'compact' : ''}`} role="group" aria-label="Language">
      <button className={lang === 'en' ? 'on' : ''} onClick={() => pick('en')}>EN</button>
      <button className={lang === 'rw' ? 'on' : ''} onClick={() => pick('rw')}>RW</button>
    </div>
  )
}

export default function Layout({ admin }) {
  const { profile, signOut } = useAuth()
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const loc = useLocation()
  const base = admin ? '/admin' : ''
  const items = admin
    ? [['', 'nav.dashboard'], ['/students', 'nav.students'], ['/availability', 'nav.availability'], ['/bookings', 'nav.bookings'],
       ['/calendar', 'nav.calendar'], ['/attendance', 'nav.attendanceAdmin'], ['/warnings', 'nav.warningsAdmin'],
       ['/reports', 'nav.reports'], ['/settings', 'nav.settings'], ['/notifications', 'nav.notifications'], ['/profile', 'nav.profile']]
    : [['', 'nav.dashboard'], ['/book', 'nav.book'], ['/schedule', 'nav.schedule'], ['/attendance', 'nav.attendance'],
       ['/warnings', 'nav.warnings'], ['/notifications', 'nav.notifications'], ['/profile', 'nav.profile']]

  useEffect(() => { setOpen(false) }, [loc.pathname])
  useEffect(() => {
    let live = true
    const load = async () => {
      const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('is_read', false)
      if (live) setUnread(count || 0)
    }
    load(); const id = setInterval(load, 30000)
    return () => { live = false; clearInterval(id) }
  }, [loc.pathname])

  return (
    <div className="shell">
      <aside className={`side ${open ? 'open' : ''}`}>
        <div className="brand"><Logo /><div><b>TWIGA</b><span>SMART SCHEDULE</span></div></div>
        <nav>
          {items.map(([p, k]) => (
            <NavLink key={k} to={base + p || '/'} end={p === ''} className={({ isActive }) => (isActive ? 'on' : '')}>
              {t(k)}{k === 'nav.notifications' && unread > 0 && <i className="dot">{unread}</i>}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <LangSwitch />
          <div className="who">{profile.full_name || profile.email}</div>
          <button className="btn ghost sm light" onClick={signOut}>{t('nav.logout')}</button>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="top">
          <button className="btn ghost" onClick={() => setOpen(true)} aria-label={t('nav.menu')}>☰</button>
          <div className="top-title"><b>TWIGA SMART SCHEDULE</b></div>
          <NavLink to={`${base}/notifications`} className="bell" aria-label={t('nav.notifications')}>🔔{unread > 0 && <i className="dot">{unread}</i>}</NavLink>
          <LangSwitch compact />
        </header>
        <main><Outlet /></main>
      </div>
    </div>
  )
}
