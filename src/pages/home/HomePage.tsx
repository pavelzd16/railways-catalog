import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Layout } from '@/widgets/Layout'
import { PathShowcase } from '@/widgets/PathShowcase'
import { Hero } from '@/widgets/hero/ui/Hero'
import { CategoriesCarousel } from '@/widgets/categories-carousel/ui/CategoriesCarousel'
import { PopularProducts } from '@/widgets/popular-products/ui/PopularProducts'
import { MaterialsServices } from '@/widgets/materials-services/MaterialsServices'
import { CompanyInfo } from '@/widgets/company-info/CompanyInfo'
import { FastenersSection } from '@/widgets/fasteners-section/FastenersSection'
import { HomeContacts } from '@/widgets/home-contacts/HomeContacts'
import { TurnoutPhoto } from '@/widgets/turnout-photo/TurnoutPhoto'
import { HowWeWork } from '@/widgets/how-we-work'
import { ClientLogos } from '@/widgets/client-logos/ui/ClientLogos'
import { LeadForm, LeadFormFields, QUOTE_TITLE, QUOTE_DESCRIPTION } from '@/widgets/lead-form/LeadForm'
import { Dialog } from '@/shared/ui/Dialog'

export function HomePage() {
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const quoteFile = useRef<HTMLInputElement>(null)
  const openFeedback = () => setFeedbackOpen(true)

  return (
    <Layout onOpenFeedback={openFeedback}>
      <Hero onOpenFeedback={openFeedback} onAttach={() => {
        flushSync(openFeedback)
        quoteFile.current?.click()
      }} />
      <CategoriesCarousel />
      <PopularProducts />
      <PathShowcase />
      <MaterialsServices />
      <CompanyInfo />
      <HowWeWork />
      <ClientLogos />
      <FastenersSection />
      <HomeContacts />
      <TurnoutPhoto />
      <LeadForm source="Главная" quote />
      <Dialog
        open={feedbackOpen}
        onOpenChange={setFeedbackOpen}
        title={QUOTE_TITLE}
        description={QUOTE_DESCRIPTION}
        className="quote-dialog max-w-[42rem]!"
      >
        <LeadFormFields source="Главная, окно заявки" fileRef={quoteFile} quote />
      </Dialog>
    </Layout>
  )
}
