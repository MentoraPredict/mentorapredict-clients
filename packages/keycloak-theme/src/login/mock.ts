import { createGetKcContextMock } from 'keycloakify/login/KcContext'
import type { KcContextExtension, KcContextExtensionPerPage } from './KcContext'

// Only used by `pnpm dev` and the tests, to see a page without a Keycloak server.
export const { getKcContextMock } = createGetKcContextMock({
  kcContextExtension: {} as KcContextExtension,
  kcContextExtensionPerPage: {} as KcContextExtensionPerPage,
  overrides: {
    // The realm has one language, so Keycloakify hides the language menu, as in production.
    locale: { currentLanguageTag: 'es', supported: [{ languageTag: 'es', label: 'Español', url: '#' }] },
    // The links of the mock stay in the dev server instead of pointing to nowhere.
    url: { loginUrl: '/?page=login.ftl', loginRestartFlowUrl: '/?page=login.ftl' },
    realm: { name: 'mentora', displayName: 'Unidad Educativa Ejemplo', displayNameHtml: 'Unidad Educativa Ejemplo' },
  },
  overridesPerPage: {
    'login-otp.ftl': { otpLogin: { userOtpCredentials: [] } },
    'error.ftl': { message: { type: 'error', summary: 'Ocurrió un error inesperado. Inténtelo de nuevo.' } },
  },
})
