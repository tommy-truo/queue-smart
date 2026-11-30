import { Router } from 'express'
import { assertValid } from '../validation.ts'
import { currentUser, requireRole } from '../middleware.ts'
import { assignPriority, dismissReminder, updateReminder, getQueue, joinQueue, leaveQueue, myQueues, openQueues, removeFromQueue, reorder, requeue, serveNext } from '../modules/queue.ts'

export const queuesRouter = Router()

queuesRouter.get('/', requireRole('admin'), (_req, res) => {
  res.json(openQueues())
})

queuesRouter.get('/mine', requireRole('user'), (_req, res) => {
  res.json(myQueues(currentUser(res).id))
})

queuesRouter.get('/:serviceId', requireRole('admin', 'employee'), (req, res) => {
  res.json(getQueue(String(req.params.serviceId)))
})

queuesRouter.post('/:serviceId/join', requireRole('user'), (req, res) => {
  res.status(201).json(joinQueue(currentUser(res), String(req.params.serviceId), req.body))
})

queuesRouter.post('/:serviceId/leave', requireRole('user'), (req, res) => {
  res.json(leaveQueue(currentUser(res), String(req.params.serviceId), req.body))
})

queuesRouter.post('/:serviceId/serve-next', requireRole('admin', 'employee'), (req, res) => {
  res.json(serveNext(String(req.params.serviceId), req.body))
})

queuesRouter.post('/:serviceId/requeue', requireRole('admin', 'employee'), (req, res) => {
  res.json(requeue(String(req.params.serviceId), req.body))
})

queuesRouter.post('/:serviceId/entries/:entryId/remove', requireRole('admin', 'employee'), (req, res) => {
  res.json(removeFromQueue(String(req.params.serviceId), String(req.params.entryId)))
})

queuesRouter.post('/:serviceId/entries/:entryId/reorder', requireRole('admin'), (req, res) => {
  res.json(reorder(String(req.params.serviceId), String(req.params.entryId), req.body))
})

queuesRouter.post('/:serviceId/entries/:entryId/priority', requireRole('admin', 'employee'), (req, res) => {
  res.json(assignPriority(String(req.params.serviceId), String(req.params.entryId), req.body))
})

queuesRouter.put('/:serviceId/reminder', requireRole('user'), (req, res) => {
  assertValid(req.body, { entryId: { type: 'string', required: true, min: 1 } })
  res.json(updateReminder(currentUser(res), String(req.params.serviceId), req.body))
})

queuesRouter.post('/:serviceId/reminder/dismiss', requireRole('user'), (req, res) => {
  res.json(dismissReminder(currentUser(res), String(req.params.serviceId), req.body))
})
