import { useState } from "react"

type SectionKind = "reading" | "vocabulary" | "grammar" | "listening" | "questions" | "project"

const sectionKinds: { value: SectionKind, label: string }[] = [
  { value: "reading", label: "Reading" },
  { value: "vocabulary", label: "Vocabulary" },
  { value: "grammar", label: "Grammar" },
  { value: "listening", label: "Listening" },
  { value: "questions", label: "Questions" },
  { value: "project", label: "Project" },
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function makeSection(kind: SectionKind): Record<string, unknown> {
  const suffix = crypto.randomUUID()
  switch (kind) {
    case "reading":
      return { title: "New reading", instruction: "", author: "Original", paragraphs: [""], id: `reading_${suffix}` }
    case "vocabulary":
      return {
        title: "New vocabulary",
        instruction: "",
        description: "",
        words: [{ en: "", vi: "", meaning_en: "", meaning_vn: "" }],
      }
    case "grammar":
      return {
        title: "New grammar",
        instruction: "",
        description: "",
        structure: "",
        examples: [""],
        other_structure: [],
      }
    case "listening":
      return {
        title: "New listening",
        instruction: "",
        passage: "",
        speed: 0.8,
        gender: "female",
        id: `listening_${suffix}`,
      }
    case "questions":
      return {
        title: "New questions",
        questions: [{
          questionType: "short-answer",
          question: "",
          vn: "",
          id: `short-answer_${suffix}`,
        }],
      }
    case "project":
      return {
        title: "New project",
        instruction: "",
        vn: "",
        planning: null,
        presentation: { goal: "", tips: [""] },
        id: `project_${suffix}`,
      }
  }
}

function cloneValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cloneValue)
  if (isRecord(value)) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, cloneValue(item)]))
  }
  return value
}

function newArrayItem(label: string, values: unknown[]): unknown {
  const suffix = crypto.randomUUID()
  if (label === "lessons") return { id: `lesson_${suffix}`, page: [] }
  if (label === "words") return { en: "", vi: "", meaning_en: "", meaning_vn: "" }
  if (label === "questions") {
    return { questionType: "short-answer", question: "", vn: "", id: `short-answer_${suffix}` }
  }
  if (label === "other_structure") return { structure: "", examples: "" }
  if (values.length > 0) {
    if (typeof values[0] === "string") return ""
    if (typeof values[0] === "number") return 0
    return cloneValue(values[0])
  }
  return ""
}

function inputClass() {
  return "w-full rounded border border-sky-300 bg-white p-2"
}

