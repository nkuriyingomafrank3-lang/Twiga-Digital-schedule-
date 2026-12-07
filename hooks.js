import { supabase } from '../supabase'
import { useQuery, q } from './ui'

export function useStudents() {
  const r = useQuery(() => q(supabase.from('students')
    .select('*, profiles(full_name,email,phone,is_active), courses(name)').order('created_at', { ascending: false })), [])
  const list = (r.data || []).map((s) => ({ ...s, name: s.profiles?.full_name || s.profiles?.email || '—' }))
  const nameOf = (id) => list.find((s) => s.id === id)?.name || '—'
  return { ...r, list, nameOf }
}
export const useCourses = () => useQuery(() => q(supabase.from('courses').select('*').order('name')), [])

export function randomPassword(n = 10) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  const a = new Uint32Array(n); crypto.getRandomValues(a)
  return Array.from(a, (x) => chars[x % chars.length]).join('')
}
export function downloadCsv(name, rows) {
  const esc = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`
  const blob = new Blob(['\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
