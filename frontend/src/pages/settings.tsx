import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/AuthContext.ts'
import { LIMITS, validateSettingsGeneral, validateSettingsSecurity } from '../auth/validateAuth.ts'
import { capitalize } from '../format.ts'
import type {Role} from '../types.ts'

export type Tab = 'general' | 'security'

type SettingField = {
  fullName: string
  email: string
  phone?: string
  role: Role;
  // Optional password fields included when "Update Password" is toggled
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}

type FormErrors = Partial<Record<keyof SettingField, string>>

export default function UserSettings() {
  const [activeTab, setActiveTab] = useState<Tab>('general')
  const [errors, setErrors] = useState<FormErrors>({})
  const [formError, setFormError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [showPasswordFields, setShowPasswordFields] = useState(false)

  const { user, updateUser } = useAuth()
  
  const [values, setValues] = useState<SettingField>({ 
    fullName: user?.fullName || '', 
    email: user?.email || '', 
    phone: user?.phone,
    role: user?.role || 'user',
  })

  useEffect(() => {
    if (!user) return
    setValues((prev) => ({
      ...prev,
      fullName: user.fullName || '',
      email: user.email || '',
      phone: user.phone,
      role: user.role || 'user',
    }))
  }, [user])

  function clearFeedback() {
    setMessage('')
    setFormError('')
    setErrors({})
  }

  function clearPasswords() {
    setValues((prev) => ({
      ...prev,
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    }))
  }

  function handleTabChange(tab: Tab) {
    setActiveTab(tab)
    setShowPasswordFields(false)
    clearPasswords()
    clearFeedback()
  }

   function handleTogglePasswordFields() {
    setShowPasswordFields((prev) => {
      if (prev) clearPasswords()
      return !prev
    })
    clearFeedback()
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    clearFeedback()

    const validationErrors = (
      activeTab === 'general' 
        ? validateSettingsGeneral(values) 
        : validateSettingsSecurity(values, showPasswordFields)
    )

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }
    
    const fields = {
      id: user?.id,
      fullName: values.fullName,
      phone: values.phone,
      role: values.role,
      email: values.email,
      ...(activeTab === 'security' &&
        showPasswordFields && {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword
      }),
      activeTab: activeTab,
      showPasswordFields: showPasswordFields
    }
    

    setSaving(true)
    try {
      const result = await updateUser(fields)
      if (!result.ok) {
        if (result.reason === 'email-taken') {
          setErrors({ email: 'An account with this email already exists.' })
        } else if (result.reason === 'validation') {
          setErrors(result.errors as Partial<SettingField>)
        } else {
          setFormError(result.message)
        }
        return
      }
      
      setShowPasswordFields(false)
      clearPasswords()
      setMessage('Settings saved successfully.')
    } catch (err) {
      console.error('updateUser failed:', err)
      setFormError('Something went wrong while saving. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  function update<K extends keyof SettingField>(key: K, value: SettingField[K]) {
    setValues({ ...values, [key]: value })
  }

  return (
    <div className="page" style={{ display: 'flex', margin: '0 auto', gap: '2rem', padding: '2rem' }}>
      <aside style={{ width: '220px', borderRight: '5px solid #2c5282', paddingRight: '1rem' }}>
        <h1>Settings</h1>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() => handleTabChange('general')}
            style={{
              textAlign: 'left',
              padding: '0.6rem 0.75rem',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: activeTab === 'general' ? 600 : 400,
              backgroundColor: activeTab === 'general' ? '#93bef2' : 'transparent',
            }}
          >
            General
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('security')}
            style={{
              textAlign: 'left',
              padding: '0.6rem 0.75rem',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: activeTab === 'security' ? 600 : 400,
              backgroundColor: activeTab === 'security' ? '#93bef2' : 'transparent',
            }}
          >
            Security
          </button>
        </nav>
      </aside>

      <main style={{ flex: 1, maxWidth: '480px' }}>
        <form onSubmit={handleSubmit} noValidate className="page-form">
          {activeTab === 'general' && (
            <section>
              <h2>General Settings</h2>
              
              <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="fullName" style={{ display: 'block', marginBottom: '0.25rem' }}>
                  Full Name
                </label>
                <input
                  id="settings-full-name"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  maxLength={LIMITS.name.max}
                  value={values.fullName}
                  onChange={(e) => update('fullName', e.target.value)}
                />
                {errors.fullName ? <div role="alert">{errors.fullName}</div> : null}
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="phone" style={{ display: 'block', marginBottom: '0.25rem' }}>
                  Phone Number (optional)
                </label>
                <input
                  id="settings-phone"
                  name="phone"
                  type="tel"
                  value={values.phone}
                  autoComplete="tel-national"
                  maxLength={LIMITS.phone.max}
                  onChange={(e) => update('phone', e.target.value)}
                />
                {errors.phone ? <div role="alert">{errors.phone}</div> : null}
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label htmlFor="role" style={{ display: 'block', marginBottom: '0.25rem' }}>
                  Role
                </label>
                <input
                  id="settings-role"
                  name="role"
                  type="text"
                  value={capitalize(values.role)}
                  readOnly
                  style={{ backgroundColor: '#f9fafb', color: '#6b7280', cursor: 'not-allowed' }}
                />
                <small style={{ display: 'block', color: '#6b7280' }}>
                  Your account role cannot be changed.
                </small>
              </div>
            </section>
          )}

          {activeTab === 'security' && (
            <section>
              <h2>Security Settings</h2>
              
              <div style={{ marginBottom: '1.5rem' }}>
                <label htmlFor="email" style={{ display: 'block', marginBottom: '0.25rem' }}>
                  Email Address
                </label>
                <input
                  id="settings-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={values.email}
                  maxLength={LIMITS.email.max}
                  onChange={(e) => update('email', e.target.value)}
                />
                {errors.email ? <div role="alert">{errors.email}</div> : null}
              </div>

              <div style={{ marginBottom: '1.2rem' }}>
                <label htmlFor="password" style={{ display: 'block', marginBottom: '0.25rem', fontSize: '1.1rem' }}>
                  Password
                </label>
                <button
                  type="button"
                  onClick= {() => handleTogglePasswordFields()}
                >
                  {showPasswordFields ? 'Cancel Password Change' : 'Update Password'}
                </button>
              </div>

              {showPasswordFields && (
                <section>
                  <div style={{ marginBottom: '1rem' }}>
                    <label htmlFor="currentPassword" style={{ display: 'block', marginBottom: '0.25rem', fontSize: '.9rem' }}>
                      Current Password
                    </label>
                    <input
                      id="settings-current-password"
                      name="currentPassword"
                      type="password"
                      autoComplete="current-password"
                      value={values.currentPassword}
                      maxLength={LIMITS.password.max}
                      onChange={(e) => update('currentPassword', e.target.value)}
                    />
                    {errors.currentPassword ? <div role="alert">{errors.currentPassword}</div> : null}
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label htmlFor="newPassword" style={{ display: 'block', marginBottom: '0.25rem', fontSize: '.9rem' }}>
                      New Password
                    </label>
                    <input
                      id="settings-new-password"
                      name="newPassword"
                      type="password"
                      autoComplete="new-password"
                      value={values.newPassword}
                      maxLength={LIMITS.password.max}
                      onChange={(e) => update('newPassword', e.target.value)}
                    />
                    {errors.newPassword ? <div role="alert">{errors.newPassword}</div> : null}
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label htmlFor="confirmPassword" style={{ display: 'block', marginBottom: '0.25rem', fontSize: '.9rem' }}>
                      Confirm Password
                    </label>
                    <input
                      id="settings-confirm-password"
                      name="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      value={values.confirmPassword}
                      maxLength={LIMITS.password.max}
                      onChange={(e) => update('confirmPassword', e.target.value)}
                    />
                    {errors.confirmPassword ? <div role="alert">{errors.confirmPassword}</div> : null}
                  </div>
                </section>
              )}
            </section>
          )}
          
          {formError ? <div role="alert">{formError}</div> : null}
          {message ? <div role="alert">{message}</div> : null}

          <div>
            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </main>
    </div>
  )
}

