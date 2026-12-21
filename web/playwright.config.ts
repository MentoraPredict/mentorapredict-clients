import { defineE2EConfig } from '@mentorapredict/e2e/config'

export default defineE2EConfig({
  port: 4173,
  // The compiled application, in a folder of its own: dist/ keeps the real build.
  command:
    'pnpm exec vite build --outDir dist-e2e --emptyOutDir && pnpm exec vite preview --outDir dist-e2e --port 4173',
  env: {
    VITE_INSTITUTION_NAME: 'Unidad Educativa de Prueba',
    VITE_API_BASE_URL: '/api',
    // An invented address, to check that a configured download is offered.
    VITE_ANDROID_APK_URL: 'https://descargas.e2e.test/mentorapredict.apk',
    VITE_DESKTOP_URL: 'https://descargas.e2e.test/mentorapredict-setup.exe',
  },
})
