import type { VocabularyProps } from "../../types/vocabulary";
import { Table } from "../Table";

export function Vocabulary(props: VocabularyProps) {
  const { title, instruction, description, words } = props.vocabulary

  const content = words.map(w => [w.en ?? "", w.vi ?? "", w.meaning_en ?? "", w.meaning_vn ?? ""])

  return (
    <div className="h-fit p-4 my-6 rounded-sm bg-sky-100 border-2 border-sky-300 flex flex-col">
      <h2 className="text-xl font-bold">Vocabulary</h2>
      <div className="text-lg mb-2 empty:hidden">{instruction}</div>
      <div className="flex flex-col justify-center items-center font-semibold text-lg">
        {title}
      </div>
      <div className="text-base flex flex-col justify-center items-center">
        {description}
      </div>
      <div className="divide-y divide-gray-300">
        <Table content={content} header={["Words", "Translations", "Meaning", "Vietnamese Meaning"]}></Table>
      </div>
    </div>
  )
}