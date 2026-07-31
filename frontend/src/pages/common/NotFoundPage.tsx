import { Link } from 'react-router-dom'
import { routePaths } from '../../routes/routePaths'

export const NotFoundPage = () => (
  <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-950">
    <section className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm">
      <p className="text-sm font-semibold text-cyan-700">404</p>
      <h1 className="mt-2 text-2xl font-semibold">Page not found</h1>
      <Link className="mt-5 inline-flex text-sm font-semibold text-cyan-700" to={routePaths.dashboard}>
        Return to dashboard
      </Link>
    </section>
  </main>
)
