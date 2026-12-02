import { screen } from '@testing-library/react'
import type { ApiClient } from '@/api/client'
import { createFakeAuthClient, session } from './fakeAuthClient'
import { renderApp } from './renderApp'

/** Signs in through the callback, as the browser does after Keycloak, and opens a page. */
export async function renderSignedIn(path: string, { roles = ['ADM'], api }: { roles?: string[]; api?: ApiClient } = {}) {
  const fake = createFakeAuthClient({ status: 'signed-in', session: session(roles), returnTo: path })
  renderApp(fake, { path: '/callback', api })
  await screen.findByRole('banner')
  return fake
}
