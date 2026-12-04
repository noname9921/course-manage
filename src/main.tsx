import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { preload } from './helper/tts.ts'
import { Curriculum } from './pages/Curriculum.tsx'
import { Unit } from './pages/Unit.tsx'
import { Homework } from './pages/Homework.tsx'
import { Schedule } from './pages/Schedule.tsx'
import { Materials } from './pages/Materials.tsx'
import { Admin } from './pages/Admin.tsx'

preload().catch(console.error)

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
  },
  {
    path: '/curriculum',
    element: <Curriculum />
  },
  {
    path: '/unit/:unitid',
    element: <Unit />
  },
  {
    path: '/homework',
    element: <Homework />
  },
  {
    path: '/schedule',
    element: <Schedule />
  },
  {
    path: '/material',
    element: <Materials />
  },
  {
    path: '/admin',
    element: <Admin />
  },
], { basename: import.meta.env.BASE_URL })

createRoot(document.getElementById('root')!).render(
  <RouterProvider router={router} />
)
