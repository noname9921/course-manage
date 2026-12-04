import { useEffect, useState } from "react"
import { Navigation } from "../components/Navigation"
import { supabase, type ScheduleEvent } from "../lib/supabase"

function formatDateTime(date: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date))
}

export function Schedule() {
  const [events, setEvents] = useState<ScheduleEvent[]>([])
  const [loading, setLoading] = useState(supabase !== null)
  const [error, setError] = useState<string>()

  useEffect(() => {
    const client = supabase
    if (!client) return

    let active = true
    async function loadEvents(supabaseClient: NonNullable<typeof supabase>) {
      try {
        const { data, error: queryError } = await supabaseClient
          .from("schedule_events")
          .select("*")
          .order("starts_at", { ascending: true })

        if (!active) return
        if (queryError) setError(queryError.message)
        else setEvents(data)
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : String(loadError))
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadEvents(client)
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="mb-2 text-3xl font-bold text-sky-950">Schedule</h1>
        <p className="mb-8 text-gray-600">Upcoming course events.</p>
        {!supabase && (
          <p role="status" className="rounded border border-amber-300 bg-amber-50 p-4">
            Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
            in your environment to load the schedule.
          </p>
        )}
        {loading && <p role="status">Loading schedule...</p>}
        {error && (
          <p role="alert" className="rounded border border-red-300 bg-red-50 p-4">
            Could not load the schedule: {error}
          </p>
        )}
        {!loading && !error && supabase && events.length === 0 && (
          <p>No schedule events have been posted yet.</p>
        )}
        <div className="grid gap-5">
          {events.map((event) => (
            <article key={event.id} className="rounded-lg border border-sky-300 bg-sky-50 p-6">
              <h2 className="text-xl font-semibold text-sky-950">{event.title}</h2>
              <p className="mt-2 text-gray-700">
                <time dateTime={event.starts_at}>{formatDateTime(event.starts_at)}</time>
                {event.ends_at && (
                  <> – <time dateTime={event.ends_at}>{formatDateTime(event.ends_at)}</time></>
                )}
              </p>
              {event.location && <p className="mt-1 text-gray-600">{event.location}</p>}
              {event.description && <p className="mt-3 whitespace-pre-wrap">{event.description}</p>}
            </article>
          ))}
        </div>
      </main>
    </div>
  )
}
