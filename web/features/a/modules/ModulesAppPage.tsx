import { Route, Routes } from 'react-router'
import { NotFoundPage } from '@/pages/StatusPages'
import CataloguePage from './CataloguePage'
import ModulePage from './ModulePage'
import ModulesPage from './ModulesPage'

/** Application "Módulos" of the administrator: the modules of the plan, the ones it could add, and the page of each one. */
export default function ModulesAppPage() {
  return (
    <Routes>
      <Route index element={<ModulesPage />} />
      <Route path="catalog" element={<CataloguePage />} />
      <Route path=":code" element={<ModulePage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
