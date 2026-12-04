import { Link } from "react-router"

const links = [
  { text: "Home", to: "/" },
  { text: "Curriculum", to: "/curriculum" },
  { text: "Homework", to: "/homework" },
  { text: "Schedule", to: "/schedule" },
  { text: "Material", to: "/material" },
  { text: "Admin", to: "/admin" },
]

export function Navigation() {
  return (
    <nav className="grid min-h-24 grid-cols-3 items-center gap-y-3 border border-sky-300 bg-sky-100 px-2 py-4 sm:grid-cols-6 sm:gap-y-0 sm:px-4">
      {links.map(({ text, to }) => (
        <Link
          key={text}
          to={to}
          className="relative justify-self-center pb-2 text-center text-xs font-semibold uppercase tracking-[1px] text-sky-900 transition-colors duration-300 hover:text-sky-600 after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:origin-left after:scale-x-0 after:bg-sky-600 after:transition-transform after:duration-300 hover:after:scale-x-100 sm:text-sm sm:tracking-[2px] lg:text-xl"
        >
          {text}
        </Link>
      ))}
    </nav>
  )
}
