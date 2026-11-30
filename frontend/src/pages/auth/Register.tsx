import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { homePath, useAuth } from '../../auth/AuthContext.ts'
import { LIMITS, validateRegister } from '../../auth/validateAuth.ts'
import './auth.css'

type RegisterField = 'fullName' | 'email' | 'password' | 'confirmPassword' | 'phone'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RegisterField, string>>>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError('')

    const input = {
      fullName,
      email,
      password,
      confirmPassword,
      phone
    }

    const errors = validateRegister(input)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    const result = await register(input)
    setSubmitting(false)
    if (!result.ok) {
      if (result.reason === 'email-taken') {
        setFieldErrors({ email: 'An account with this email already exists.' })
      } else if (result.reason === 'validation') {
        setFieldErrors(result.errors as Partial<Record<RegisterField, string>>)
      } else {
        setFormError(result.message)
      }
      return
    }

    navigate(homePath[result.role])
  }

  return (
    <section className="auth">
      <h1>Register</h1>
      <p className="auth-legend">
        <span className="auth-required" aria-hidden="true">
          *
        </span>{' '}
        Required field
      </p>
      <form noValidate onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="register-full-name">
            Full name{' '}
            <span className="auth-required" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="register-full-name"
            aria-invalid={Boolean(fieldErrors.fullName)}
            aria-describedby={fieldErrors.fullName ? 'register-full-name-error' : undefined}
            name="fullName"
            type="text"
            autoComplete="name"
            required
            maxLength={LIMITS.name.max}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          {fieldErrors.fullName ? <div id="register-full-name-error" role="alert">{fieldErrors.fullName}</div> : null}
        </div>
        <div className="auth-field">
          <label htmlFor="register-email">
            Email{' '}
            <span className="auth-required" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="register-email"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={LIMITS.email.max}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {fieldErrors.email ? <div id="register-email-error" role="alert">{fieldErrors.email}</div> : null}
        </div>
        <div className="auth-field">
          <label htmlFor="register-password">
            Password{' '}
            <span className="auth-required" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="register-password"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'register-password-error' : undefined}
            name="password"
            type="password"
            autoComplete="new-password"
            required
            maxLength={LIMITS.password.max}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {fieldErrors.password ? <div id="register-password-error" role="alert">{fieldErrors.password}</div> : null}
        </div>
        <div className="auth-field">
          <label htmlFor="register-confirm-password">
            Confirm password{' '}
            <span className="auth-required" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="register-confirm-password"
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            aria-describedby={fieldErrors.confirmPassword ? 'register-confirm-password-error' : undefined}
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            maxLength={LIMITS.password.max}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          {fieldErrors.confirmPassword ? (
            <div id="register-confirm-password-error" role="alert">{fieldErrors.confirmPassword}</div>
          ) : null}
        </div>
        <div className="auth-field">
          <label htmlFor="register-phone">
            Phone number (optional)
          </label>
          <input
            id="register-phone"
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={fieldErrors.phone ? 'register-phone-error' : undefined}
            name="phone"
            type="tel"
            autoComplete="tel-national"
            maxLength={LIMITS.phone.max}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          {fieldErrors.phone ? (<div id="register-phone-error" role="alert">{fieldErrors.phone}</div>) : null}
        </div>
        {formError ? <div role="alert">{formError}</div> : null}
        <button type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </section>
  )
}
