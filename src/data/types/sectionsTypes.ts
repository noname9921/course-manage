import { type Grammar } from "../../types/grammar";
import { type Listening } from "../../types/listening";
import { type Questions } from "../../types/question";
import type { Vocabulary } from "../../types/vocabulary";
import type { ReadingProps } from "../../types/reading";
import type { SectionProps } from "../../types/section";

export interface Project {
  title: string,
  instruction?: string,
  vn?: string,
  planning?: {
    goal: string,
    steps: string[]
  } | null,
  presentation: {
    goal: string,
    tips: string[]
  }
}

export type Section = Grammar | Listening | Questions | Vocabulary | ReadingProps | Project | SectionProps