import { cookieFor } from './sessionHelper.ts'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.ts'
import { resetDatabase } from '../src/db.ts'

const app = createApp()

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-09-29T09:25:00'))
  resetDatabase()
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

describe('auth routes', () => {
  it('registers and then logs in', async () => {
    const body = { fullName: 'Taylor Smith', email: 'taylor@example.com', password: 'Secret123' }
    const registered = await request(app).post('/api/auth/register').send(body)
    expect(registered.status).toBe(201)

    const loggedIn = await request(app).post('/api/auth/login').send({ email: body.email, password: body.password })
    expect(loggedIn.status).toBe(200)
    expect(loggedIn.body.id).toBe(registered.body.id)
  })

  it('returns field errors for invalid input', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'bad' })
    expect(res.status).toBe(400)
    expect(Object.keys(res.body.fields)).toEqual(['fullName', 'email', 'password'])
  })

  it('returns 401 for bad credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'alex.kim@example.com', password: 'nope' })
    expect(res.status).toBe(401)
  })
})

describe('role handling', () => {
  it('requires a signed-in user', async () => {
    expect((await request(app).get('/api/services')).status).toBe(401)
    expect((await request(app).get('/api/services').set('x-user-id', 'unknown')).status).toBe(401)
  })

  it('blocks users from admin actions', async () => {
    const res = await request(app).post('/api/services').set('Cookie', await cookieFor(app, 'u1')).send({})
    expect(res.status).toBe(403)
  })

  it('blocks admins from joining queues', async () => {
    const res = await request(app).post('/api/queues/s3/join').set('Cookie', await cookieFor(app, 'a1'))
    expect(res.status).toBe(403)
  })
})

describe('service routes', () => {
  it('lists services with queue length and wait', async () => {
    const res = await request(app).get('/api/services').set('Cookie', await cookieFor(app, 'u1'))
    expect(res.status).toBe(200)
    expect(res.body[0]).toMatchObject({ id: 's1', queueLength: 3, estimatedWait: 45 })
  })

  it('lets admins create and update services', async () => {
    const created = await request(app)
      .post('/api/services')
      .set('Cookie', await cookieFor(app, 'a1'))
      .send({ name: 'Library Help', description: 'Holds and renewals.', expectedDuration: 5, priority: 'low' })
    expect(created.status).toBe(201)

    const updated = await request(app).put(`/api/services/${created.body.id}`).set('Cookie', await cookieFor(app, 'a1')).send({ open: false })
    expect(updated.body.open).toBe(false)
  })

  it('returns 404 for an unknown service', async () => {
    const res = await request(app).put('/api/services/missing').set('Cookie', await cookieFor(app, 'a1')).send({})
    expect(res.status).toBe(404)
  })
})

