import { createContext, useContext } from 'react'
import type { FieldErrors } from './validateAuth.ts'
import type { Role, User } from '../types.ts'
import type { Tab } from '../pages/settings.tsx'

export type SessionUser = {
  id: string
  email: string
  fullName: string
  role: Role
  phone?: string
}

export type RegisterInput = {
  fullName: string
  email: string
  password: string
  confirmPassword: string
  phone: string
}

export type UpdateUserInput = {
  id: string | undefined
  fullName: string
  email: string
  phone?: string
  role: Role;
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
  activeTab: Tab;
  showPasswordFields: boolean;
}

export const homePath: Record<Role, string> = {
  user: '/dashboard',
  admin: '/admin',
  employee: '/employee',
}

export type LoginResult = { ok: true; role: Role } | { ok: false; message: string }

export type RegisterResult =
  | { ok: true; role: Role }
  | { ok: false; reason: 'validation'; errors: FieldErrors }
  | { ok: false; reason: 'email-taken' }
  | { ok: false; reason: 'error'; message: string }

export type UpdateUserResult =
  | { ok: true; role: Role }
  | { ok: false; reason: 'validation'; errors: FieldErrors }
  | { ok: false; reason: 'email-taken' }
  | { ok: false; reason: 'error'; message: string }

type AuthContextValue = {
  role: Role | null
  user: User | null
  login: (email: string, password: string) => Promise<LoginResult>
  register: (input: RegisterInput) => Promise<RegisterResult>
  updateUser: (input: UpdateUserInput) => Promise<UpdateUserResult>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}
