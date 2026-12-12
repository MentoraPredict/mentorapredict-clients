import { useState } from 'react'

/** A preference of this browser, without any personal data. */
const KEY = 'mp.nav-collapsed'

export function useCollapsedNav() {
  const [collapsed, setCollapsed] = useState(() => window.localStorage.getItem(KEY) === '1')
  const toggle = () => {
    window.localStorage.setItem(KEY, collapsed ? '0' : '1')
    setCollapsed(!collapsed)
  }
  return [collapsed, toggle] as const
}
