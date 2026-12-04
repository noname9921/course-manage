import { useEffect, useState } from "react"
import { Navigation } from "../components/Navigation"
import { supabase, type HomeworkAssignment } from "../lib/supabase"

function formatDueDate(date: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(`${date}T00:00:00`),
  )
}

export function Homework() {
  const [assignments, setAssignments] = useState<HomeworkAssignment[]>([])
  const [loading, setLoading] = useState(supabase !== null)
  const [error, setError] = useState<string>()

  useEffect(() => {
    const client = supabase
    if (!client) return

    let active = true
    async function loadAssignments(supabaseClient: NonNullable<typeof supabase>) {
      try {
        const { data, error: queryError } = await supabaseClient
          .from("homework_assignments")
          .select("*")
          .order("due_date", { ascending: true, nullsFirst: false })

        if (!active) return
        if (queryError) setError(queryError.message)
        else setAssignments(data)
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : String(loadError))
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadAssignments(client)
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="mb-2 text-3xl font-bold text-sky-950">Homework</h1>
        <p className="mb-8 text-gray-600">Current homework assignments.</p>
        {!supabase && (
          <p role="status" className="rounded border border-amber-300 bg-amber-50 p-4">
            Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
            in your environment to load homework.
          </p>
        )}
        {loading && <p role="status">Loading homework...</p>}
        {error && (
          <p role="alert" className="rounded border border-red-300 bg-red-50 p-4">
            Could not load homework: {error}
          </p>
        )}
        {!loading && !error && supabase && assignments.length === 0 && (
          <p>No homework assignments have been posted yet.</p>
        )}
        <div className="grid gap-5">
          {assignments.map((assignment) => (
            <article key={assignment.id} className="rounded-lg border border-sky-300 bg-sky-50 p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 className="text-xl font-semibold text-sky-950">{assignment.title}</h2>
                {assignment.due_date && (
                  <time dateTime={assignment.due_date} className="text-sm text-gray-600">
                    Due {formatDueDate(assignment.due_date)}
                  </time>
                )}
              </div>
              {assignment.description && <p className="mt-3 whitespace-pre-wrap">{assignment.description}</p>}
              {(assignment.unit_id || assignment.lesson_id) && (
                <p className="mt-3 text-sm text-gray-600">
                  {assignment.unit_id && `Unit: ${assignment.unit_id}`}
                  {assignment.unit_id && assignment.lesson_id && " · "}
                  {assignment.lesson_id && `Lesson: ${assignment.lesson_id}`}
                </p>
              )}
            </article>
          ))}
        </div>
      </main>
    </div>
  )
}
