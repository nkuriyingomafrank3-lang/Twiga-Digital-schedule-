// Privileged student-account operations. The service role key lives only here (server-side).
// Every call verifies that the caller is an active Admin before doing anything.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    })
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    const { data: u } = await caller.auth.getUser()
    if (!u?.user) return json({ error: 'not_authenticated' }, 401)
    const { data: me } = await admin.from('profiles').select('role,is_active').eq('id', u.user.id).single()
    if (!me || me.role !== 'admin' || !me.is_active) return json({ error: 'forbidden' }, 403)

    const b = await req.json()
    const audit = (action: string, id: string | null, details: unknown = {}) =>
      admin.from('audit_logs').insert({ actor_id: u.user.id, action, entity: 'student', entity_id: id, details })

    // Targets must be students (an admin can't be edited/deactivated through here).
    const assertStudent = async (id: string) => {
      const { data } = await admin.from('profiles').select('role').eq('id', id).single()
      if (!data || data.role !== 'student') throw new Error('student_not_found')
    }

    switch (b.action) {
      case 'create': {
        if (!b.email || !b.full_name) throw new Error('missing_fields')
        if (!b.password || b.password.length < 8) throw new Error('weak_password')
        const { data, error } = await admin.auth.admin.createUser({
          email: b.email.trim().toLowerCase(), password: b.password, email_confirm: true,
          user_metadata: { full_name: b.full_name },
        })
        if (error) throw new Error(error.message.includes('already') ? 'email_exists' : error.message)
        const id = data.user.id
        await admin.from('profiles').update({ full_name: b.full_name, phone: b.phone ?? null }).eq('id', id)
        const { error: e2 } = await admin.from('students').insert({
          id, course_id: b.course_id || null,
          total_sessions: b.total_sessions === '' || b.total_sessions == null ? null : Number(b.total_sessions),
        })
        if (e2) { await admin.auth.admin.deleteUser(id); throw new Error(e2.message) }
        await audit('student.create', id, { email: b.email })
        return json({ id })
      }
      case 'update': {
        await assertStudent(b.id)
        if (b.email) {
          const { error } = await admin.auth.admin.updateUserById(b.id, { email: b.email.trim().toLowerCase(), email_confirm: true })
          if (error) throw new Error(error.message.includes('already') ? 'email_exists' : error.message)
        }
        await admin.from('profiles').update({
          full_name: b.full_name, phone: b.phone ?? null, ...(b.email ? { email: b.email.trim().toLowerCase() } : {}),
        }).eq('id', b.id)
        await admin.from('students').update({
          course_id: b.course_id || null,
          total_sessions: b.total_sessions === '' || b.total_sessions == null ? null : Number(b.total_sessions),
          notes: b.notes ?? null,
        }).eq('id', b.id)
        await audit('student.update', b.id)
        return json({ ok: true })
      }
      case 'set_active': {
        await assertStudent(b.id)
        const active = !!b.active
        const { error } = await admin.auth.admin.updateUserById(b.id, { ban_duration: active ? 'none' : '876000h' })
        if (error) throw new Error(error.message)
        await admin.from('profiles').update({ is_active: active }).eq('id', b.id)
        await audit(active ? 'student.activate' : 'student.deactivate', b.id)
        return json({ ok: true })
      }
      case 'reset_password': {
        await assertStudent(b.id)
        if (!b.password || b.password.length < 8) throw new Error('weak_password')
        const { error } = await admin.auth.admin.updateUserById(b.id, { password: b.password })
        if (error) throw new Error(error.message)
        await audit('student.reset_password', b.id)
        return json({ ok: true })
      }
      default:
        return json({ error: 'unknown_action' }, 400)
    }
  } catch (e) {
    return json({ error: (e as Error).message }, 400)
  }
})
