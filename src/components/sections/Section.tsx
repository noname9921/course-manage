import type { SectionProps } from "../../types/section";

export function Props(props: SectionProps) {
  const { section_name, title, description, instructions, content } = props
  return (
    <div className="h-fit p-4 my-6 rounded-sm bg-sky-100 flex flex-col border-2 border-blue-300">
      <h2 className="text-xl font-bold">{section_name}</h2>
      <div className="text-lg mb-2">{instructions}</div>
      <div className="flex flex-col justify-center items-center font-semibold text-lg">
        {title}
      </div>
      <div className="text-base flex flex-col justify-center items-center">
        {description}
      </div>
      {content}
    </div>
  )
}