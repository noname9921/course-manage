import { type Section } from "./sectionsTypes"

export interface Lesson {
  id: string,
  page: Section[]
}

export interface Unit {
  name: string,
  id: string,
  count: number,
  lessons: Lesson[]
}

export type Units = Unit[]