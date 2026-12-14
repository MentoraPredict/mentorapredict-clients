import { screen } from '@testing-library/react'
import type { ApiClient } from '@/api/client'
import type { AccessClaims } from '@/auth/claims'
import { createFakeAuthClient, session } from './fakeAuthClient'
import { renderApp } from './renderApp'

/** Signs in through the callback, as the browser does after Keycloak, and opens a page. */
export async function renderSignedIn(
  path: string,
  {
    roles = ['ADM'],
    api,
    claims = {},
  }: { roles?: string[]; api?: ApiClient; claims?: Partial<AccessClaims> } = {},
) {
  const fake = createFakeAuthClient({ session: session(roles, claims), returnTo: path })
  renderApp(fake, { path: '/callback', api })
  await screen.findByRole('banner')
  return fake
}
