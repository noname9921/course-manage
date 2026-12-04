import type { Unit } from "./types/curriculum"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string")
}

function isSection(value: unknown): boolean {
  if (!isRecord(value)) return false

  if ("paragraphs" in value) {
    return typeof value.title === "string"
      && typeof value.instruction === "string"
      && typeof value.author === "string"
      && typeof value.id === "string"
      && isStringArray(value.paragraphs)
  }

  if ("words" in value) {
    return typeof value.title === "string"
      && typeof value.description === "string"
      && Array.isArray(value.words)
      && value.words.every((word) => isRecord(word) && typeof word.en === "string")
  }

  if ("passage" in value) {
    return typeof value.title === "string"
      && typeof value.instruction === "string"
      && typeof value.passage === "string"
      && typeof value.speed === "number"
      && (value.gender === "male" || value.gender === "female")
      && typeof value.id === "string"
  }

  if ("questions" in value) {
    return typeof value.title === "string"
      && Array.isArray(value.questions)
      && value.questions.every((question) => {
        if (!isRecord(question)
          || typeof question.question !== "string"
          || typeof question.id !== "string") return false
        if (question.questionType === "mcq") {
          return isStringArray(question.choices) && question.choices.length === 4
        }
        return question.questionType === "short-answer" || question.questionType === "paragraph"
      })
  }

  if ("structure" in value) {
    return typeof value.title === "string"
      && typeof value.structure === "string"
      && (value.examples === undefined || isStringArray(value.examples))
  }

  if ("presentation" in value) {
    return typeof value.title === "string"
      && isRecord(value.presentation)
      && typeof value.presentation.goal === "string"
      && isStringArray(value.presentation.tips)
      && (value.planning === undefined
        || value.planning === null
        || (isRecord(value.planning)
          && typeof value.planning.goal === "string"
          && isStringArray(value.planning.steps)))
  }

  return false
}

export function isUnit(value: unknown): value is Unit {
  if (!isRecord(value)
    || typeof value.id !== "string"
    || !value.id.trim()
    || typeof value.name !== "string"
    || !value.name.trim()
    || typeof value.count !== "number"
    || !Number.isInteger(value.count)
    || value.count < 0
    || !Array.isArray(value.lessons)) return false

  return value.lessons.every((lesson) =>
    isRecord(lesson)
      && typeof lesson.id === "string"
      && Boolean(lesson.id.trim())
      && Array.isArray(lesson.page)
      && lesson.page.every(isSection),
  )
}
