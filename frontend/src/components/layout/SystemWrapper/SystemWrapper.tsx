import { lazy, Suspense, useRef, useState, type ComponentType } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import Menu, { type PageKey } from '../Menu'
import ThemeToggle from '../ThemeToggle'
const About = lazy(() => import('../../pages/About'))
const Projects = lazy(() => import('../../pages/Projects'))
const DailyAssistant = lazy(() => import('../../pages/DailyAssistant'))
const Articles = lazy(() => import('../../pages/Articles'))
const Contact = lazy(() => import('../../pages/Contact'))

const PAGES: Record<PageKey, ComponentType> = {
  about: About,
  projects: Projects,
  'daily-assistant': DailyAssistant,
  articles: Articles,
  contact: Contact,
}

interface Origin {
  x: number
  y: number
}

const CENTERED_ORIGIN: Origin = { x: 0, y: 0 }

function SystemWrapper() {
  const [currentPage, setCurrentPage] = useState<PageKey>('about')
  const [origin, setOrigin] = useState<Origin>(CENTERED_ORIGIN)
  const contentRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const ActivePage = PAGES[currentPage]

  function handlePageChange(page: PageKey, buttonRect?: DOMRect) {
    const contentRect = contentRef.current?.getBoundingClientRect()

    if (buttonRect && contentRect) {
      setOrigin({
        x: buttonRect.left + buttonRect.width / 2 - (contentRect.left + contentRect.width / 2),
        y: buttonRect.top + buttonRect.height / 2 - (contentRect.top + contentRect.height / 2),
      })
    }

    setCurrentPage(page)
  }

  return (
    <div className="min-h-screen w-full">
      <AmbientField paused={reduceMotion} />
      <Menu currentPage={currentPage} onPageChange={handlePageChange} />

      <div className="fixed right-2 top-3 z-30 sm:right-4 sm:top-4 md:right-6 md:top-6">
        <ThemeToggle />
      </div>

      <main className="flex justify-center px-3 pb-8 pt-28 sm:px-6 sm:pb-16 sm:pt-36 md:px-12 md:pt-44">
        <div ref={contentRef} className="w-full max-w-5xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage}
              initial={reduceMotion ? false : { scale: 0.55, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={reduceMotion ? undefined : { scale: 0.92, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 26 }}
              style={{
                transformOrigin: `calc(50% + ${origin.x}px) calc(50% + ${origin.y}px)`,
              }}
              className="glass-panel rounded-lg border border-[var(--border)] bg-[var(--content-bg)] p-5 sm:p-8 md:p-10"
            >
              <Suspense fallback={<p role="status">Loading…</p>}>
                <ActivePage />
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  )
}

function AmbientField({ paused }: { paused: boolean | null }) {
  if (paused) return null

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <motion.div
        className="absolute -left-[10%] top-[8%] h-[42vw] w-[42vw] rounded-full bg-[var(--accent)] opacity-[0.08] blur-3xl"
        animate={{ x: [0, 48, 0], y: [0, 28, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -right-[8%] bottom-[6%] h-[36vw] w-[36vw] rounded-full bg-[var(--accent-2)] opacity-[0.07] blur-3xl"
        animate={{ x: [0, -36, 0], y: [0, -24, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  )
}

export default SystemWrapper
