import { useEffect, useState } from "react"
import { Navigation } from "../components/Navigation"
import { localUnits } from "../data/curriculumSource"
import { supabase, type MaterialLink } from "../lib/supabase"

export function Materials() {
  const [materials, setMaterials] = useState<MaterialLink[]>([])
  const [loading, setLoading] = useState(supabase !== null)
  const [error, setError] = useState<string>()

  useEffect(() => {
    const client = supabase
    if (!client) return

    let active = true
    async function loadMaterials(supabaseClient: NonNullable<typeof supabase>) {
      try {
        const { data, error: queryError } = await supabaseClient
          .from("course_materials")
          .select("*")
          .order("created_at", { ascending: false })

        if (!active) return
        if (queryError) setError(queryError.message)
        else setMaterials(data)
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : String(loadError))
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadMaterials(client)
    return () => {
      active = false
    }
  }, [])

  const unitNames = new Map(localUnits.map((unit) => [unit.id, unit.name]))

  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="mb-2 text-3xl font-bold text-sky-950">Materials</h1>
        <p className="mb-8 text-gray-600">Learning resources for the course.</p>
        {!supabase && (
          <p role="status" className="rounded border border-amber-300 bg-amber-50 p-4">
            Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
            in your environment to load materials.
          </p>
        )}
        {loading && <p role="status">Loading materials...</p>}
        {error && (
          <p role="alert" className="rounded border border-red-300 bg-red-50 p-4">
            Could not load materials: {error}
          </p>
        )}
        {!loading && !error && supabase && materials.length === 0 && (
          <p>No materials have been added yet.</p>
        )}
        <div className="grid gap-5">
          {materials.map((material) => (
            <article key={material.id} className="rounded-lg border border-sky-300 bg-sky-50 p-6">
              <h2 className="text-xl font-semibold text-sky-950">
                {isSafeUrl(material.url)
                  ? <a href={material.url} target="_blank" rel="noopener noreferrer" className="underline">{material.title}</a>
                  : material.title}
              </h2>
              {!isSafeUrl(material.url) && <p role="alert" className="mt-2 text-sm text-red-700">This material has an invalid URL.</p>}
              {material.description && <p className="mt-3 whitespace-pre-wrap">{material.description}</p>}
              {(material.unit_id || material.lesson_id) && (
                <p className="mt-3 text-sm text-gray-600">
                  {material.unit_id && (unitNames.get(material.unit_id) ?? material.unit_id)}
                  {material.unit_id && material.lesson_id && " · "}
                  {material.lesson_id && material.lesson_id.replace("_", " ")}
                </p>
              )}
            </article>
          ))}
        </div>
      </main>
    </div>
  )
}

function isSafeUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === "https:" || url.protocol === "http:"
  } catch {
    return false
  }
}
