import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const configured = Boolean(url && key)
// Only the public anon key is used here. Privileged work happens in the admin-users Edge Function.
export const supabase = createClient(url || 'http://localhost', key || 'missing', {
  auth: { persistSession: true, autoRefreshToken: true },
})

// Calls the admin-users Edge Function; surfaces its error code (e.g. "email_exists") as an Error.
export async function adminUsers(body) {
  const { data, error } = await supabase.functions.invoke('admin-users', { body })
  if (error) {
    let code = error.message
    try { const j = await error.context.json(); if (j?.error) code = j.error } catch { /* keep message */ }
    throw new Error(code)
  }
  if (data?.error) throw new Error(data.error)
  return data
}
