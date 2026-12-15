import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import { NotFoundPage } from '@/pages/StatusPages'

const UsersListPage = lazy(() => import('./UsersListPage'))
const NewUserPage = lazy(() => import('./NewUserPage'))
const UserDetailPage = lazy(() => import('./UserDetailPage'))

/** Section "Usuarios" of the administrator, with its own sub-routes. */
export default function UsersPage() {
  return (
    <Routes>
      <Route index element={<UsersListPage />} />
      <Route path="new" element={<NewUserPage />} />
      <Route path=":userId" element={<UserDetailPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
