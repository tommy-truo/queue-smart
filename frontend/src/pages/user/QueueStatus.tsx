import { useState } from 'react'
import { Link } from 'react-router'
import { leaveQueue, updateQueueReminder, useQueues } from '../../queues.ts'
import type { QueueView } from '../../queues.ts'
import LiveWait from '../../components/LiveWait.tsx'
import StatusBadge from '../../components/StatusBadge.tsx'
import ConfirmModal from '../../components/ConfirmModal.tsx'

export default function QueueStatus() {
  const { services, entries, loading, error, busy, message, actionError, refresh, runAction } = useQueues()
  const [leaving, setLeaving] = useState<QueueView | null>(null)
  const serviceName = (id: string) => services.find(service => service.id === id)?.name ?? 'Service'
  // Position excludes the person being served; the estimate counts everyone ahead, them included.
  const peopleAhead = (entry: QueueView) => {
    const duration = services.find(service => service.id === entry.serviceId)?.expectedDuration
    return entry.peopleAhead ?? (duration ? Math.max(0, Math.round(entry.estimatedWait / duration)) : 0)
  }

  function confirmLeave() {
    if (!leaving) return
    const entry = leaving
    const name = serviceName(entry.serviceId)
    setLeaving(null)
    void runAction(async () => {
      await leaveQueue(entry.serviceId, entry.id)
      return `You left ${name}.`
    })
  }

  if (loading) return <div className="page"><h1>Queue status</h1><p role="status" className="loading">Loading queues…</p></div>
  if (error) return <div className="page"><h1>Queue status</h1><p role="alert">{error}</p><button type="button" onClick={refresh}>Retry</button></div>

  return (
    <div className="page">
      <div className="queue-page-heading">
        <h1>Queue status</h1>
        <button type="button" disabled={busy} onClick={refresh}>Refresh</button>
      </div>
      {message ? <p role="status">{message}</p> : null}
      {actionError ? <p role="alert">{actionError}</p> : null}
      {entries.length === 0 ? <p>You are not currently in a queue. <Link to="/join">Join a queue</Link></p> : (
        <div className="queue-visits">
          {entries.map(entry => (
            <section className="card queue-visit" key={entry.id} aria-labelledby={`queue-title-${entry.id}`}>
              <div className="queue-visit__header">
                <h2 id={`queue-title-${entry.id}`}>{serviceName(entry.serviceId)}</h2>
                <StatusBadge status={entry.status} />
              </div>
              {entry.status !== 'serving' ? <dl className="queue-metrics">
                <div><dt>Estimated wait</dt><dd><LiveWait entry={entry} /></dd></div>
                <div><dt>Position in line</dt><dd>{entry.position}</dd></div>
                <div><dt>People ahead</dt><dd>{peopleAhead(entry)}</dd></div>
              </dl> : null}
              <div className="queue-visit__actions">
                <div>
                  <label className="field queue-field">Remind me before service
                    <select
                      aria-label={`Remind me before service for ${serviceName(entry.serviceId)}`}
                      aria-describedby={entry.reminderSentAt && entry.status !== 'serving' ? `queue-reminder-${entry.id}` : undefined}
                      value={entry.reminderMinutes ?? 10}
                      disabled={busy || entry.status === 'serving'}
                      onChange={event => {
                        const minutes = Number(event.target.value)
                        void runAction(async () => {
                          await updateQueueReminder(entry.serviceId, entry.id, minutes)
                          return `Reminder set to ${minutes} minutes for ${serviceName(entry.serviceId)}.`
                        })
                      }}
                    >
                      <option value={5}>5 minutes</option>
                      <option value={10}>10 minutes</option>
                      <option value={15}>15 minutes</option>
                    </select>
                  </label>
                  {entry.reminderSentAt && entry.status !== 'serving' ? <p className="queue-help" id={`queue-reminder-${entry.id}`}>Reminder sent for this visit. A new setting applies if staff put you back in line.</p> : null}
                </div>
                <button type="button" aria-label={`Leave queue for ${serviceName(entry.serviceId)}`} disabled={busy} onClick={() => setLeaving(entry)}>Leave queue</button>
              </div>
            </section>
          ))}
        </div>
      )}
      <ConfirmModal open={leaving !== null} title="Leave queue?" message={`Leave the queue for ${leaving ? serviceName(leaving.serviceId) : ''}?`}
        confirmLabel="Leave" onConfirm={confirmLeave} onCancel={() => setLeaving(null)} />
    </div>
  )
}
