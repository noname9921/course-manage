import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"
import type { Unit as UnitData } from "../data/types/curriculum"
import type { Section } from "../data/types/sectionsTypes"
import { loadCurriculumUnit, localUnits } from "../data/curriculumSource"
import { supabase } from "../lib/supabase"
import { Grammar } from "../components/sections/Grammar"
import { Listening } from "../components/sections/Listening"
import { QuestionsComponent } from "../components/sections/Questions"
import { Reading } from "../components/sections/Reading"
import { Vocabulary } from "../components/sections/Vocabulary"

function ProjectSection({ section }: { section: Extract<Section, { presentation: unknown }> }) {
  return (
    <section className="h-fit p-4 my-6 rounded-sm bg-sky-100 border-2 border-sky-300 flex flex-col">
      <h2 className="text-xl font-bold">{section.title}</h2>
      {section.instruction && <p className="text-lg mb-2">{section.instruction}</p>}
      {section.vn && <p className="mb-4 text-base" lang="vi">{section.vn}</p>}
      {section.planning && (
        <div className="mb-4">
          <h3 className="font-semibold">Planning</h3>
          <p>{section.planning.goal}</p>
          <ul className="list-disc pl-6">
            {section.planning.steps.map((step) => <li key={step}>{step}</li>)}
          </ul>
        </div>
      )}
      <div>
        <h3 className="font-semibold">Presentation</h3>
        <p>{section.presentation.goal}</p>
        <ul className="list-disc pl-6">
          {section.presentation.tips.map((tip) => <li key={tip}>{tip}</li>)}
        </ul>
      </div>
    </section>
  )
}

function renderSection(section: Section, key: string) {
  if ("paragraphs" in section) return <Reading key={key} {...section} />
  if ("words" in section) return <Vocabulary key={key} vocabulary={section} />
  if ("passage" in section) return <Listening key={key} listening={section} />
  if ("questions" in section) return <QuestionsComponent key={key} questions={section} />
  if ("structure" in section) return <Grammar key={key} {...section} />
  if ("presentation" in section) return <ProjectSection key={key} section={section} />
  return null
}

export function Unit() {
  const { unitid } = useParams()
  const [remoteUnit, setRemoteUnit] = useState<UnitData>()
  const [loadedUnitId, setLoadedUnitId] = useState<string>()
  const [loadError, setLoadError] = useState<{ id: string, message: string }>()
  const localUnit = localUnits.find((item) => item.id === unitid)
  const unit = remoteUnit?.id === unitid ? remoteUnit : localUnit
  const loading = Boolean(supabase && unitid && loadedUnitId !== unitid)

  useEffect(() => {
    if (!supabase || !unitid) return

    let active = true
    loadCurriculumUnit(unitid)
      .then((loadedUnit) => {
        if (active && loadedUnit) setRemoteUnit(loadedUnit)
        if (active) setLoadedUnitId(unitid)
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError({
            id: unitid,
            message: error instanceof Error ? error.message : String(error),
          })
          setLoadedUnitId(unitid)
        }
      })

    return () => {
      active = false
    }
  }, [unitid])

  if (!unit) {
    return (
      <main className="min-h-screen p-8">
        <h1 className="text-2xl font-bold">{loading ? "Loading unit..." : "Unit not found"}</h1>
        {!loading && <p className="mt-2">The requested unit does not exist.</p>}
        <Link className="mt-4 inline-block text-sky-700 underline" to="/curriculum">
          Back to curriculum
        </Link>
      </main>
    )
  }

  return (
    <main className="min-h-screen py-4">
      <div className="w-full px-8 sm:px-12 lg:px-16">
        <Link className="text-sky-700 underline" to="/curriculum">
          Back to curriculum
        </Link>
        {loadError?.id === unit.id && (
          <p role="alert" className="mt-4 rounded border border-amber-300 bg-amber-50 p-4">
            Could not check for curriculum updates: {loadError.message}. Showing the bundled unit.
          </p>
        )}
        <h1 className="mt-4 text-3xl font-bold">{unit.name}</h1>
        <p className="text-gray-600">{unit.lessons.length} lessons</p>
        {unit.lessons.map((lesson, index) => (
          <section key={lesson.id} className="mt-8">
            <h2 className="border-b border-sky-300 pb-2 text-2xl font-semibold">
              Lesson {index + 1}
            </h2>
            {lesson.page.map((section, sectionIndex) =>
              renderSection(section, `${lesson.id}-${sectionIndex}`),
            )}
          </section>
        ))}
      </div>
    </main>
  )
}
