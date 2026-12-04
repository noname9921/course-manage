import { type QuestionsProps, type Question } from "../../types/question";
import { useCallback, useState } from "react";
import { useAnswer } from "../../hooks/useAnswer";

const letterMap = ["A", "B", "C", "D"]

import type { ShortAnsQuestion, ParagraphQuestion } from "../../types/question"

function getRows(min?: number, max?: number): number {
  const target = max ?? min
  if (target === undefined) return 6
  const CHARS_PER_LINE = 60
  return Math.min(6, Math.max(3, Math.ceil(target / CHARS_PER_LINE)))
}

function ShortAnswer({ q, value, onChange }: { q: ShortAnsQuestion, value: string, onChange: (v: string) => void }) {
  const tooShort = !!q.min && value.length < q.min
  const atMax = !!q.max && value.length === q.max
  return (
    <div onClick={e => e.stopPropagation()} className="flex flex-col">
      <div className="italic m-2 ml-1 text-sm">{`Minimum characters: ${q.min ?? "No limit"}. Maximum characters: ${q.max ?? "No limit"}`}</div>
      <input
        type="text"
        name={q.id}
        maxLength={q.max}
        value={value}
        onChange={e => onChange(e.target.value)}
        className="bg-white p-2 pl-3 text-base m-1 flex-1 border border-sky-300 focus:outline-none focus:border-sky-500 focus:border-2 rounded-md"
      />
      <div className={"grid transition-[grid-template-rows] " + (tooShort ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden min-h-0">
          <div className="text-red-500 text-base">Your answer is shorter than the required minimum!</div>
        </div>
      </div>
      <div className={"grid transition-[grid-template-rows] " + (atMax ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden min-h-0">
          <div className="text-red-500 text-lg">Your answer has reached the maximum limit!</div>
        </div>
      </div>
      <div className="text-sm text-gray-600">Character count: {value.length}</div>
    </div>
  )
}

function Paragraph({ q, value, onChange }: { q: ParagraphQuestion, value: string, onChange: (v: string) => void }) {
  const tooShort = !!q.min && value.length < q.min
  const atMax = !!q.max && value.length === q.max
  return (
    <div onClick={e => e.stopPropagation()} className="flex flex-col">
      <div className="italic m-2 ml-1 text-base">{`Minimum characters: ${q.min ?? "No limit"}. Maximum characters: ${q.max ?? "No limit"}`}</div>
      <textarea
        name={q.id}
        maxLength={q.max}
        value={value}
        onChange={e => onChange(e.target.value)}
        rows={getRows(q.min, q.max)}
        className="bg-white p-3 pl-3 text-lg m-1 flex-1 resize-y border border-sky-300 focus:outline-none focus:border-sky-500 focus:border-2 rounded-md"
      />
      <div className={"grid transition-[grid-template-rows] " + (tooShort ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden min-h-0">
          <div className="text-red-500 text-lg">Your answer is shorter than the required minimum!</div>
        </div>
      </div>
      <div className={"grid transition-[grid-template-rows] " + (atMax ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden min-h-0">
          <div className="text-red-500 text-lg">Your answer has reached the maximum limit!</div>
        </div>
      </div>
      <div className="text-sm text-gray-600">Character count: {value.length}</div>
    </div>
  )
}

export function QuestionsComponent(props: QuestionsProps) {
  const { questions } = props
  const [expanded, setExpanded] = useState<string[]>([])
  const [answers, setAnswer] = useAnswer(`quiz-answers:${questions.title}`)
  const toggleExpanded = useCallback((id: string) => setExpanded(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]), [])

  function renderAnswer(q: Question) {
    switch (q.questionType) {
      case "mcq":
        return (
          <div className="flex flex-col text-lg" onClick={e => e.stopPropagation()}>
            {q.choices.map((c, idx) => (
              <label
                key={idx}
                className="m-2 p-3 h-fit cursor-pointer rounded-sm bg-white border border-sky-300 transition-all duration-200
                           hover:bg-sky-100
                           has-checked:bg-blue-100 has-checked:ring-2 has-checked:ring-blue-400
                           has-focus-visible:ring-2 has-focus-visible:ring-blue-600"
              >
                <input
                  type="radio"
                  name={`q-${q.id}`}
                  value={idx}
                  checked={answers[q.id] === c}
                  onChange={() => setAnswer(q.id, c)}
                  className="sr-only"
                />
                <b>{letterMap[idx]}.</b> {c}
              </label>
            ))}
          </div>
        )
      case "short-answer":
        return <ShortAnswer q={q} value={answers[q.id] ?? ""} onChange={v => setAnswer(q.id, v)} />
      case "paragraph":
        return <Paragraph q={q} value={answers[q.id] ?? ""} onChange={v => setAnswer(q.id, v)} />
    }
  }
  return (
    <div className="h-fit my-6 p-4 flex flex-col bg-sky-100 border-2 border-blue-300 rounded-sm">
      <h2 className="text-xl font-bold">{questions.title}</h2>
      {
        questions.questions.map((q, idx) => {
          const open = expanded.includes(q.id)
          return <div className="text-xl whitespace-pre-wrap bg-white border border-sky-300 m-2 p-4 rounded-sm h-fit" key={q.id} onClick={() => toggleExpanded(q.id)}>
            <b className="whitespace-pre-wrap text-lg">Question {idx + 1}. </b>
            <span className="text-lg">{q.question}</span>
            <div className={"grid transition-[grid-template-rows] " + (open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
              <div className="overflow-hidden min-h-0">
                {q.vn && <span className="text-lg empty:hidden" lang="vi">Tiếng Việt: {q.vn}</span>}
                {renderAnswer(q)}
              </div>
            </div>
          </div>
        })}
    </div >
  )
}