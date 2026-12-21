import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import { NotFoundPage } from '@/pages/StatusPages'

const RecordsListPage = lazy(() => import('./RecordsListPage'))
const RecordDetailPage = lazy(() => import('./RecordDetailPage'))
const IntegrityPage = lazy(() => import('./IntegrityPage'))
const AlertsPage = lazy(() => import('./AlertsPage'))
const AccessReportPage = lazy(() => import('./AccessReportPage'))
const BreachesPage = lazy(() => import('./BreachesPage'))
const BreachNewPage = lazy(() => import('./BreachNewPage'))
const BreachDetailPage = lazy(() => import('./BreachDetailPage'))

/** Section "Auditoría" of the administrator, with its own sub-routes. */
export default function AuditPage() {
  return (
    <Routes>
      <Route index element={<RecordsListPage />} />
      <Route path="records/:recordId" element={<RecordDetailPage />} />
      <Route path="integrity" element={<IntegrityPage />} />
      <Route path="alerts" element={<AlertsPage />} />
      <Route path="access-report" element={<AccessReportPage />} />
      <Route path="breaches" element={<BreachesPage />} />
      <Route path="breaches/new" element={<BreachNewPage />} />
      <Route path="breaches/:breachId" element={<BreachDetailPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
