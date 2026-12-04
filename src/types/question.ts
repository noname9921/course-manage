export interface BaseQuestion {
  question: string,
  vn?: string,
  id: string
}

export interface McqQuestion extends BaseQuestion {
  questionType: "mcq",
  choices: string[],
  shuffle?: boolean
}

export interface ShortAnsQuestion extends BaseQuestion {
  questionType: "short-answer",
  min?: number,
  max?: number
}

export interface ParagraphQuestion extends BaseQuestion {
  questionType: "paragraph",
  min?: number,
  max?: number
}

export type Question = McqQuestion | ShortAnsQuestion | ParagraphQuestion
export interface Questions {
  questions: Question[],
  title: string
}
export interface QuestionsProps {
  questions: Questions
}