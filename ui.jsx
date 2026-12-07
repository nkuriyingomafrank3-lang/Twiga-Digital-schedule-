import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { useI18n } from '../i18n'
import { supabase } from '../supabase'
import { fmtRange } from '../dates'

// ---------- data loading ----------
export function useQuery(fn, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const seq = useRef(0)
  const reload = useCallback(async () => {
    const id = ++seq.current
    setLoading(true)
    try { const d = await fn(); if (id === seq.current) { setData(d); setError(null) } }
    catch (e) { if (id === seq.current) setError(e) }
    finally { if (id === seq.current) setLoading(false) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => { reload() }, [reload])
  return { data, loading, error, reload }
}
// Throws on Supabase errors so useQuery/try-catch can handle them uniformly.
export const q = async (promise) => { const { data, error } = await promise; if (error) throw error; return data }

// ---------- toasts ----------
const ToastCtx = createContext(null)
export function ToastProvider({ children }) {
  const { err } = useI18n()
  const [items, setItems] = useState([])
  const push = useCallback((msg, kind) => {
    const id = Math.random()
    setItems((i) => [...i, { id, msg, kind }])
    setTimeout(() => setItems((i) => i.filter((x) => x.id !== id)), 4500)
  }, [])
  const api = { ok: (m) => push(m, 'ok'), fail: (e) => push(err(e), 'bad') }
  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((i) => <div key={i.id} className={`toast ${i.kind}`}>{i.msg}</div>)}
      </div>
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

// ---------- small components ----------
export function Modal({ title, onClose, children }) {
  const { t } = useI18n()
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><h3>{title}</h3><button className="btn ghost sm" onClick={onClose} aria-label={t('close')}>✕</button></div>
        {children}
      </div>
    </div>
  )
}
export const Badge = ({ kind, children }) => <span className={`badge ${kind || ''}`}>{children}</span>
export const Spinner = () => { const { t } = useI18n(); return <div className="muted pad">{t('loading')}</div> }
export const Empty = ({ children }) => { const { t } = useI18n(); return <div className="empty">{children || t('none')}</div> }
export const Page = ({ title, actions, children }) => (
  <div className="page"><div className="page-head"><h2>{title}</h2><div className="row">{actions}</div></div>{children}</div>
)
export const Field = ({ label, hint, children }) => (
  <label className="field"><span>{label}</span>{children}{hint && <small className="muted">{hint}</small>}</label>
)
export function Busy({ onClick, children, className = 'btn', disabled }) {
  const [busy, setBusy] = useState(false)
  return (
    <button className={className} disabled={busy || disabled}
      onClick={async (e) => { setBusy(true); try { await onClick(e) } finally { setBusy(false) } }}>{children}</button>
  )
}
export const statusKind = { booked: 'blue', completed: 'gray', cancelled: 'red', attended: 'green', late: 'yellow', no_show: 'red', excused: 'gray', active: 'red' }

// ---------- slot picker (used by students and admin) ----------
export function SlotPicker({ date, admin = false, selected, onPick, refreshKey = 0 }) {
  const { t } = useI18n()
  const { data, loading, error } = useQuery(
    () => q(supabase.rpc('get_slots', { p_date: date, p_ignore_notice: admin })), [date, admin, refreshKey])
  if (!date) return null
  if (loading && !data) return <Spinner />
  if (error) return <div className="empty">{t('err.generic')}</div>
  if (!data?.length) return <Empty>{t('noSlots')}</Empty>
  return (
    <div className="slots">
      {data.map((s) => {
        const kind = s.is_mine ? 'mine' : s.status
        const sel = selected === s.slot_start
        return (
          <button key={s.slot_start} disabled={s.status !== 'available'} onClick={() => onPick(s)}
            className={`slot ${kind} ${sel ? 'sel' : ''}`} aria-pressed={sel}>
            <b>{fmtRange(s.slot_start, s.slot_end)}</b>
            <small>{t(`st.${kind}`)}</small>
          </button>
        )
      })}
    </div>
  )
}
