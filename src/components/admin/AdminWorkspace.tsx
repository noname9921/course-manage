import { useState } from "react"
import { AdminCurriculum } from "./AdminCurriculum"
import { AdminHomework } from "./AdminHomework"
import { AdminMaterials } from "./AdminMaterials"
import { AdminSchedule } from "./AdminSchedule"

const sections = [
  { id: "curriculum", label: "Curriculum" },
  { id: "homework", label: "Homework" },
  { id: "materials", label: "Materials" },
  { id: "schedule", label: "Schedule" },
] as const

type AdminSection = typeof sections[number]["id"]

export function AdminWorkspace({ onSignOut }: { onSignOut: () => void }) {
  const [section, setSection] = useState<AdminSection>("curriculum")

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-gray-600">Changes are saved to Supabase.</p>
        <button onClick={onSignOut} className="rounded border border-sky-400 px-4 py-2">
          Sign out
        </button>
      </div>
      <nav aria-label="Admin sections" className="mb-6 flex flex-wrap gap-2 border-b border-sky-200">
        {sections.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-current={section === item.id ? "page" : undefined}
            onClick={() => setSection(item.id)}
            className={`border-b-2 px-4 py-3 font-semibold ${
              section === item.id
                ? "border-sky-700 text-sky-900"
                : "border-transparent text-gray-600 hover:text-sky-800"
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
      {section === "curriculum" && <AdminCurriculum />}
      {section === "homework" && <AdminHomework />}
      {section === "materials" && <AdminMaterials />}
      {section === "schedule" && <AdminSchedule />}
    </section>
  )
}
