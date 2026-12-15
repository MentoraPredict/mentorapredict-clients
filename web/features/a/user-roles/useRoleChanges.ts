import { useState } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import type { components } from '@/api/contract/identity'
import { useWorkspace } from '@/app/workspaceContext'
import { INSTITUTION_ROLES, isBaseRole } from '@/auth/roles'
import { useToast } from '@/components/molecules/Toast'
import { assignUserRole, removeUserRole, type Role } from '../identity/api'

type Result = ApiResult<components['schemas']['UserRolesResponse']>
export type RoleAction = 'assign' | 'remove'

/** What the table shows for each role. A `new` row with no code yet is the empty row to choose from. */
export type RoleRow =
  | { key: string; kind: 'kept' | 'removing'; code: string }
  | { key: string; kind: 'new'; index: number; code: string }

interface Options {
  userId: string
  assigned: string[]
  custom: Role[]
  /** After something was saved, with the roles that the user has now. */
  onSaved?: (roles: string[]) => void
}

/**
 * The changes to the roles of one user. Nothing is sent while the person adds rows and marks roles to
 * remove: the screen offers "Guardar" as soon as there is something to save, and removing asks first
 * because it closes the sessions of the user.
 */
export function useRoleChanges({ userId, assigned: initial, custom, onSaved }: Options) {
  const api = useApi()
  const toast = useToast()
  const { claims } = useWorkspace()
  /** What the server has. */
  const [assigned, setAssigned] = useState(initial)
  /** Roles that the server has and the person wants to remove. */
  const [removed, setRemoved] = useState<string[]>([])
  /** Rows added with "Nuevo": the role chosen in each, or '' while it is empty. */
  const [fresh, setFresh] = useState<string[]>([])
  const [confirming, setConfirming] = useState(false)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState<{ action: RoleAction; result: Extract<Result, { ok: false }> } | null>(null)
  const [saved, setSaved] = useState<{ added: string[]; removed: string[] } | null>(null)
  const own = userId === claims.sub.toLowerCase()

  const nameOf = (code: string) => {
    if (isBaseRole(code)) return INSTITUTION_ROLES[code]
    return custom.find((role) => role.token === code)?.name ?? 'Rol personalizado'
  }

  const toAdd = fresh.filter(Boolean)
  const changed = toAdd.length + removed.length > 0

  const rows: RoleRow[] = [
    ...assigned.map((code): RoleRow => ({ key: code, kind: removed.includes(code) ? 'removing' : 'kept', code })),
    ...fresh.map((code, index): RoleRow => ({ key: `new-${index}`, kind: 'new', index, code })),
  ]

  /** The roles that row `index` may take: not the ones the user has, nor the ones that another new row chose. */
  const optionsFor = (index: number) =>
    [
      ...Object.entries(INSTITUTION_ROLES).map(([code, name]) => ({ code, name })),
      ...custom.map((role) => ({ code: role.token, name: `${role.name} (personalizado)` })),
    ].filter(({ code }) => !assigned.includes(code) && !fresh.some((other, at) => at !== index && other === code))

  const touch = () => {
    setSaved(null)
    setFailed(null)
    setConfirming(false)
  }

  const addRow = () => {
    touch()
    setFresh((current) => [...current, ''])
  }
  const choose = (index: number, code: string) => {
    touch()
    setFresh((current) => current.map((value, at) => (at === index ? code : value)))
  }
  const dropRow = (index: number) => {
    touch()
    setFresh((current) => current.filter((_, at) => at !== index))
  }
  const toggleRemoval = (code: string) => {
    touch()
    setRemoved((current) => (current.includes(code) ? current.filter((other) => other !== code) : [...current, code]))
  }

  const discard = () => {
    setFresh([])
    setRemoved([])
    setConfirming(false)
    setFailed(null)
  }

  /** First the roles that are added, then the ones that are removed; it stops at the first failure. */
  const apply = async () => {
    if (sending) return
    setSending(true)
    setFailed(null)
    setConfirming(false)
    let current = assigned
    const steps: { action: RoleAction; code: string }[] = [
      ...toAdd.map((code) => ({ action: 'assign' as const, code })),
      ...removed.map((code) => ({ action: 'remove' as const, code })),
    ]
    for (const { action, code } of steps) {
      const result = await (action === 'assign' ? assignUserRole : removeUserRole)(api, userId, code)
      if (!result.ok) {
        // What was done stays done: the table shows what the server has, and only what is left is pending.
        setAssigned(current)
        setFresh((rows) => rows.filter((value) => !current.includes(value)))
        setRemoved((codes) => codes.filter((value) => current.includes(value)))
        setFailed({ action, result })
        setSending(false)
        return
      }
      current = result.data.roles
    }
    setAssigned(current)
    // Adding a role is low risk: a brief notice is enough. Removing closes sessions, so it stays in the page.
    if (removed.length === 0) toast({ message: 'Cambios guardados' })
    else setSaved({ added: toAdd, removed })
    setFresh([])
    setRemoved([])
    setSending(false)
    onSaved?.(current)
  }

  const save = () => {
    if (removed.length > 0 && !confirming) return setConfirming(true)
    void apply()
  }

  return {
    assigned,
    rows,
    changed,
    sending,
    confirming,
    failed,
    saved,
    own,
    removed,
    nameOf,
    optionsFor,
    addRow,
    choose,
    dropRow,
    toggleRemoval,
    discard,
    save,
    apply,
    keepEditing: () => setConfirming(false),
  }
}

export type RoleChanges = ReturnType<typeof useRoleChanges>