describe('queue routes', () => {
  it('lets a user join, check status and leave', async () => {
    const joined = await request(app).post('/api/queues/s3/join').set('Cookie', await cookieFor(app, 'u1')).send({ priority: 'high' })
    expect(joined.status).toBe(201)
    expect(joined.body.position).toBe(3)
    expect(joined.body.priority).toBe('medium')

    const mine = await request(app).get('/api/queues/mine').set('Cookie', await cookieFor(app, 'u1'))
    expect(mine.body.map((e: { serviceId: string }) => e.serviceId).sort()).toEqual(['s1', 's3'])

    const left = await request(app).post('/api/queues/s3/leave').set('Cookie', await cookieFor(app, 'u1'))
    expect(left.body.outcome).toBe('left')
  })

  it('returns 409 when joining a closed service', async () => {
    const res = await request(app).post('/api/queues/s4/join').set('Cookie', await cookieFor(app, 'u1')).send({})
    expect(res.status).toBe(409)
  })

  it('keeps a replacement visit active when an older leave confirmation arrives', async () => {
    const client = request(app)
    const cookie = await cookieFor(app, 'u1')
    const first = await client.post('/api/queues/s3/join').set('Cookie', cookie).send({})
    expect(first.status).toBe(201)
    await client.post('/api/queues/s3/leave').set('Cookie', cookie).send({ entryId: first.body.id }).expect(200)
    const replacement = await client.post('/api/queues/s3/join').set('Cookie', cookie).send({})
    expect(replacement.status).toBe(201)
    expect(replacement.body.id).not.toBe(first.body.id)

    await client.post('/api/queues/s3/leave').set('Cookie', cookie).send({ entryId: first.body.id }).expect(409)
    const mine = await client.get('/api/queues/mine').set('Cookie', cookie).expect(200)
    expect(mine.body.find((entry: { serviceId: string }) => entry.serviceId === 's3')?.id).toBe(replacement.body.id)
  })

  it('lets admins see every open queue with the people in it', async () => {
    const res = await request(app).get('/api/queues').set('Cookie', await cookieFor(app, 'a1'))
    expect(res.status).toBe(200)
    // Student ID Office is closed, so it is left out.
    expect(res.body.map((q: { name: string }) => q.name)).toEqual(['Academic Advising', 'Financial Aid Help Desk', 'IT Support'])
    expect(res.body[0].queueLength).toBe(3)
    expect(res.body[0].entries.map((e: { userName: string }) => e.userName)).toEqual(['Jordan Lee', 'Sam Patel', 'Alex Kim'])

    expect((await request(app).get('/api/queues').set('Cookie', await cookieFor(app, 'e1'))).status).toBe(403)
  })

  it('lets staff view the queue and serve the next person', async () => {
    const queue = await request(app).get('/api/queues/s1').set('Cookie', await cookieFor(app, 'e1'))
    expect(queue.body).toHaveLength(3)

    const served = await request(app).post('/api/queues/s1/serve-next').set('Cookie', await cookieFor(app, 'a1'))
    expect(served.body.served.userName).toBe('Jordan Lee')
    expect(served.body.nowServing.userName).toBe('Sam Patel')
  })

  it('lets staff remove someone from the line', async () => {
    const removed = await request(app).post('/api/queues/s1/entries/q3/remove').set('Cookie', await cookieFor(app, 'e1'))
    expect(removed.status).toBe(200)
    expect(removed.body).toMatchObject({ id: 'q3', outcome: 'removed', status: 'waiting' })

    const queue = await request(app).get('/api/queues/s1').set('Cookie', await cookieFor(app, 'a1'))
    expect(queue.body.map((entry: { id: string }) => entry.id)).toEqual(['q1', 'q2'])
  })

  it('lets an employee requeue the person being served', async () => {
    const requeued = await request(app).post('/api/queues/s1/requeue').set('Cookie', await cookieFor(app, 'e1'))
    expect(requeued.status).toBe(200)
    expect(requeued.body).toMatchObject({ userName: 'Jordan Lee', status: 'waiting', position: 3 })
    expect(requeued.body.calledAt).toBeUndefined()

    const queue = await request(app).get('/api/queues/s1').set('Cookie', await cookieFor(app, 'a1'))
    expect(queue.body.map((entry: { userName: string }) => entry.userName)).toEqual(['Sam Patel', 'Alex Kim', 'Jordan Lee'])
    expect(queue.body.some((entry: { status: string }) => entry.status === 'serving')).toBe(false)

    const history = await request(app).get('/api/me/history').set('Cookie', await cookieFor(app, 'u2'))
    expect(history.body).toEqual([])
    const notes = await request(app).get('/api/me/notifications').set('Cookie', await cookieFor(app, 'u2'))
    expect(notes.body).toEqual([
      expect.objectContaining({ type: 'queue-update', message: 'You were placed back in line for Academic Advising. Please bring your student ID.' }),
    ])
  })

  it('lets an admin requeue and rejects an empty chair or a user', async () => {
    const empty = await request(app).post('/api/queues/s3/requeue').set('Cookie', await cookieFor(app, 'e1'))
    expect(empty.status).toBe(409)

    const forbidden = await request(app).post('/api/queues/s1/requeue').set('Cookie', await cookieFor(app, 'u1'))
    expect(forbidden.status).toBe(403)

    const requeued = await request(app).post('/api/queues/s1/requeue').set('Cookie', await cookieFor(app, 'a1'))
    expect(requeued.status).toBe(200)
    const again = await request(app).post('/api/queues/s1/requeue').set('Cookie', await cookieFor(app, 'a1'))
    expect(again.status).toBe(409)
  })

  it('lets an admin reorder and blocks employees, users, and illegal moves', async () => {
    const forbiddenEmployee = await request(app)
      .post('/api/queues/s1/entries/q3/reorder')
      .set('Cookie', await cookieFor(app, 'e1'))
      .send({ direction: 'up' })
    expect(forbiddenEmployee.status).toBe(403)

    const forbiddenUser = await request(app)
      .post('/api/queues/s1/entries/q3/reorder')
      .set('Cookie', await cookieFor(app, 'u1'))
      .send({ direction: 'up' })
    expect(forbiddenUser.status).toBe(403)

    const moved = await request(app)
      .post('/api/queues/s1/entries/q3/reorder')
      .set('Cookie', await cookieFor(app, 'a1'))
      .send({ direction: 'up' })
    expect(moved.status).toBe(200)
    expect(moved.body).toMatchObject({ userName: 'Alex Kim', position: 1, status: 'almost-ready' })

    const queue = await request(app).get('/api/queues/s1').set('Cookie', await cookieFor(app, 'a1'))
    expect(queue.body.map((entry: { userName: string }) => entry.userName)).toEqual([
      'Jordan Lee',
      'Alex Kim',
      'Sam Patel',
    ])

    const serving = await request(app)
      .post('/api/queues/s1/entries/q1/reorder')
      .set('Cookie', await cookieFor(app, 'a1'))
      .send({ direction: 'down' })
    expect(serving.status).toBe(409)

    const missingService = await request(app)
      .post('/api/queues/missing/entries/q3/reorder')
      .set('Cookie', await cookieFor(app, 'a1'))
      .send({ direction: 'up' })
    expect(missingService.status).toBe(404)

    await request(app).post('/api/queues/s1/entries/q3/remove').set('Cookie', await cookieFor(app, 'a1'))
    const gone = await request(app)
      .post('/api/queues/s1/entries/q3/reorder')
      .set('Cookie', await cookieFor(app, 'a1'))
      .send({ direction: 'up' })
    expect(gone.status).toBe(404)
  })

  it('blocks users from removing people and rejects someone already gone', async () => {
    const forbidden = await request(app).post('/api/queues/s1/entries/q3/remove').set('Cookie', await cookieFor(app, 'u1'))
    expect(forbidden.status).toBe(403)

    await request(app).post('/api/queues/s1/entries/q3/remove').set('Cookie', await cookieFor(app, 'a1'))
    const again = await request(app).post('/api/queues/s1/entries/q3/remove').set('Cookie', await cookieFor(app, 'a1'))
    expect(again.status).toBe(404)
  })
})

describe('me routes', () => {
  it('returns the user notifications and history', async () => {
    const notifications = await request(app).get('/api/me/notifications').set('Cookie', await cookieFor(app, 'u1'))
    expect(notifications.body).toHaveLength(2)

    const history = await request(app).get('/api/me/history').set('Cookie', await cookieFor(app, 'u1'))
    expect(history.body[0]).toMatchObject({ date: '2026-09-22', outcome: 'served' })
  })
})

afterEach(() => vi.useRealTimers())
