import { HttpError } from '../errors.ts'
import { getDb } from '../db.ts'
import { transaction } from '../transaction.ts'
import { hashPassword, verifyPassword } from '../password.ts'
import { nextId } from '../util.ts'
import type { Role, User } from '../types.ts'
import { assertValid } from '../validation.ts'
import type { Schema } from '../validation.ts'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const NAME_PATTERN = /^[A-Za-z][A-Za-z' -]*$/
const PHONE_PATTERN = /^\+?1?[-. ]?\(?\d{3}\)?[-. ]?\d{3}[-. ]?\d{4}$/

function checkEmail(email: string) {
  return EMAIL_PATTERN.test(email.trim()) ? undefined : 'Enter a valid email address.'
}

function checkName(name: string) {
  return NAME_PATTERN.test(name.trim())
    ? undefined
    : 'Full name must start with a letter and contain only letters, spaces, hyphens, or apostrophes.'
}

function checkPassword(password: string) {
  if (!/[A-Z]/.test(password)) return 'Password must include at least one uppercase letter.'
  if (!/[a-z]/.test(password)) return 'Password must include at least one lowercase letter.'
  if (!/\d/.test(password)) return 'Password must include at least one digit.'
  return undefined
}

function checkPhone(phone: string) {
  return PHONE_PATTERN.test(phone.trim()) ? undefined : 'Enter a valid phone number.'
}

export const registerSchema: Schema = {
  fullName: { type: 'string', required: true, max: 50, check: checkName },
  email: { type: 'string', required: true, max: 254, check: checkEmail },
  password: { type: 'string', required: true, trim: false, min: 8, max: 64, check: checkPassword },
  phone: { type: 'string', required: false, min: 10, max: 17, check: checkPhone},
}

export const loginSchema: Schema = {
  email: { type: 'string', required: true, max: 254 },
  password: { type: 'string', required: true, trim: false, max: 64 },
}

export const updateUserSchema: Schema = {
  id: {type: 'string', required: true},
  fullName: { type: 'string', required: false, max: 50, check: checkName },
  email: { type: 'string', required: false, max: 254, check: checkEmail },
  currentPassword:  { type: 'string', required: false, trim: false, max: 64 },
  newPassword: { type: 'string', required: false, trim: false, min: 8, max: 64, check: checkPassword },
  phone: { type: 'string', required: false, min: 10, max: 17, check: checkPhone},
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

type UserRow = { userId: string; email: string; role: Role; fullName: string; passwordHash: string; phone: string | null }

const USER_QUERY = `
  SELECT c.userId, c.email, c.role, c.passwordHash, p.fullName, p.phone
  FROM UserCredentials c JOIN UserProfile p ON p.userId = c.userId`

function toUser(row: UserRow): User {
  return { id: row.userId, email: row.email, fullName: row.fullName, role: row.role, phone: row.phone ?? undefined }
}

export function findUserById(id: string): User | undefined {
  const row = getDb().prepare(`${USER_QUERY} WHERE c.userId = ?`).get(id) as UserRow | undefined
  return row && toUser(row)
}

function registerAccount(body: unknown): User {
  assertValid(body, registerSchema)
  const { fullName, email, password, phone } = body as { fullName: string; email: string; password: string; phone?: string }

  const db = getDb()
  const normalized = normalizeEmail(email)
  if (db.prepare('SELECT 1 FROM UserCredentials WHERE email = ?').get(normalized)) {
    throw new HttpError(409, 'An account with this email already exists.', { email: 'Email is already registered.' })
  }

  // Registration always creates a regular user; admins and employees are seeded.
  const user: User = { id: nextId('u'), email: normalized, fullName: fullName.trim(), role: 'user', phone: phone?.trim() }
  db.prepare('INSERT INTO UserCredentials (userId, email, passwordHash, role) VALUES (?, ?, ?, ?)').run(
    user.id,
    user.email,
    hashPassword(password),
    user.role,
  )
  db.prepare('INSERT INTO UserProfile (userId, fullName, email, phone) VALUES (?, ?, ?, ?)').run(
    user.id, 
    user.fullName, 
    user.email,
    user.phone ?? null
  )
  return user
}

export function login(body: unknown): User {
  assertValid(body, loginSchema)
  const { email, password } = body as { email: string; password: string }

  const row = getDb().prepare(`${USER_QUERY} WHERE c.email = ?`).get(normalizeEmail(email)) as UserRow | undefined
  if (!row || !verifyPassword(password, row.passwordHash)) {
    throw new HttpError(401, 'Invalid email or password.')
  }
  return toUser(row)
}

export function updateUser(body: unknown): User {
  return transaction(() => {
    assertValid(body, updateUserSchema)
    const { id, fullName, email, currentPassword, newPassword, phone } = body as {
      id: string,
      fullName?: string,
      email?: string,
      currentPassword?: string,
      newPassword?: string,
      phone?: string
    };
    const row = getDb().prepare(`${USER_QUERY} WHERE c.userId = ?`).get(id) as UserRow | undefined
    if (!row){
      throw new HttpError(400, 'Account Not Found.')
    }

    if (fullName) row.fullName = fullName.trim()
    if (email){ 
      const normalized = normalizeEmail(email)
      row.email = normalized
    }
    if (phone) row.phone = phone.trim() || null
    if (currentPassword && newPassword) {
      if (!verifyPassword(currentPassword, row.passwordHash)) {
        throw new HttpError(401, 'Invalid password.')
      }

      row.passwordHash = hashPassword(newPassword)
    }
    
    const db = getDb()
    if (db.prepare('SELECT 1 FROM UserCredentials WHERE email = ? AND userId != ?').get(row.email, row.userId)) {
      throw new HttpError(409, 'An account with this email already exists.', { email: 'Email is already registered.' })
    }

    db.prepare('Update UserCredentials SET email = ?, passwordHash = ? WHERE userId = ?').run(
      row.email,
      row.passwordHash,
      row.userId,
    )

    db.prepare('Update UserProfile SET fullName = ?, email = ?, phone = ? WHERE userId = ?').run(
      row.fullName, 
      row.email,
      row.phone,
      row.userId
    )

    return toUser(row)
  })
}

export function register(body: unknown): User {
  return transaction(() => registerAccount(body))
}
