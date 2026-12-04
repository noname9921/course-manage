import { useEffect, useState, type FormEvent } from "react"
import { supabase, type MaterialLink } from "../../lib/supabase"

type MaterialForm = {
  title: string
  description: string
  url: string
  unit_id: string
  lesson_id: string
}

const emptyForm: MaterialForm = {
  title: "",
  description: "",
  url: "",
  unit_id: "",
  lesson_id: "",
}

async function fetchMaterials() {
  if (!supabase) throw new Error("Supabase is not configured.")
  const { data, error } = await supabase
    .from("course_materials")
    .select("*")
    .order("created_at", { ascending: false })
  if (error) throw new Error(error.message)
  return data
}

export function AdminMaterials() {
  const [rows, setRows] = useState<MaterialLink[]>([])
  const [form, setForm] = useState<MaterialForm>(emptyForm)
  const [editingId, setEditingId] = useState<string>()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()

  useEffect(() => {
    let active = true
    fetchMaterials()
      .then((data) => { if (active) setRows(data) })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : String(loadError))
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function edit(row: MaterialLink) {
    setEditingId(row.id)
    setForm({
      title: row.title,
      description: row.description ?? "",
      url: row.url,
      unit_id: row.unit_id ?? "",
      lesson_id: row.lesson_id ?? "",
    })
  }

  function reset() {
    setEditingId(undefined)
    setForm(emptyForm)
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return

    let url: URL
    try {
      url = new URL(form.url.trim())
    } catch {
      setError("Enter a valid http or https URL.")
      return
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      setError("Material links must use http or https.")
      return
    }

    setSaving(true)
    setError(undefined)
    const values = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      url: url.toString(),
      unit_id: form.unit_id.trim() || null,
      lesson_id: form.lesson_id.trim() || null,
    }

    try {
      const result = editingId
        ? await supabase.from("course_materials").update(values).eq("id", editingId)
        : await supabase.from("course_materials").insert(values)
      if (result.error) throw new Error(result.error.message)
      setRows(await fetchMaterials())
      reset()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError))
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: string) {
    if (!supabase || !window.confirm("Delete this material link?")) return
    setError(undefined)
    try {
      const { error: deleteError } = await supabase
        .from("course_materials")
        .delete()
        .eq("id", id)
      if (deleteError) throw new Error(deleteError.message)
      setRows(await fetchMaterials())
      if (editingId === id) reset()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : String(deleteError))
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(18rem,1fr)_minmax(0,1.4fr)]">
      <form onSubmit={save} className="h-fit rounded-lg border border-sky-300 bg-sky-50 p-5">
        <h2 className="mb-4 text-xl font-semibold">{editingId ? "Edit material" : "Add material"}</h2>
        <label className="mb-3 block">
          <span className="mb-1 block">Title</span>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded border border-sky-300 bg-white p-2" />
        </label>
        <label className="mb-3 block">
          <span className="mb-1 block">URL</span>
          <input required type="url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className="w-full rounded border border-sky-300 bg-white p-2" />
        </label>
        <label className="mb-3 block">
          <span className="mb-1 block">Description</span>
          <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded border border-sky-300 bg-white p-2" />
        </label>
        <div className="mb-4 grid grid-cols-2 gap-3">
          <label>
            <span className="mb-1 block">Unit ID</span>
            <input value={form.unit_id} onChange={(e) => setForm({ ...form, unit_id: e.target.value })} placeholder="unit_1" className="w-full rounded border border-sky-300 bg-white p-2" />
          </label>
          <label>
            <span className="mb-1 block">Lesson ID</span>
            <input value={form.lesson_id} onChange={(e) => setForm({ ...form, lesson_id: e.target.value })} placeholder="lesson_1" className="w-full rounded border border-sky-300 bg-white p-2" />
          </label>
        </div>
        <div className="flex gap-2">
          <button disabled={saving} className="rounded bg-sky-800 px-4 py-2 font-semibold text-white disabled:opacity-60">
            {saving ? "Saving..." : editingId ? "Save changes" : "Add material"}
          </button>
          {editingId && <button type="button" onClick={reset} className="rounded border border-sky-400 px-4 py-2">Cancel</button>}
        </div>
      </form>
      <section>
        <h2 className="mb-4 text-xl font-semibold">Materials</h2>
        {loading && <p role="status">Loading materials...</p>}
        {!loading && rows.length === 0 && <p>No materials yet.</p>}
        <div className="grid gap-3">
          {rows.map((row) => (
            <article key={row.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-sky-200 p-4">
              <div className="min-w-0">
                <h3 className="font-semibold">{row.title}</h3>
                <p className="max-w-xl truncate text-sm text-gray-600">{row.url}</p>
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
