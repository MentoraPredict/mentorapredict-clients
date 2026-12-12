import { Route, Routes } from 'react-router'
import { NotFoundPage } from '@/pages/StatusPages'
import CataloguePage from './CataloguePage'
import InstitutionPage from './InstitutionPage'
import ModulesPage from './ModulesPage'

/** Section "Módulos y configuración" of the administrator. */
export default function SettingsPage() {
  return (
    <Routes>
      <Route index element={<ModulesPage />} />
      <Route path="catalogo" element={<CataloguePage />} />
      <Route path="institucion" element={<InstitutionPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
