import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router'
import { Nav } from './components/nav'
import { SmoothScroll } from './components/smooth-scroll'
import { Landing } from './pages/landing'

const CheckPage = lazy(() => import('./pages/check'))
const SharedPage = lazy(() => import('./pages/shared'))

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const lenis = window.__lenis
    const target = hash ? document.querySelector<HTMLElement>(hash) : null
    if (target) lenis ? lenis.scrollTo(target, { offset: -24 }) : target.scrollIntoView({ behavior: 'smooth' })
    else lenis ? lenis.scrollTo(0, { immediate: true }) : window.scrollTo(0, 0)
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
      <SmoothScroll />
      <ScrollToTop />
      <Nav />
      <Suspense fallback={<div className="min-h-svh" />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/check" element={<CheckPage />} />
          <Route path="/r/:token" element={<SharedPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
