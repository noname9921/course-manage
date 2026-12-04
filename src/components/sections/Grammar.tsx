import { Fragment } from "react"
import type { Grammar } from "../../types/grammar"
import { Table } from "../Table"
function preprocessSubscript(s: string) {
  const transform = [
    {
      word: "V_ing",
      tsf: <span>V<sub>ing</sub></span>
    },
    {
      word: "V_inf",
      tsf: <span>V<sub>inf</sub></span>
    },
    {
      word: "V_pp",
      tsf: <span>V<sub>PP</sub></span>
    },
    {
      word: "V_ed",
      tsf: <span>V<sub>ed</sub></span>
    },
    {
      word: "V_pp",
      tsf: <span>V<sub>PP</sub></span>
    },
    {
      word: "V_to-be",
      tsf: <span>V<sub>to-be</sub></span>
    },
  ]
  const regex = new RegExp(`\\b(${transform.map(t => t.word).join('|')})\\b`)
  const tokens = s.split(regex).map((token, i) => {
    const entry = transform.find(t => t.word === token)
    return entry ? <Fragment key={i}>{entry.tsf}</Fragment> : token
  })
  return tokens
}

export function Grammar(props: Grammar) {
  const { title, structure, examples, other_structure, instruction, description } = props
  const other_structs = other_structure?.map(struct => ({ ...struct, structure: preprocessSubscript(struct.structure) }))
  return (
    <div className="h-fit w-full p-4 my-6 rounded-sm bg-sky-100 border-2 border-sky-300 flex flex-col">
      <h2 className="text-xl font-bold">Grammar</h2>
      <div className="text-lg mb-2 empty:hidden">{instruction}</div>
      <div className="flex flex-col place-items-center">
        <h2 className="text-lg font-semibold">{title}</h2>
        <div className="text-base">
          {description}
        </div>
        <div className="mt-4 border-[1.25px] border-blue-500 text-base p-[0.7rem]">{preprocessSubscript(structure)}</div>
        {
          examples &&
          <Table content={examples.map(e => [e])} header={["Examples"]} gridstyle="grid-cols-[1fr]" lang={["en"]} />
        }
        <div className="m-2"></div>
        {
          other_structs &&
          <Table content={other_structs.map(s => [s.structure, s.examples])} header={["Structure", "Examples"]} lang={["en", "en"]} gridstyle="grid-cols-[1fr_1fr]" />
        }
      </div>
    </div>
  )
}