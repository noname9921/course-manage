import { useState, useEffect, useCallback } from 'react'

export function useAnswer(storageKey: string) {
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) ?? "")
    } catch {
      return {}
    }
  })

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(answers))
      } catch { }
    }, 300)
    return () => clearTimeout(t)
  }, [storageKey, answers])

  const setAnswer = useCallback((id: string, answer: string) => setAnswers(prev => ({ ...prev, [id]: answer })), [])

  return [answers, setAnswer] as const
}