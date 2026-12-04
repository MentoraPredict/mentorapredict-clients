import { Redirect, type Href } from 'expo-router'

/**
 * Where the provider comes back after the sign-in. The code of the address is read by the sign-in
 * itself (`src/auth/oidcAuthClient.ts`): this screen only returns to the start.
 */
export default function Callback() {
  return <Redirect href={'/' as Href} />
}
