import { Header } from './header/ui/Header'
import { Footer } from './footer/Footer'

// bottomBar — закреплённая внизу экрана панель страницы; идёт после подвала, чтобы её отступ
// приходился на самый низ страницы.
export function Layout({ children, bottomBar, onOpenFeedback }: {
  children: React.ReactNode
  bottomBar?: React.ReactNode
  onOpenFeedback?: () => void
}) {
  return (
    <div className="site-shell flex min-h-dvh flex-col">
      <Header />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer onOpenFeedback={onOpenFeedback} />
      {bottomBar}
    </div>
  )
}