export function JsonValueEditor({
  label,
  value,
  onChange,
}: {
  label: string
  value: unknown
  onChange: (value: unknown) => void
}) {
  const [sectionKind, setSectionKind] = useState<SectionKind>("reading")

  if (Array.isArray(value)) {
    const values: unknown[] = value
    return (
      <fieldset className="space-y-3 rounded border border-sky-200 p-3">
        <legend className="px-1 font-semibold">{label.replaceAll("_", " ")}</legend>
        {values.map((item, index) => (
          <div key={`${label}-${index}`} className="rounded bg-white/70 p-2">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-sm font-medium">
                {label === "page" ? "Section" : label === "lessons" ? "Lesson" : `${label.replaceAll("_", " ")} ${index + 1}`}
              </span>
              <button
                type="button"
                onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}
                className="text-sm text-red-700 underline"
              >
                Remove
              </button>
            </div>
            <JsonValueEditor
              label={label === "page" ? "Section details" : label === "lessons" ? "Lesson details" : label}
              value={item}
              onChange={(nextItem) => onChange(values.map((oldItem, itemIndex) => itemIndex === index ? nextItem : oldItem))}
            />
          </div>
        ))}
        {label === "page" ? (
          <div className="flex flex-wrap gap-2">
            <select
              value={sectionKind}
              onChange={(event) => {
                const nextKind = sectionKinds.find((kind) => kind.value === event.target.value)
                if (nextKind) setSectionKind(nextKind.value)
              }}
              className="rounded border border-sky-300 bg-white p-2"
            >
              {sectionKinds.map((kind) => <option key={kind.value} value={kind.value}>{kind.label}</option>)}
            </select>
            <button type="button" onClick={() => onChange([...values, makeSection(sectionKind)])} className="rounded border border-sky-400 px-3 py-2">
              Add section
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => onChange([...values, newArrayItem(label, values)])} className="rounded border border-sky-400 px-3 py-2">
            Add {label === "lessons" ? "lesson" : label === "questions" ? "question" : "item"}
          </button>
        )}
      </fieldset>
    )
  }

  if (isRecord(value)) {
    return (
      <fieldset className="grid gap-3 rounded border border-sky-200 p-3">
        <legend className="px-1 font-semibold">{label.replaceAll("_", " ")}</legend>
        {Object.entries(value).map(([key, child]) => (
          <JsonValueEditor
            key={key}
            label={key}
            value={child}
            onChange={(nextChild) => {
              const nextValue = { ...value, [key]: nextChild }
              if (key === "questionType") {
                if (nextChild === "mcq" && !Array.isArray(nextValue.choices)) {
                  nextValue.choices = ["", "", "", ""]
                } else if (nextChild !== "mcq") {
                  delete nextValue.choices
                }
              }
              onChange(nextValue)
            }}
          />
        ))}
        {"structure" in value && !("other_structure" in value) && (
          <button
            type="button"
            onClick={() => onChange({ ...value, other_structure: [] })}
            className="justify-self-start rounded border border-sky-400 px-3 py-2"
          >
            Add additional grammar structures
          </button>
        )}
        {"presentation" in value && !("planning" in value) && (
          <button
            type="button"
            onClick={() => onChange({ ...value, planning: null })}
            className="justify-self-start rounded border border-sky-400 px-3 py-2"
          >
            Add planning section
          </button>
        )}
      </fieldset>
    )
  }

  if (value === null) {
    return (
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm">{label.replaceAll("_", " ")}: not set</span>
        {label === "planning" && (
          <button type="button" onClick={() => onChange({ goal: "", steps: [""] })} className="text-sm text-sky-800 underline">
            Add planning details
          </button>
        )}
      </div>
    )
  }

  if (typeof value === "boolean") {
    return (
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} />
        <span>{label.replaceAll("_", " ")}</span>
      </label>
    )
  }

  if (typeof value === "number") {
    return (
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{label.replaceAll("_", " ")}</span>
        <input
          type="number"
          value={value}
          readOnly={label === "count"}
          onChange={(event) => onChange(event.target.valueAsNumber || 0)}
          className={`${inputClass()} ${label === "count" ? "bg-gray-100" : ""}`}
        />
        {label === "count" && <span className="text-xs text-gray-500">Calculated from lessons.</span>}
      </label>
    )
  }

  if (typeof value === "string") {
    if (label === "id") {
      return (
        <p className="text-sm text-gray-600">
          ID: <code>{value}</code> (fixed)
        </p>
      )
    }
    if (label === "questionType") {
      return (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Question type</span>
          <select value={value} onChange={(event) => onChange(event.target.value)} className={inputClass()}>
            <option value="mcq">Multiple choice</option>
            <option value="short-answer">Short answer</option>
            <option value="paragraph">Paragraph</option>
          </select>
        </label>
      )
    }
    if (label === "gender") {
      return (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Voice</span>
          <select value={value} onChange={(event) => onChange(event.target.value)} className={inputClass()}>
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
        </label>
      )
    }

    const longText = value.length > 100
      || ["description", "instruction", "passage", "structure", "goal", "vn"].includes(label)
      || label.startsWith("paragraphs")

    return (
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{label.replaceAll("_", " ")}</span>
        {longText ? (
          <textarea rows={3} value={value} onChange={(event) => onChange(event.target.value)} className={inputClass()} />
        ) : (
          <input value={value} onChange={(event) => onChange(event.target.value)} className={inputClass()} />
        )}
      </label>
    )
  }

  return <p className="text-sm text-red-700">Unsupported value for {label}.</p>
}
