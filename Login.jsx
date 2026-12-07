import { useState } from 'react'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'
import { LangSwitch, Logo } from '../components/Layout'

export default function Login() {
  const { signIn, authError, setAuthError } = useAuth()
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(''); setAuthError('')
    try { await signIn(email, password) } catch (er) { setError(er.message) } finally { setBusy(false) }
  }
  const msg = error || authError
  return (
    <div className="login">
      <div className="login-card">
        <div className="login-top"><LangSwitch compact /></div>
        <Logo size={56} />
        <h1>TWIGA SMART SCHEDULE</h1>
        <p className="muted">{t('subtitle')}</p>
        <form onSubmit={submit}>
          <label className="field"><span>{t('email')}</span>
            <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="field"><span>{t('password')}</span>
            <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          {msg && <div className="alert bad" role="alert">{t(msg)}</div>}
          <button className="btn primary block" disabled={busy}>{busy ? t('loading') : t('signIn')}</button>
        </form>
        <small className="muted">{t('signInHelp')}</small>
        <small className="muted foot">{t('studioName')}</small>
      </div>
    </div>
  )
}
