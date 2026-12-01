import { lazy, Suspense } from 'react'
import DefaultPage from 'keycloakify/login/DefaultPage'
import Template from 'keycloakify/login/Template'
import type { KcContext } from './KcContext'
import { useI18n } from './i18n'

const UserProfileFormFields = lazy(() => import('keycloakify/login/UserProfileFormFields'))

// Every page uses the default Keycloakify structure. The identity of the platform comes from
// theme.css, which is written against the class keys that Keycloakify always prints. The
// PatternFly style sheet of Keycloak is not loaded (doUseDefaultCss is false).
export default function KcPage({ kcContext }: { kcContext: KcContext }) {
  const { i18n } = useI18n({ kcContext })

  return (
    <Suspense>
      <DefaultPage
        kcContext={kcContext}
        i18n={i18n}
        classes={{}}
        Template={Template}
        doUseDefaultCss={false}
        UserProfileFormFields={UserProfileFormFields}
        doMakeUserConfirmPassword
      />
    </Suspense>
  )
}
