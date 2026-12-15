import { updateUser, type UserItem } from '@mentorapredict/core/identity/api'
import { useState } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { useToast } from '@/components/molecules/Toast'
import { PROFILE_FIELDS, profileOf, type UserField } from './userFields'

type Failed = Extract<ApiResult<UserItem>, { ok: false }>

/**
 * The changes to the name and the picture of one user. Like the roles, nothing is sent until the screen
 * saves: it shows "Guardar" as soon as `dirty` is true.
 */
export function useProfileChanges(user: UserItem, onSaved: (user: UserItem) => void) {
  const api = useApi()
  const toast = useToast()
  const saved = profileOf(user)
  const [draft, setDraft] = useState(saved)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState<Failed | null>(null)
  const [checked, setChecked] = useState(false)

  const dirty = PROFILE_FIELDS.some((field) => draft[field].trim() !== saved[field])

  const errors: Partial<Record<UserField, string>> = {
    ...(draft.firstName.trim() ? {} : { firstName: 'Escriba el nombre.' }),
    ...(draft.surname.trim() ? {} : { surname: 'Escriba el apellido.' }),
  }
  // The errors are not shown while the person is still typing, only after trying to save.
  const shown = checked ? errors : {}

  const change = (field: UserField, value: string) => {
    setFailed(null)
    setDraft((current) => ({ ...current, [field]: value }))
  }

  const discard = () => {
    setDraft(saved)
    setChecked(false)
    setFailed(null)
  }

  /** True when it was saved, or when there was nothing to save. */
  const save = async () => {
    if (!dirty) return true
    if (Object.keys(errors).length > 0) {
      setChecked(true)
      return false
    }
    if (sending) return false
    setSending(true)
    setFailed(null)
    const answer = await updateUser(api, user.userId, {
      firstName: draft.firstName.trim(),
      surname: draft.surname.trim(),
      ...(draft.secondName.trim() ? { secondName: draft.secondName.trim() } : {}),
      // Empty removes the photo the person had: leaving the field out would keep it.
      ...(draft.picture.trim() || saved.picture ? { picture: draft.picture.trim() } : {}),
    })
    setSending(false)
    if (!answer.ok) {
      setFailed(answer)
      return false
    }
    setChecked(false)
    setDraft(profileOf(answer.data))
    toast({ message: 'Datos guardados' })
    onSaved(answer.data)
    return true
  }

  return { draft, dirty, sending, failed, errors: shown, change, discard, save }
}

export type ProfileChanges = ReturnType<typeof useProfileChanges>
