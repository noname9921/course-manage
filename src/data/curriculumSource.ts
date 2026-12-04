import type { Unit } from "./types/curriculum"
import { isUnit } from "./unitValidation"
import { supabase } from "../lib/supabase"

export const localUnits = Object.values(
  import.meta.glob<Unit>("./units/unit_*.json", {
    eager: true,
    import: "default",
  }),
)

export async function loadCurriculumUnits(): Promise<Unit[]> {
  if (!supabase) return localUnits

  const { data, error } = await supabase
    .from("curriculum_units")
    .select("id, content")

  if (error) throw new Error(error.message)

  const unitsById = new Map(localUnits.map((unit) => [unit.id, unit]))
  for (const row of data) {
    if (!isUnit(row.content)) {
      throw new Error(`Curriculum data for ${row.id} is invalid.`)
    }
    unitsById.set(row.id, row.content)
  }

  return [...unitsById.values()].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
}

export async function loadCurriculumUnit(id: string): Promise<Unit | undefined> {
  if (supabase) {
    const { data, error } = await supabase
      .from("curriculum_units")
      .select("content")
      .eq("id", id)
      .maybeSingle()

    if (error) throw new Error(error.message)
    if (data) {
      if (!isUnit(data.content)) {
        throw new Error(`Curriculum data for ${id} is invalid.`)
      }
      return data.content
    }
  }

  return localUnits.find((unit) => unit.id === id)
}
