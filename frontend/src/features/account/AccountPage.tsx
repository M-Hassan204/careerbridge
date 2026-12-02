import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { authApi } from '@/api/auth'
import type { ChangePasswordRequest, UpdateAccountRequest } from '@/api/contracts'
import { Button, ErrorState, Field, InlineError, Loading, Notice, PageTitle, TextInput } from '@/components/ui'
import { useAuth } from '@/features/auth/useAuth'

const accountKey = ['account-details'] as const

export function AccountPage() {
  const client = useQueryClient()
  const { refreshSession } = useAuth()
  const account = useQuery({ queryKey: accountKey, queryFn: authApi.account })
  const [profileMessage, setProfileMessage] = useState('')
  const [profileError, setProfileError] = useState<unknown>(null)
  const [profilePassword, setProfilePassword] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordError, setPasswordError] = useState<unknown>(null)

  const updateAccount = useMutation({
    mutationFn: (request: UpdateAccountRequest) => authApi.updateAccount(request),
    onSuccess: async (updated) => {
      setProfileError(null)
      setProfileMessage('تم تحديث بيانات الحساب.')
      setProfilePassword('')
      client.setQueryData(accountKey, updated)
      await refreshSession()
    },
    onError: (error) => { setProfileMessage(''); setProfileError(error) },
  })
  const changePassword = useMutation({
    mutationFn: (request: ChangePasswordRequest) => authApi.changePassword(request),
    onSuccess: () => {
      setPasswordError(null)
      setPasswordMessage('تم تغيير كلمة المرور.')
    },
    onError: (error) => { setPasswordMessage(''); setPasswordError(error) },
  })

  function saveAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileMessage('')
    setProfileError(null)
    const form = new FormData(event.currentTarget)
    updateAccount.mutate({
      firstName: String(form.get('firstName') ?? '').trim(),
      lastName: String(form.get('lastName') ?? '').trim(),
      phoneNumber: String(form.get('phoneNumber') ?? '').trim() || null,
      currentPassword: profilePassword,
    })
  }

  function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPasswordMessage('')
    setPasswordError(null)
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const newPassword = String(form.get('newPassword') ?? '')
    const confirmNewPassword = String(form.get('confirmNewPassword') ?? '')
    if (newPassword !== confirmNewPassword) {
      setPasswordError(new Error('كلمتا المرور الجديدتان غير متطابقتين.'))
      return
    }
    changePassword.mutate({ currentPassword: String(form.get('currentPassword') ?? ''), newPassword, confirmNewPassword }, { onSuccess: () => formElement.reset() })
  }

  if (account.isPending) return <main className="content-wrap"><Loading /></main>
  if (account.isError) return <main className="content-wrap"><ErrorState error={account.error} onRetry={() => void account.refetch()} /></main>

  return <main className="content-wrap">
    <PageTitle title="الملف الشخصي" description="حدّث بيانات حسابك وأمّن كلمة المرور." />
    <div className="account-settings-grid">
      <section className="form-section">
        <h2>بيانات الحساب</h2>
        <p>تأكيد كلمة المرور الحالية مطلوب عند تعديل الاسم أو رقم الهاتف.</p>
        {profileMessage && <Notice>{profileMessage}</Notice>}
        <form className="stack-form" onSubmit={saveAccount}>
          <Field label="البريد الإلكتروني" hint="البريد الإلكتروني للعرض فقط ولا يمكن تغييره من هذه الصفحة.">
            <TextInput type="email" value={account.data.email} readOnly dir="ltr" autoComplete="email" />
          </Field>
          <div className="two-col-form">
            <Field label="الاسم الأول"><TextInput name="firstName" defaultValue={account.data.firstName} required maxLength={80} autoComplete="given-name" /></Field>
            <Field label="اسم العائلة"><TextInput name="lastName" defaultValue={account.data.lastName} required maxLength={80} autoComplete="family-name" /></Field>
          </div>
          <Field label="رقم الهاتف" hint="اختياري، ويمكنك إضافته أو تعديله لاحقًا.">
            <TextInput type="tel" name="phoneNumber" defaultValue={account.data.phoneNumber ?? ''} dir="ltr" maxLength={32} autoComplete="tel" placeholder="+20 100 000 0000" />
          </Field>
          <Field label="كلمة المرور الحالية"><TextInput type="password" name="currentPassword" value={profilePassword} onChange={(event) => setProfilePassword(event.target.value)} required autoComplete="current-password" dir="ltr" /></Field>
          <InlineError error={profileError ?? updateAccount.error} />
          <Button busy={updateAccount.isPending}>حفظ بيانات الحساب</Button>
        </form>
      </section>

      <section className="form-section">
        <h2>تغيير كلمة المرور</h2>
        <p>استخدم كلمة مرور من 10 أحرف على الأقل، وبها حرف كبير وحرف صغير ورقم.</p>
        {passwordMessage && <Notice>{passwordMessage}</Notice>}
        <form className="stack-form" onSubmit={savePassword}>
          <Field label="كلمة المرور الحالية"><TextInput type="password" name="currentPassword" required autoComplete="current-password" dir="ltr" /></Field>
          <Field label="كلمة المرور الجديدة"><TextInput type="password" name="newPassword" required minLength={10} autoComplete="new-password" dir="ltr" /></Field>
          <Field label="تأكيد كلمة المرور الجديدة"><TextInput type="password" name="confirmNewPassword" required minLength={10} autoComplete="new-password" dir="ltr" /></Field>
          <InlineError error={passwordError ?? changePassword.error} />
          <Button busy={changePassword.isPending}>تغيير كلمة المرور</Button>
        </form>
      </section>
    </div>
  </main>
}
