import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useWorkspace } from './workspaceContext'

/**
 * The buttons of a screen (save, discard, the menu of actions), drawn in front of the breadcrumbs, as in
 * Odoo, so that they are always in the same place and do not take room from the content.
 */
export function PageActions({ children }: { children: ReactNode }) {
  const { actionsHost } = useWorkspace()
  return actionsHost ? createPortal(children, actionsHost) : null
}
