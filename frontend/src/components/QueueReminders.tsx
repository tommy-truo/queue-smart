import { useEffect, useRef } from 'react'
import { dismissQueueReminder, useQueues } from '../queues.ts'
import LiveWait from './LiveWait.tsx'

/** Reminders remain visible across customer pages until dismissed or the waiting period ends. */
export default function QueueReminders() {
  const { services, entries, busy, message, mutationError, runAction } = useQueues()
  const announcement = useRef<HTMLDivElement>(null)
  const announced = useRef(new Set<string>())
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const dismissed = useRef<{ id: string; button: HTMLButtonElement; index: number } | null>(null)
  const due = entries.flatMap(entry => {
    const id = entry.reminderNotificationId
    if (entry.status === 'serving' || !id || entry.reminderDismissed) return []
    const name = services.find(service => service.id === entry.serviceId)?.name ?? 'your service'
    return [{ id, name, entry }]
  })

  useEffect(() => {
    const messages: string[] = []
    const removal = dismissed.current
    if (removal && !due.some(reminder => reminder.id === removal.id)) {
      if (document.activeElement === document.body || document.activeElement === removal.button) {
        const next = due[removal.index] ?? due[removal.index - 1]
        const destination = (next && buttons.current.get(next.id)) || document.getElementById('main-content')
        destination?.focus()
      }
      if (message) messages.push(message)
      dismissed.current = null
    } else if (mutationError) {
      dismissed.current = null
    }
    for (const { id, name } of due) {
      if (announced.current.has(id)) continue
      announced.current.add(id)
      messages.push(`Get ready for ${name}.`)
    }
    // Only write when there is news. Polls and countdown ticks must leave the live region alone.
    if (messages.length && announcement.current) announcement.current.replaceChildren(messages.join(' '))
  })

  return <>
    <div ref={announcement} className="visually-hidden" role="status" aria-live="polite" aria-atomic="true" />
    {due.length || mutationError ? <aside className="queue-reminders" aria-label="Queue reminders">
      {due.map(({ id, name, entry }, index) => (
        <section className="reminder-banner" key={id}>
          <div>
            <strong>Get ready for {name}</strong>
            <p>You requested a {entry.reminderLeadMinutes ?? entry.reminderMinutes ?? 10}-minute reminder.</p>
            <p className="reminder-banner__wait"><strong>Estimated wait</strong> <LiveWait entry={entry} /></p>
          </div>
          <button type="button" aria-disabled={busy} aria-label={`Dismiss reminder for ${name}`} ref={button => {
            if (button) buttons.current.set(id, button)
            else buttons.current.delete(id)
          }} onClick={event => {
            if (busy) return
            dismissed.current = { id, button: event.currentTarget, index }
            void runAction(async () => {
              await dismissQueueReminder(entry.serviceId, id)
              return `Reminder for ${name} dismissed.`
            })
          }}>Dismiss</button>
        </section>
      ))}
      {mutationError ? <p role="alert">{mutationError}</p> : null}
    </aside> : null}
  </>
}
