import { createClient } from "@supabase/supabase-js"
import type { Unit } from "../data/types/curriculum"

export type HomeworkAssignment = {
  id: string
  title: string
  description: string | null
  unit_id: string | null
  lesson_id: string | null
  due_date: string | null
  created_at: string
}

export type ScheduleEvent = {
  id: string
  title: string
  description: string | null
  starts_at: string
  ends_at: string | null
  location: string | null
  created_at: string
}

export type MaterialLink = {
  id: string
  title: string
  description: string | null
  url: string
  unit_id: string | null
  lesson_id: string | null
  created_at: string
}

export type CurriculumUnit = {
  id: string
  name: string
  count: number
  content: Unit
  updated_at: string
}

type HomeworkInsert = Omit<HomeworkAssignment, "id" | "created_at"> & {
  id?: string
  created_at?: string
}

type ScheduleEventInsert = Omit<ScheduleEvent, "id" | "created_at"> & {
  id?: string
  created_at?: string
}

type MaterialInsert = Omit<MaterialLink, "id" | "created_at"> & {
  id?: string
  created_at?: string
}

type CurriculumUnitInsert = Omit<CurriculumUnit, "updated_at"> & {
  updated_at?: string
}

export type Database = {
  public: {
    Tables: {
      homework_assignments: {
        Row: HomeworkAssignment
        Insert: HomeworkInsert
        Update: Partial<HomeworkInsert>
        Relationships: []
      }
      schedule_events: {
        Row: ScheduleEvent
        Insert: ScheduleEventInsert
        Update: Partial<ScheduleEventInsert>
        Relationships: []
      }
      course_materials: {
        Row: MaterialLink
        Insert: MaterialInsert
        Update: Partial<MaterialInsert>
        Relationships: []
      }
      curriculum_units: {
        Row: CurriculumUnit
        Insert: CurriculumUnitInsert
        Update: Partial<CurriculumUnitInsert>
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const supabase =
  supabaseUrl && supabaseKey
    ? createClient<Database>(supabaseUrl, supabaseKey)
    : null
