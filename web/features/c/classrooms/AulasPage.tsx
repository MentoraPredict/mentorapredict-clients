import { Route, Routes, useParams } from 'react-router'
import { NotFoundPage } from '@/pages/StatusPages'
import { AulaDetallePage } from './AulaDetallePage'
import { AulasHome } from './AulasHome'

/** A new classroom address starts with its own state, not with the previous one. */
function AulaDetailRoute() {
  const { aulaId = '' } = useParams()
  return <AulaDetallePage key={aulaId} />
}

/** Container of the "Mis aulas" section: the summary and one classroom. */
export default function AulasPage() {
  return (
    <Routes>
      <Route index element={<AulasHome />} />
      <Route path=":aulaId" element={<AulaDetailRoute />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
