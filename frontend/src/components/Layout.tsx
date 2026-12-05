import { NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth, type Role } from '../auth/AuthContext.ts'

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
  ],
  admin: [
    { to: '/admin', label: 'Dashboard' },
    { to: '/admin/services', label: 'Services' },
    { to: '/admin/queue', label: 'Queues' },
    { to: '/admin/reports', label: 'Reports' },
  ],
  employee: [{ to: '/employee', label: 'Queue' }],
}

export default function Layout() {
  const { role, user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <>
      <header className="app-header">
        <strong>QueueSmart</strong>
        <nav>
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
            <button type="button" onClick={handleLogout}>
              Log out
            </button>
          </div>
        ) : null}
      </header>
      <main>
        <Outlet />
      </main>
    </>
  )
}
