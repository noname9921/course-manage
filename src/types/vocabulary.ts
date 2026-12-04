export interface Word {
  en: string,
  vi?: string,
  meaning_en?: string,
  meaning_vn?: string
}

export interface Vocabulary {
  instruction?: string,
  title: string,
  description: string,
  words: Word[]
}

export interface VocabularyProps {
  vocabulary: Vocabulary
}