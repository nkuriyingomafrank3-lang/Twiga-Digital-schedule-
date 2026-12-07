import { supabase } from '../supabase'
import { useI18n } from '../i18n'
import { useAuth } from '../auth'
import { fmtDateTime } from '../dates'
import { notifText } from '../components/notif'
import { Page, Spinner, Empty, useQuery, q, useToast } from '../components/ui'

export default function Notifications() {
  const { t } = useI18n()
  const { profile } = useAuth()
  const toast = useToast()
  const { data, loading, reload } = useQuery(() =>
    q(supabase.from('notifications').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(100)), [])

  const markOne = async (n) => {
    if (n.is_read) return
    await supabase.from('notifications').update({ is_read: true }).eq('id', n.id); reload()
  }
  const markAll = async () => {
    try { await q(supabase.from('notifications').update({ is_read: true }).eq('user_id', profile.id).eq('is_read', false)); reload() }
    catch (e) { toast.fail(e) }
  }
  return (
    <Page title={t('nav.notifications')} actions={<button className="btn" onClick={markAll}>{t('markAllRead')}</button>}>
      {loading && !data ? <Spinner /> : !data?.length ? <Empty>{t('noNotifs')}</Empty> : (
        <div className="list">
          {data.map((n) => (
            <button key={n.id} className={`item notif ${n.is_read ? '' : 'unread'}`} onClick={() => markOne(n)}>
              <span>{notifText(n, t)}</span><small className="muted">{fmtDateTime(n.created_at)}</small>
            </button>
          ))}
        </div>
      )}
    </Page>
  )
}
