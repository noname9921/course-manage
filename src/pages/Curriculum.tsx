import { useEffect, useState } from "react"
import { Link } from "react-router"
import { Navigation } from "../components/Navigation"
import type { Unit } from "../data/types/curriculum"
import { loadCurriculumUnits, localUnits } from "../data/curriculumSource"
import { supabase } from "../lib/supabase"

export function Curriculum() {
  const [units, setUnits] = useState<Unit[]>(localUnits)
  const [loading, setLoading] = useState(supabase !== null)
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!supabase) return

    let active = true
    loadCurriculumUnits()
      .then((loadedUnits) => {
        if (active) setUnits(loadedUnits)
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : String(loadError))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="min-h-screen w-screen p-0 m-0">
      <Navigation />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="mb-2 text-3xl font-bold text-sky-950">Curriculum</h1>
        <p className="mb-8 text-gray-600">Choose a unit to view its lessons.</p>
        {loading && <p role="status">Checking for curriculum updates...</p>}
        {error && (
          <p role="alert" className="mb-6 rounded border border-amber-300 bg-amber-50 p-4">
            Could not load curriculum updates: {error}. Showing the bundled curriculum instead.
          </p>
        )}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {units.map((unit) => (
            <Link
              key={unit.id}
              to={`/unit/${unit.id}`}
              className="rounded-lg border border-sky-300 bg-sky-50 p-6 transition-colors hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <h2 className="text-xl font-semibold text-sky-950">{unit.name}</h2>
              <p className="mt-2 text-gray-600">{unit.lessons.length} lessons</p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  )
}