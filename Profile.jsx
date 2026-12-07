import { useState } from 'react'
import { supabase } from '../supabase'
import { useI18n } from '../i18n'
import { useAuth } from '../auth'
import { Page, Field, Busy, useToast, q } from '../components/ui'

export default function Profile() {
  const { t } = useI18n()
  const { profile, refreshProfile } = useAuth()
  const toast = useToast()
  const [name, setName] = useState(profile.full_name)
  const [phone, setPhone] = useState(profile.phone || '')
  const [pw, setPw] = useState('')

  const save = async () => {
    try {
      await q(supabase.from('profiles').update({ full_name: name.trim(), phone: phone.trim() || null }).eq('id', profile.id))
      await refreshProfile(); toast.ok(t('saved'))
    } catch (e) { toast.fail(e) }
  }
  const changePw = async () => {
    if (pw.length < 8) return toast.fail(new Error('weak_password'))
    const { error } = await supabase.auth.updateUser({ password: pw })
    if (error) return toast.fail(error)
    setPw(''); toast.ok(t('passwordChanged'))
  }
  return (
    <Page title={t('profileTitle')}>
      <div className="card narrow">
        <Field label={t('email')}><input value={profile.email || ''} disabled /></Field>
        <Field label={t('fullName')}><input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={t('phone')}><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        <Busy className="btn primary" onClick={save}>{t('save')}</Busy>
      </div>
      <div className="card narrow">
        <h3>{t('changePassword')}</h3>
        <Field label={t('newPassword')} hint={t('pwHint')}>
          <input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Busy className="btn primary" onClick={changePw}>{t('changePassword')}</Busy>
      </div>
    </Page>
  )
}
