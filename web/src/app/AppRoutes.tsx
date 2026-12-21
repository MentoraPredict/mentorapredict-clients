import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import { SIGN_IN_PATH } from '@/auth/signInPath'
import type { AppConfig } from '@/config/env'
import { CallbackPage } from '@/pages/CallbackPage'
import { ChangePasswordPage } from '@/pages/ChangePasswordPage'
import { HomePage } from '@/pages/HomePage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { SignedOutPage } from '@/pages/SessionPages'
import { NotFoundPage } from '@/pages/StatusPages'
import { RequireAccess } from './RequireAccess'
import { SectionRoute } from './SectionRoute'
import { SignInRoute } from './SignInRoute'

// The account of the signed-in person: every role has it.
const ChangeEmailPage = lazy(() => import('@features/a/preview/ChangeEmailPage'))

export function AppRoutes({ config }: { config: AppConfig }) {
  return (
    <Routes>
      <Route path="/callback" element={<CallbackPage />} />
      <Route path="/signed-out" element={<SignedOutPage />} />
      <Route path={SIGN_IN_PATH} element={<SignInRoute config={config} />} />
      <Route element={<RequireAccess config={config} />}>
        <Route index element={<HomePage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="profile/password" element={<ChangePasswordPage />} />
        <Route path="profile/email" element={<ChangeEmailPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        {/* The wildcard lets a module add its own sub-routes inside its page. */}
        <Route path=":sectionPath/*" element={<SectionRoute />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
