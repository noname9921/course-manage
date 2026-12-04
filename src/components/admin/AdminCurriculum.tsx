import { useEffect, useState } from "react"
import { JsonValueEditor } from "./JsonValueEditor"
import { isUnit } from "../../data/unitValidation"
import { localUnits } from "../../data/curriculumSource"
import { supabase } from "../../lib/supabase"

type UnitOption = { id: string, name: string }

function createUnit(id: string): Record<string, unknown> {
  const number = Number(id.match(/\d+$/)?.[0] ?? 0)
  return { id, name: `Unit ${number}`, count: 0, lessons: [] }
}

export function AdminCurriculum() {
  const [unitOptions, setUnitOptions] = useState<UnitOption[]>(
    localUnits.map(({ id, name }) => ({ id, name })),
  )
  const [selectedId, setSelectedId] = useState(localUnits[0]?.id ?? "")
  const [draft, setDraft] = useState<unknown>(localUnits[0])
  const [loadingId, setLoadingId] = useState<string | undefined>(
    supabase && localUnits[0] ? localUnits[0].id : undefined,
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()
  const [message, setMessage] = useState<string>()

  useEffect(() => {
    if (!supabase) return

    let active = true
    async function loadOptions(supabaseClient: NonNullable<typeof supabase>) {
      try {
        const { data, error: queryError } = await supabaseClient
          .from("curriculum_units")
          .select("id, name")
        if (!active) return
        if (queryError) throw new Error(queryError.message)
        setUnitOptions((previous) => {
          const options = new Map(previous.map((option) => [option.id, option]))
          for (const row of data) options.set(row.id, row)
          return [...options.values()].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
        })
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : String(loadError))
      }
    }
    void loadOptions(supabase)

    return () => { active = false }
  }, [])

  useEffect(() => {
    const client = supabase
    if (!client || !selectedId) return

    let active = true
    async function loadSelectedUnit(supabaseClient: NonNullable<typeof supabase>) {
      try {
        const { data, error: queryError } = await supabaseClient
          .from("curriculum_units")
          .select("content")
          .eq("id", selectedId)
          .maybeSingle()
        if (!active) return
        if (queryError) throw new Error(queryError.message)
        else if (data) {
          if (isUnit(data.content)) setDraft(data.content)
          else setError(`Curriculum data for ${selectedId} is invalid.`)
        }
        setLoadingId(undefined)
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : String(loadError))
          setLoadingId(undefined)
        }
      }
    }
    void loadSelectedUnit(client)

    return () => { active = false }
  }, [selectedId])

  function chooseUnit(id: string) {
    setSelectedId(id)
    setDraft(localUnits.find((unit) => unit.id === id) ?? null)
    setError(undefined)
    setMessage(undefined)
    if (supabase) setLoadingId(id)
  }

  function addUnit() {
    const nextNumber = unitOptions.reduce((largest, option) => {
      const number = Number(option.id.match(/\d+$/)?.[0] ?? 0)
      return Math.max(largest, number)
    }, 0) + 1
    const id = `unit_${nextNumber}`
    const unit = createUnit(id)
    setUnitOptions((previous) => [...previous, { id, name: String(unit.name) }])
    setSelectedId(id)
    setDraft(unit)
    setError(undefined)
    setMessage(undefined)
    if (supabase) setLoadingId(id)
  }

  async function saveUnit() {
    if (!supabase) {
      setError("Supabase is not configured.")
      return
    }
    if (!isUnit(draft)) {
      setError("Check the unit fields: lessons, section fields, and IDs must be valid.")
      return
    }

    setSaving(true)
    setError(undefined)
    setMessage(undefined)
    const unit = { ...draft, count: draft.lessons.length }
    try {
      const { error: saveError } = await supabase
        .from("curriculum_units")
        .upsert({
          id: unit.id,
          name: unit.name,
          count: unit.count,
          content: unit,
          updated_at: new Date().toISOString(),
        })
      if (saveError) throw new Error(saveError.message)
      setDraft(unit)
      setUnitOptions((previous) => [
        ...previous.filter((option) => option.id !== unit.id),
        { id: unit.id, name: unit.name },
      ].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })))
      setMessage("Curriculum saved.")
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <label className="min-w-60">
          <span className="mb-1 block font-medium">Unit</span>
          <select value={selectedId} onChange={(event) => chooseUnit(event.target.value)} className="w-full rounded border border-sky-300 bg-white p-2">
            {unitOptions.map((unit) => <option key={unit.id} value={unit.id}>{unit.name} ({unit.id})</option>)}
          </select>
        </label>
        <button type="button" onClick={addUnit} className="rounded border border-sky-400 px-4 py-2">
          Add unit
        </button>
        <button type="button" onClick={() => void saveUnit()} disabled={saving || loadingId !== undefined || !isUnit(draft)} className="rounded bg-sky-800 px-4 py-2 font-semibold text-white disabled:opacity-60">
          {saving ? "Saving..." : "Save curriculum"}
        </button>
      </div>
      {loadingId && <p role="status" className="mb-4">Loading saved version of {loadingId}...</p>}
      {message && <p role="status" className="mb-4 rounded border border-green-300 bg-green-50 p-3">{message}</p>}
      {error && <p role="alert" className="mb-4 rounded border border-red-300 bg-red-50 p-3">{error}</p>}
      {!supabase && (
        <p role="alert" className="mb-4 rounded border border-amber-300 bg-amber-50 p-3">
          Supabase is not configured; curriculum changes cannot be saved.
        </p>
      )}
      {isUnit(draft) && (
        <div className="space-y-4 rounded-lg border border-sky-300 bg-sky-50 p-4">
          <p className="text-sm text-gray-600">
            Edit the unit, lessons, and section fields below. Add sections from each lesson’s section list. Lesson count is calculated when saved.
          </p>
          <JsonValueEditor label="Unit" value={draft} onChange={setDraft} />
        </div>
      )}
    </section>
  )
}
