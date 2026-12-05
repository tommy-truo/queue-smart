import { Link, Navigate, Route, Routes } from 'react-router'
import { homePath, useAuth } from './auth/AuthContext.ts'
import RequireGuest from './auth/RequireGuest.tsx'
import RequireRole from './auth/RequireRole.tsx'
import ErrorBoundary from './components/ErrorBoundary.tsx'
import Layout from './components/Layout.tsx'
import Login from './pages/auth/Login.tsx'
import Register from './pages/auth/Register.tsx'
import UserDashboard from './pages/user/UserDashboard.tsx'
import JoinQueue from './pages/user/JoinQueue.tsx'
import QueueStatus from './pages/user/QueueStatus.tsx'
import History from './pages/user/History.tsx'
import UserSettings from './pages/user/UserSettings.tsx'
import AdminDashboard from './pages/admin/AdminDashboard.tsx'
import ServiceManagement from './pages/admin/ServiceManagement.tsx'
import QueueManagement from './pages/admin/QueueManagement.tsx'
import Reports from './pages/admin/Reports.tsx'
import AdminSettings from './pages/admin/AdminSettings.tsx'
import EmployeeQueue from './pages/employee/EmployeeQueue.tsx'
import EmployeeSettings from './pages/employee/EmployeeSettings.tsx'

function Home() {
  const { role } = useAuth()
  return <Navigate to={role ? homePath[role] : '/login'} replace />
}

export default function App() {
  return (
    <ErrorBoundary>
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route element={<RequireGuest />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route element={<RequireRole role="user" />}>
          <Route path="/dashboard" element={<UserDashboard />} />
          <Route path="/join" element={<JoinQueue />} />
          <Route path="/status" element={<QueueStatus />} />
          <Route path="/history" element={<History />} />
          <Route path="/settings" element={<UserSettings />} />
        </Route>

        <Route element={<RequireRole role="admin" />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/services" element={<ServiceManagement />} />
          <Route path="/admin/queue" element={<QueueManagement />} />
          <Route path="/admin/reports" element={<Reports />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
        </Route>

        <Route element={<RequireRole role="employee" />}>
          <Route path="/employee" element={<EmployeeQueue />} />
          <Route path="/employee/settings" element={<EmployeeSettings />} />
        </Route>
        <Route path="*" element={<div className="page"><h1>Page not found</h1><p>This address does not exist. <Link to="/">Return to your dashboard</Link>.</p></div>} />
      </Route>
    </Routes>
    </ErrorBoundary>
  )
}
