import { type ReadingProps } from "../../types/reading";

export function Reading(props: ReadingProps) {
  const { title, instruction, paragraphs, author } = props
  return (
    <div className="h-fit p-4 my-6 rounded-sm bg-sky-100 flex flex-col border-2 border-blue-300">
      <h2 className="text-xl font-bold">Reading</h2>
      <div className="text-lg mb-2">{instruction}</div>
      <div className="flex flex-col place-items-center">
        <h1 className="text-xl font-bold text-center">{title}</h1>
        <h2 className="text-lg italic text-center mb-2">{author}</h2>
      </div>
      {paragraphs.map(p => <div className="text-lg whitespace-pre-wrap">   {p}</div>)}
    </div>
  )
}