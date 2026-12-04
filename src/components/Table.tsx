import type React from "react"

export function Rows(props: {
  style?: string,
  content: React.ReactNode[],
  header?: boolean,
  lang: string[]
}) {
  const { style, content, header, lang } = props
  return (
    <div className={(style ?? "grid grid-cols-[1fr_1fr_2fr_2fr] p-1 [&>*:last-child]:border-r-0!") + ((header ?? false) ? " font-semibold text-lg" : "")}>
      {content.map((c, i) => <div key={i} lang={lang[i % (lang?.length ?? 1)]}>{c}</div>)}
    </div>
  )
}

export function Table(props: {
  style1?: string,
  style2?: string,
  gridstyle?: string,
  lang?: string[],
  content: React.ReactNode[][],
  header: React.ReactNode[]
}) {
  const { gridstyle, content, lang, header } = props
  return (
    <div className="divide-y-2 divide-sky-900 w-full h-fit">
      <Rows content={header} header lang={["en"]} style={"grid p-1 border-b border-sky-900 divide-sky-900 " + (gridstyle ?? " grid-cols-[1fr_1fr_2fr_2fr]")} />
      <div className="w-full h-full [&>*:nth-child(even)]:bg-sky-150 [&>*:nth-child(odd)]:bg-sky-100 [&>*:last-child]:rounded-b-sm">
        {content.map(row => <Rows content={row} lang={lang ?? ["en", "vi"]} style={"hover:bg-white! transition-colors duration-200 grid text-base [&>*]:p-1 [&>*]:px-2 [&>*]:border-r [&>*]:border-sky-900 [&>*:last-child]:border-r-0 " + (gridstyle ?? "grid-cols-[1fr_1fr_2fr_2fr]")} />)}
      </div>
    </div>
  )
}