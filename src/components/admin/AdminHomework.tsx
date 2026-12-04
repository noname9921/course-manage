import { useEffect, useState, type FormEvent } from "react"
import { supabase, type HomeworkAssignment } from "../../lib/supabase"

type HomeworkForm = {
  title: string
  description: string
  unit_id: string
  lesson_id: string
  due_date: string
}

const emptyForm: HomeworkForm = {
  title: "",
  description: "",
  unit_id: "",
  lesson_id: "",
  due_date: "",
}

async function fetchAssignments() {
  if (!supabase) throw new Error("Supabase is not configured.")
  const { data, error } = await supabase
    .from("homework_assignments")
    .select("*")
    .order("due_date", { ascending: true, nullsFirst: false })
  if (error) throw new Error(error.message)
  return data
}

export function AdminHomework() {
  const [rows, setRows] = useState<HomeworkAssignment[]>([])
  const [form, setForm] = useState<HomeworkForm>(emptyForm)
  const [editingId, setEditingId] = useState<string>()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()

  useEffect(() => {
    let active = true
    fetchAssignments()
      .then((data) => { if (active) setRows(data) })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : String(loadError))
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function edit(row: HomeworkAssignment) {
    setEditingId(row.id)
    setForm({
      title: row.title,
      description: row.description ?? "",
      unit_id: row.unit_id ?? "",
      lesson_id: row.lesson_id ?? "",
      due_date: row.due_date ?? "",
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
      unit_id: form.unit_id.trim() || null,
      lesson_id: form.lesson_id.trim() || null,
      due_date: form.due_date || null,
    }

    try {
      const result = editingId
        ? await supabase.from("homework_assignments").update(values).eq("id", editingId)
        : await supabase.from("homework_assignments").insert(values)
      if (result.error) throw new Error(result.error.message)
      setRows(await fetchAssignments())
      reset()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError))
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: string) {
    if (!supabase || !window.confirm("Delete this homework assignment?")) return
    setError(undefined)
    try {
      const { error: deleteError } = await supabase
        .from("homework_assignments")
        .delete()
        .eq("id", id)
      if (deleteError) throw new Error(deleteError.message)
      setRows(await fetchAssignments())
      if (editingId === id) reset()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : String(deleteError))
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(18rem,1fr)_minmax(0,1.4fr)]">
      <form onSubmit={save} className="h-fit rounded-lg border border-sky-300 bg-sky-50 p-5">
        <h2 className="mb-4 text-xl font-semibold">{editingId ? "Edit homework" : "Assign homework"}</h2>
        <label className="mb-3 block">
          <span className="mb-1 block">Title</span>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded border border-sky-300 bg-white p-2" />
        </label>
        <label className="mb-3 block">
          <span className="mb-1 block">Instructions</span>
          <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded border border-sky-300 bg-white p-2" />
        </label>
        <div className="mb-3 grid grid-cols-2 gap-3">
          <label>
            <span className="mb-1 block">Unit ID</span>
            <input value={form.unit_id} onChange={(e) => setForm({ ...form, unit_id: e.target.value })} placeholder="unit_1" className="w-full rounded border border-sky-300 bg-white p-2" />
          </label>
          <label>
            <span className="mb-1 block">Lesson ID</span>
            <input value={form.lesson_id} onChange={(e) => setForm({ ...form, lesson_id: e.target.value })} placeholder="lesson_1" className="w-full rounded border border-sky-300 bg-white p-2" />
          </label>
        </div>
        <label className="mb-4 block">
          <span className="mb-1 block">Due date</span>
          <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="rounded border border-sky-300 bg-white p-2" />
        </label>
        <div className="flex gap-2">
          <button disabled={saving} className="rounded bg-sky-800 px-4 py-2 font-semibold text-white disabled:opacity-60">
            {saving ? "Saving..." : editingId ? "Save changes" : "Assign"}
          </button>
          {editingId && <button type="button" onClick={reset} className="rounded border border-sky-400 px-4 py-2">Cancel</button>}
        </div>
      </form>
      <section>
        <h2 className="mb-4 text-xl font-semibold">Assignments</h2>
        {loading && <p role="status">Loading assignments...</p>}
        {!loading && rows.length === 0 && <p>No assignments yet.</p>}
        <div className="grid gap-3">
          {rows.map((row) => (
            <article key={row.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-sky-200 p-4">
              <div>
                <h3 className="font-semibold">{row.title}</h3>
                {row.due_date && <p className="text-sm text-gray-600">Due {row.due_date}</p>}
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
