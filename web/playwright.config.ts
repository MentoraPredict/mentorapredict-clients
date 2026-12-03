import { defineE2EConfig } from '@mentorapredict/e2e/config'
import { ISSUER } from './e2e/support/identity'

export default defineE2EConfig({
  port: 4173,
  // The compiled application, in a folder of its own: dist/ keeps the real build.
  command:
    'pnpm exec vite build --outDir dist-e2e --emptyOutDir && pnpm exec vite preview --outDir dist-e2e --port 4173',
  env: {
    VITE_OIDC_ISSUER: ISSUER,
    VITE_OIDC_CLIENT_ID: 'mentora-web',
    VITE_INSTITUTION_NAME: 'Unidad Educativa de Prueba',
    VITE_ACTIVE_MODULES: '',
    VITE_API_BASE_URL: '/api',
  },
})
