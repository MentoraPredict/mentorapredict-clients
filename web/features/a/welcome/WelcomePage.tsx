import { useState } from 'react'
import { useLocation } from 'react-router'
import { PwaInstallPrompt } from '@/components/molecules/PwaInstallPrompt'
import { usePageTitle } from '@/pages/usePageTitle'
import { AppsSection } from './AppsSection'
import { AudiencesSection } from './AudiencesSection'
import { appsFrom, SIMULATED_SETTINGS, type PublicSettings } from './downloads'
import { DownloadsSimulation, simulationFrom } from './DownloadsSimulation'
import { FaqSection } from './FaqSection'
import { FeaturesSection } from './FeaturesSection'
import { FinalCta } from './FinalCta'
import { Hero } from './Hero'
import { HowItWorks } from './HowItWorks'
import { PrinciplesSection } from './PrinciplesSection'
import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'
import { WRAP } from './layout'

/**
 * The public page of the platform: what it is, how it works and where to get each application. It needs no
 * session. The downloads come from the settings of the build (`VITE_*`), and `settings` lets a test give its own.
 * While developing, a bar simulates the page with every link published and with none (`?downloads=with`
 * or `?downloads=without`).
 */
export default function WelcomePage({
  settings = import.meta.env,
  simulable = import.meta.env.DEV,
}: {
  settings?: PublicSettings
  simulable?: boolean
}) {
  usePageTitle('Gestión escolar con alerta temprana')
  const { search } = useLocation()
  const [simulation, setSimulation] = useState(() => simulationFrom(search))
  const shown = !simulable || simulation === 'real' ? settings : simulation === 'with-links' ? SIMULATED_SETTINGS : {}
  const apps = appsFrom(shown)

  return (
    <>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-20 focus:rounded-control focus:bg-sheet focus:px-4 focus:py-3"
      >
        Saltar al contenido
      </a>
      {simulable && <DownloadsSimulation value={simulation} onChange={setSimulation} />}
      <SiteHeader />
      <PwaInstallPrompt className={`${WRAP} mt-6`} />
      <main id="contenido">
        <Hero />
        <FeaturesSection />
        <HowItWorks />
        <PrinciplesSection />
        <AudiencesSection />
        <AppsSection apps={apps} />
        <FaqSection />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  )
}
