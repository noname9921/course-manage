import { useEffect, useState, type FormEvent } from "react"
import { supabase, type ScheduleEvent } from "../../lib/supabase"

type ScheduleForm = {
  title: string
  description: string
  starts_at: string
  ends_at: string
  location: string
}

const emptyForm: ScheduleForm = {
  title: "",
  description: "",
  starts_at: "",
  ends_at: "",
  location: "",
}

async function fetchEvents() {
  if (!supabase) throw new Error("Supabase is not configured.")
  const { data, error } = await supabase
    .from("schedule_events")
    .select("*")
    .order("starts_at", { ascending: true })
  if (error) throw new Error(error.message)
  return data
}

function toLocalDateTime(value: string) {
  const date = new Date(value)
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

export function AdminSchedule() {
  const [rows, setRows] = useState<ScheduleEvent[]>([])
  const [form, setForm] = useState<ScheduleForm>(emptyForm)
  const [editingId, setEditingId] = useState<string>()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()

  useEffect(() => {
    let active = true
    fetchEvents()
      .then((data) => { if (active) setRows(data) })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : String(loadError))
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function edit(row: ScheduleEvent) {
    setEditingId(row.id)
    setForm({
      title: row.title,
      description: row.description ?? "",
      starts_at: toLocalDateTime(row.starts_at),
      ends_at: row.ends_at ? toLocalDateTime(row.ends_at) : "",
      location: row.location ?? "",
    })
  }

  function reset() {
    setEditingId(undefined)
    setForm(emptyForm)
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return

    setSaving(true)
    setError(undefined)
    const values = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      starts_at: new Date(form.starts_at).toISOString(),
      ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null,
      location: form.location.trim() || null,
    }

    try {
      const result = editingId
        ? await supabase.from("schedule_events").update(values).eq("id", editingId)
        : await supabase.from("schedule_events").insert(values)
      if (result.error) throw new Error(result.error.message)
      setRows(await fetchEvents())
      reset()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError))
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: string) {
    if (!supabase || !window.confirm("Delete this schedule event?")) return
    setError(undefined)
    try {
      const { error: deleteError } = await supabase
        .from("schedule_events")
        .delete()
        .eq("id", id)
      if (deleteError) throw new Error(deleteError.message)
      setRows(await fetchEvents())
      if (editingId === id) reset()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : String(deleteError))
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(18rem,1fr)_minmax(0,1.4fr)]">
      <form onSubmit={save} className="h-fit rounded-lg border border-sky-300 bg-sky-50 p-5">
        <h2 className="mb-4 text-xl font-semibold">{editingId ? "Edit event" : "Add schedule event"}</h2>
        <label className="mb-3 block">
          <span className="mb-1 block">Title</span>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded border border-sky-300 bg-white p-2" />
        </label>
        <div className="mb-3 grid gap-3 sm:grid-cols-2">
          <label>
            <span className="mb-1 block">Starts</span>
            <input required type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} className="w-full rounded border border-sky-300 bg-white p-2" />
          </label>
          <label>
            <span className="mb-1 block">Ends (optional)</span>
            <input type="datetime-local" min={form.starts_at} value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} className="w-full rounded border border-sky-300 bg-white p-2" />
          </label>
        </div>
        <label className="mb-3 block">
          <span className="mb-1 block">Location</span>
          <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="w-full rounded border border-sky-300 bg-white p-2" />
        </label>
        <label className="mb-4 block">
          <span className="mb-1 block">Description</span>
          <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded border border-sky-300 bg-white p-2" />
        </label>
        <div className="flex gap-2">
          <button disabled={saving} className="rounded bg-sky-800 px-4 py-2 font-semibold text-white disabled:opacity-60">
            {saving ? "Saving..." : editingId ? "Save changes" : "Add event"}
          </button>
          {editingId && <button type="button" onClick={reset} className="rounded border border-sky-400 px-4 py-2">Cancel</button>}
        </div>
      </form>
      <section>
        <h2 className="mb-4 text-xl font-semibold">Events</h2>
        {loading && <p role="status">Loading events...</p>}
        {!loading && rows.length === 0 && <p>No events yet.</p>}
        <div className="grid gap-3">
          {rows.map((row) => (
            <article key={row.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-sky-200 p-4">
              <div>
                <h3 className="font-semibold">{row.title}</h3>
                <p className="text-sm text-gray-600">{new Date(row.starts_at).toLocaleString()}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => edit(row)} className="rounded border border-sky-400 px-3 py-1">Edit</button>
                <button type="button" onClick={() => void remove(row.id)} className="rounded border border-red-400 px-3 py-1 text-red-700">Delete</button>
              </div>
            </article>
          ))}
        </div>
      </section>
      {error && <p role="alert" className="lg:col-span-2 rounded border border-red-300 bg-red-50 p-4">{error}</p>}
    </div>
  )
}
