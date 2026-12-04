import { useEffect, useState, type FormEvent } from "react"
import type { Session } from "@supabase/supabase-js"
import { Navigation } from "../components/Navigation"
import { AdminWorkspace } from "../components/admin/AdminWorkspace"
import { supabase } from "../lib/supabase"

export function Admin() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(supabase !== null)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  useEffect(() => {
    const client = supabase
    if (!client) return

    let active = true
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        setSession(nextSession)
        setLoading(false)
      }
    })

    client.auth.getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return
        if (sessionError) setError(sessionError.message)
        setSession(data.session)
        setLoading(false)
      })
      .catch((sessionError: unknown) => {
        if (active) {
          setError(sessionError instanceof Error ? sessionError.message : String(sessionError))
          setLoading(false)
        }
      })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return

    setBusy(true)
    setError(undefined)
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
      if (signInError) setError(signInError.message)
      else setPassword("")
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : String(signInError))
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    const client = supabase
    if (!client) return

    try {
      const { error: signOutError } = await client.auth.signOut()
      if (signOutError) setError(signOutError.message)
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : String(signOutError))
    }
  }

  const isAdmin = session?.user.app_metadata.role === "admin"

  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="mb-6 text-3xl font-bold text-sky-950">Admin panel</h1>
        {!supabase && (
          <p role="alert" className="rounded border border-amber-300 bg-amber-50 p-4">
            Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
          </p>
        )}
        {loading && <p role="status">Checking your sign-in...</p>}
        {error && (
          <p role="alert" className="mb-5 rounded border border-red-300 bg-red-50 p-4">
            {error}
          </p>
        )}
        {supabase && !loading && !session && (
          <form onSubmit={signIn} className="max-w-md rounded-lg border border-sky-300 bg-sky-50 p-6">
            <h2 className="mb-4 text-xl font-semibold">Sign in</h2>
            <label className="mb-4 block">
              <span className="mb-1 block">Email</span>
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded border border-sky-300 bg-white p-2"
              />
            </label>
            <label className="mb-5 block">
              <span className="mb-1 block">Password</span>
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded border border-sky-300 bg-white p-2"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="rounded bg-sky-800 px-4 py-2 font-semibold text-white disabled:opacity-60"
            >
              {busy ? "Signing in..." : "Sign in"}
            </button>
            <p className="mt-4 text-sm text-gray-600">
              Admin access is granted to accounts with the protected Supabase app metadata role.
            </p>
          </form>
        )}
        {session && !isAdmin && (
          <section className="max-w-xl rounded-lg border border-red-300 bg-red-50 p-6">
            <h2 className="text-xl font-semibold">Admin access required</h2>
            <p className="my-3">This account is signed in but does not have the admin role.</p>
            <button onClick={signOut} className="rounded border border-red-400 px-4 py-2">
              Sign out
            </button>
          </section>
        )}
        {session && isAdmin && <AdminWorkspace onSignOut={signOut} />}
      </main>
    </div>
  )
}
