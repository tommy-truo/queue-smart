import { useState } from 'react'
import QueueReminders from './QueueReminders.tsx'
import { NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.ts'
import type { Role } from '../types.ts'

type NavItem = { to: string; label: string }

const guestNav: NavItem[] = [
  { to: '/login', label: 'Log in' },
  { to: '/register', label: 'Register' },
]

const navByRole: Record<Role, NavItem[]> = {
  user: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/join', label: 'Join queue' },
    { to: '/status', label: 'Queue status' },
    { to: '/history', label: 'History' },
    { to: '/settings', label: 'Settings' },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard' },
    { to: '/admin/services', label: 'Services' },
    { to: '/admin/queue', label: 'Queues' },
    { to: '/admin/reports', label: 'Reports' },
    { to: '/admin/settings', label: 'Settings' },
  ],
  employee: [
    { to: '/employee', label: 'Queue' },
    { to: '/employee/settings', label: 'Settings' },
  ],
  
}

export default function Layout() {
  const { role, user, logout } = useAuth()
  const navigate = useNavigate()

  
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
    setLogoutError('')
    try { await logout(); navigate('/login') }
    catch (error) { setLogoutError(error instanceof Error ? error.message : 'Could not log out.') }
    finally { setLoggingOut(false) }
  }

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header className="app-header">
        <strong>QueueSmart</strong>
        <nav aria-label="Primary">
          {(role ? navByRole[role] : guestNav).map((item) => (
            <NavLink key={item.to} to={item.to} end>
              {item.label}
            </NavLink>
          ))}
        </nav>
        {user ? (
          <div className="app-header__account">
            <span className="app-header__user" title={`${user.email} (${user.role})`}>
              {user.fullName}
            </span>
            <button type="button" disabled={loggingOut} onClick={() => void handleLogout()}>
              Log out
            </button>
          </div>
        ) : null}
      </header>
      <main id="main-content" tabIndex={-1}>
        {logoutError && <p role="alert">{logoutError}</p>}
        {role === 'user' ? <QueueReminders /> : null}
        <Outlet />
      </main>
    </>
  )
}

