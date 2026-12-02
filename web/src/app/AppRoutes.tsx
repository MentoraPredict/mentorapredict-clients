import { Route, Routes } from 'react-router'
import type { AppConfig } from '@/config/env'
import { CallbackPage } from '@/pages/CallbackPage'
import { HomePage } from '@/pages/HomePage'
import { ProfilePage } from '@/pages/ProfilePage'
import { SignedOutPage } from '@/pages/SessionPages'
import { NotFoundPage } from '@/pages/StatusPages'
import { RequireAccess } from './RequireAccess'
import { SectionRoute } from './SectionRoute'

export function AppRoutes({ config }: { config: AppConfig }) {
  return (
    <Routes>
      <Route path="/callback" element={<CallbackPage />} />
      <Route path="/sesion-cerrada" element={<SignedOutPage />} />
      <Route element={<RequireAccess config={config} />}>
        <Route index element={<HomePage />} />
        <Route path="perfil" element={<ProfilePage />} />
        {/* The wildcard lets a module add its own sub-routes inside its page. */}
        <Route path=":sectionPath/*" element={<SectionRoute config={config} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
