export interface Grammar {
  title: string,
  structure: string,
  examples?: string[],
  instruction?: string,
  description: string,
  other_structure?: {
    structure: string,
    examples: string
  }[],
}