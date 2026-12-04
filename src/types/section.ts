type RN = React.ReactNode

export interface SectionProps {
  section_name: RN,
  instructions?: RN,
  title?: RN,
  description?: RN,
  content: RN
}