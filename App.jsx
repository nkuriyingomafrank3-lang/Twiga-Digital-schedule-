import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuth } from './auth'
import { useI18n } from './i18n'
import { setLocale } from './dates'
import { configured } from './supabase'
import Layout from './components/Layout'
import Login from './pages/Login'
import Notifications from './pages/Notifications'
import Profile from './pages/Profile'
import SDashboard from './pages/student/Dashboard'
import SBook from './pages/student/Book'
import SSchedule from './pages/student/Schedule'
import SAttendance from './pages/student/Attendance'
import SWarnings from './pages/student/Warnings'
import ADashboard from './pages/admin/Dashboard'
import AStudents from './pages/admin/Students'
import AAvailability from './pages/admin/Availability'
import ABookings from './pages/admin/Bookings'
import ACalendar from './pages/admin/Calendar'
import AAttendance from './pages/admin/Attendance'
import AWarnings from './pages/admin/Warnings'
import AReports from './pages/admin/Reports'
import ASettings from './pages/admin/Settings'

export default function App() {
  const { session, profile, loading } = useAuth()
  const { lang } = useI18n()
  useEffect(() => { setLocale(lang) }, [lang])

  if (!configured) return (
    <div className="login"><div className="login-card"><h1>Setup needed</h1>
      <p>Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (see README), then rebuild.</p></div></div>
  )
  if (loading) return <div className="login"><div className="muted">…</div></div>
  if (!session || !profile) return <Login />

  const admin = profile.role === 'admin'
  return (
    <BrowserRouter key={lang /* re-render translated, date-formatted views */}>
      <Routes>
        {admin ? (
          <Route path="/admin" element={<Layout admin />}>
            <Route index element={<ADashboard />} />
            <Route path="students" element={<AStudents />} />
            <Route path="availability" element={<AAvailability />} />
            <Route path="bookings" element={<ABookings />} />
            <Route path="calendar" element={<ACalendar />} />
            <Route path="attendance" element={<AAttendance />} />
            <Route path="warnings" element={<AWarnings />} />
            <Route path="reports" element={<AReports />} />
            <Route path="settings" element={<ASettings />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="profile" element={<Profile />} />
          </Route>
        ) : (
          <Route path="/" element={<Layout />}>
            <Route index element={<SDashboard />} />
            <Route path="book" element={<SBook />} />
            <Route path="schedule" element={<SSchedule />} />
            <Route path="attendance" element={<SAttendance />} />
            <Route path="warnings" element={<SWarnings />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="profile" element={<Profile />} />
          </Route>
        )}
        <Route path="*" element={<Navigate to={admin ? '/admin' : '/'} replace />} />
      </Routes>
    </BrowserRouter>
  )
}
