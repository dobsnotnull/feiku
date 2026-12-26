import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router'
import { Nav } from './components/nav'
import { Landing } from './pages/landing'

const CheckPage = lazy(() => import('./pages/check'))

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' })
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center px-6 text-center">
      <div>
        <p className="label-tactical">404</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">This page is… フェイク.</h1>
        <Link to="/" className="mt-6 inline-block text-sm text-crimson underline-offset-4 hover:underline">
          Back home
        </Link>
      </div>
    </main>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Nav />
      <Suspense fallback={<div className="min-h-svh" />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/check" element={<CheckPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
