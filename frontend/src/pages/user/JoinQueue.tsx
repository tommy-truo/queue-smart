import { useEffect, useState } from 'react'
import { api } from '../../api.ts'
import { joinQueue, leaveQueue, useQueues } from '../../queues.ts'
import ConfirmModal from '../../components/ConfirmModal.tsx'
import LiveWait from '../../components/LiveWait.tsx'

const SHOWN_HOURS = 3

type SuggestedHour = {
  hour: number
  averageWait: number
  visits: number
  calledBy: string
}

type Suggestion = {
  serviceId: string
  serviceName: string
  open: boolean
  deadline: string | null
  hours: SuggestedHour[]
}

/** "9:10 AM" from an HH:MM clock time. */
function formatClock(value: string): string {
  const [hourText, minute] = value.split(':')
  const hour = Number(hourText)
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 || 12
  return `${hour12}:${minute} ${suffix}`
}

function formatHour(hour: number): string {
  return formatClock(`${String(hour).padStart(2, '0')}:00`)
}

export default function JoinQueue() {
  const [serviceId, setServiceId] = useState('')
  const [reminderMinutes, setReminderMinutes] = useState(10)
  const [by, setBy] = useState('')
  const [showTimes, setShowTimes] = useState(false)
  const [leaving, setLeaving] = useState<{ serviceId: string; serviceName: string; entryId: string } | null>(null)
  const [suggestionResult, setSuggestionResult] = useState<{ data: Suggestion } | { error: string } | null>(null)
  const { services, entries, loading, error, busy, message, actionError, refresh, runAction } = useQueues()
  const selected = services.find(service => service.id === serviceId)
  const entry = entries.find(entry => entry.serviceId === serviceId)

  function chooseService(id: string) {
    setServiceId(id)
    setBy('')
    setShowTimes(false)
    setSuggestionResult(null)
  }

  useEffect(() => {
    if (!serviceId || !showTimes) return
    let active = true
    const params = new URLSearchParams({ serviceId })
    if (by) params.set('by', by)
    api<Suggestion>(`/suggestions?${params}`)
      .then(data => { if (active) setSuggestionResult({ data }) })
      .catch(err => {
        if (active) setSuggestionResult({ error: err instanceof Error ? err.message : 'Could not load suggested times.' })
      })
    return () => { active = false }
  }, [serviceId, by, showTimes])

  function confirmLeave() {
    if (!leaving) return
    const visit = leaving
    setLeaving(null)
    void runAction(async () => {
      await leaveQueue(visit.serviceId, visit.entryId)
      return `You left ${visit.serviceName}.`
    })
  }

  if (loading) return <div className="page"><h1>Join queue</h1><p role="status" className="loading">Loading queues…</p></div>
  if (error) return <div className="page"><h1>Join queue</h1><p role="alert">{error}</p><button type="button" onClick={refresh}>Retry</button></div>

  return (
    <div className="page">
      <div className="queue-page-heading">
        <h1>Join queue</h1>
        <button type="button" disabled={busy} onClick={refresh}>Refresh</button>
      </div>
      {message ? <p role="status">{message}</p> : null}
      {actionError ? <p role="alert">{actionError}</p> : null}
      {services.length === 0 ? <p>No services available.</p> : <p>Choose a service to see its current wait and join the line.</p>}
      <label className="field queue-field">
        Service
        <select value={serviceId} disabled={busy} onChange={event => chooseService(event.target.value)}>
          <option value="">Select a service</option>
          {services.map(service => <option key={service.id} value={service.id}>{service.name}</option>)}
        </select>
      </label>
      {selected ? (
        <div className="card">
          <h2>{selected.name}</h2>
          <p>{selected.description}</p>
          <dl className="queue-metrics">
            <div><dt>Typical service duration</dt><dd>{selected.expectedDuration} min</dd></div>
            {entry?.status === 'serving' ? <div><dt>Status</dt><dd>Being served</dd></div>
              : entry || selected.open ? <div><dt>Estimated wait</dt><dd>{entry ? <LiveWait entry={entry} /> : `${selected.estimatedWait} min`}</dd></div>
              : <div><dt>Queue status</dt><dd>Closed</dd></div>}
            {entry && entry.status !== 'serving' ? <div><dt>Position in line</dt><dd>{entry.position}</dd></div> : null}
          </dl>
          {entry ? (
            <>
              <button type="button" disabled={busy} onClick={() => setLeaving({ serviceId, serviceName: selected.name, entryId: entry.id })}>Leave queue</button>
            </>
          ) : (
            <>
              {selected.open ? <label className="field queue-field">Remind me before service
                <select aria-describedby="join-reminder-note" value={reminderMinutes} disabled={busy} onChange={event => setReminderMinutes(Number(event.target.value))}>
                  <option value={5}>5 minutes</option><option value={10}>10 minutes</option><option value={15}>15 minutes</option>
                </select>
              </label> : null}
              {selected.open ? <p className="queue-help" id="join-reminder-note">We’ll send one in-app alert when your estimated wait reaches this time.</p> : null}
              {selected.open ? <button type="button" className="primary" disabled={busy} onClick={() => void runAction(async () => {
                await joinQueue(selected.id, reminderMinutes)
                return `You joined ${selected.name}.`
              })}>Join</button> : null}
            </>
          )}
          <p>
            <button type="button" aria-expanded={showTimes} onClick={() => {
              setSuggestionResult(null)
              setShowTimes(open => !open)
            }}>
              {showTimes ? 'Hide best times to join' : 'Find best time to join'}
            </button>
          </p>
          {showTimes ? (
            <SuggestedHours
              by={by}
              loading={suggestionResult === null}
              error={suggestionResult && 'error' in suggestionResult ? suggestionResult.error : ''}
              suggestion={suggestionResult && 'data' in suggestionResult ? suggestionResult.data : null}
              onBy={value => {
                if (value === by) return
                setSuggestionResult(null)
                setBy(value)
              }}
            />
          ) : null}
        </div>
      ) : null}
      <ConfirmModal open={leaving !== null} title="Leave queue?" message={`Leave the queue for ${leaving?.serviceName}?`}
        confirmLabel="Leave" onConfirm={confirmLeave} onCancel={() => setLeaving(null)} />
    </div>
  )
}

function SuggestedHours({ by, loading, error, suggestion, onBy }: {
  by: string
  loading: boolean
  error: string
  suggestion: Suggestion | null
  onBy: (value: string) => void
}) {
  const hours = suggestion?.hours.slice(0, SHOWN_HOURS) ?? []
  return (
    <>
      <p>Usual best times to join for a minimal wait.</p>
      <label className="field">
        Called by
        <input type="time" value={by} onChange={event => onBy(event.target.value)} />
      </label>
      {loading ? <p role="status" className="loading">Loading suggested times…</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      {!loading && suggestion && hours.length === 0 ? (
        <p>
          {suggestion.deadline
            ? `No usual join time would get you called by ${formatClock(suggestion.deadline)}.`
            : 'No past visits for this service yet.'}
        </p>
      ) : null}
      {!loading && hours.length > 0 ? (
        <ul>
          {hours.map(hour => (
            <li key={hour.hour}>
              {formatHour(hour.hour)}: {hour.averageWait} min typical wait, usually called by {formatClock(hour.calledBy)}.
            </li>
          ))}
        </ul>
      ) : null}
    </>
  )
}
