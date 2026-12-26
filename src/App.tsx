// src/app/App.tsx
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { NotFoundPage } from './pages/not-found/NotFoundPage'
import { AboutPage } from './pages/about/AboutPage'
import { SuppliesPage } from './pages/about/SuppliesPage'
import { CatalogPage } from './pages/catalog/ui/CatalogPage'
import { R65Page } from './pages/catalog/ui/R65Page'
import { R65_PATH } from './shared/lib/r65-offers'
import { PriceListPage } from './pages/price-list/PriceListPage'
import { ContactsPage } from './pages/contacts/ContactsPage'
import { DeliveryPage } from './pages/delivery/DeliveryPage'
import { ServicesPage } from './pages/services/ServicesPage'
import { ProductionPage } from './pages/production/ProductionPage'
import { productionPath } from './entities/production/directions'
import { CartPage } from './pages/cart/CartPage'
import { AdminLoginPage } from './entities/auth'
import { ProtectedRoute } from './shared/ui/ProtectedRoute'
import { ProductPage } from './pages/catalog'
import { ToastContainer } from 'react-toastify'
import { AdminPage } from './pages/admin'
import { HomePage } from './pages/home/HomePage'
import { PrivacyPage } from './pages/privacy/PrivacyPage'
import { DrawingsPage, DrawingPage } from './pages/drawings/DrawingsPage'
import { GuidesPage, GuidePage } from './pages/drawings/GuidesPage'
import { FasteningAtlas } from './features/fastenings/FasteningAtlas'
import { ComparisonPage } from './pages/drawings/ComparisonPage'
import { CalculatorPage } from './pages/calculator/CalculatorPage'
import { FaqPage } from './pages/faq/FaqPage'
import { ArticlesPage } from './pages/stati/ArticlesPage'
import { NewsArchive, NewsPage } from './pages/news/NewsPage'
import { ArticlePage } from './pages/stati/ArticlePage'
import { NormativListPage } from './pages/normativ/NormativListPage'
import { NormativPage } from './pages/normativ/NormativPage'
import { CookieConsentBanner } from './widgets/cookie-consent/CookieConsentBanner'
import { usePageData } from './shared/seo/page-context'
import { legacyCatalogRedirect } from './shared/seo/route-data'
import { ChatLauncher } from './features/chat/ChatLauncher'

// Раздела или категории из адреса нет в базе — сервер ответил 404: показываем «Страница не найдена», а не весь каталог.
// Старый адрес /catalog?category=… внутри приложения переводим на ЧПУ так же, как сервер (301).
function CatalogRoute() {
  const { pathname, search } = useLocation()
  const status = usePageData().status
  const legacy = legacyCatalogRedirect(pathname, new URLSearchParams(search))
  if (legacy) return <Navigate to={legacy} replace />
  return status === 404 ? <NotFoundPage /> : <CatalogPage />
}

export function App() {
  return (
    <>
      <ToastContainer
        position="top-right"
        autoClose={4000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />

      <CookieConsentBanner />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogRoute />} />
        <Route path={R65_PATH} element={<R65Page />} />
        <Route path="/prays" element={<PriceListPage />} />
        <Route path="/catalog/:categorySlug" element={<CatalogRoute />} />
        <Route path="/catalog/:categorySlug/:subcategorySlug" element={<CatalogRoute />} />
        <Route
          path="/catalog/:categorySlug/:subcategorySlug/product/:productSlug"
          element={<ProductPage />}
        />
        <Route path="/catalog/:categorySlug/product/:productSlug" element={<ProductPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path={productionPath + '/:direction?'} element={<ProductionPage />} />
        <Route path="/services/:slug" element={<ServicesPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/postavki" element={<SuppliesPage />} />
        <Route path="/contacts" element={<ContactsPage />} />
        <Route path="/delivery" element={<DeliveryPage />} />
        <Route path="/atlas" element={<FasteningAtlas />} />
        <Route path="/atlas/:type" element={<FasteningAtlas />} />
        <Route path="/chertezhi" element={<DrawingsPage />} />
        <Route path="/chertezhi/krepleniya" element={<GuidesPage />} />
        <Route path="/chertezhi/krepleniya/:profile" element={<GuidePage />} />
        <Route path="/chertezhi/sravnenie" element={<ComparisonPage />} />
        <Route path="/chertezhi/:slug" element={<DrawingPage />} />
        <Route path="/calculator" element={<CalculatorPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/stati" element={<ArticlesPage />} />
        <Route path="/novosti" element={<NewsArchive />} />
        <Route path="/novosti/:slug" element={<NewsPage />} />
        <Route path="/stati/:slug" element={<ArticlePage />} />
        <Route path="/normativ" element={<NormativListPage />} />
        <Route path="/normativ/:slug" element={<NormativPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />

        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin/*"
          element={
            <ProtectedRoute>
              <AdminPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <ChatLauncher />
    </>
  )
}

export default App
