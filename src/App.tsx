import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { SiteLayout } from './components/SiteLayout'
import { Home } from './pages/Home'
import { About, NotFound } from './pages/RoutePages'
import { Loading } from './components/ui/Feedback'

const Editor = lazy(() => import('./pages/Editor'))

const Showcase = import.meta.env.DEV
  ? lazy(() => import('./dev/Showcase'))
  : null

export default function App() {
  return (
    <Routes>
      {Showcase && (
        <Route
          path="/design-system"
          element={
            <Suspense fallback={null}>
              <Showcase />
            </Suspense>
          }
        />
      )}
      <Route
        path="editor"
        element={
          <Suspense
            fallback={
              <div className="grid min-h-dvh place-items-center">
                <Loading label="Opening editor…" />
              </div>
            }
          >
            <Editor />
          </Suspense>
        }
      />
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
