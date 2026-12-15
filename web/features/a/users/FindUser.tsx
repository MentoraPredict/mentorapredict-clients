import { findUser } from '@mentorapredict/core/identity/api'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useApi } from '@/api/apiContext'
import type { Failure } from '@/api/client'
import { Button } from '@/components/atoms/Button'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { Card } from '@/components/atoms/Card'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { TextField } from '@/components/molecules/TextField'

/** The way to reach a user while the service cannot list them. */
export function FindUser() {
  const api = useApi()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState<Failure | null>(null)

  async function search(event: FormEvent) {
    event.preventDefault()
    const name = username.trim()
    if (sending || !name) return
    setSending(true)
    setFailed(null)
    const answer = await findUser(api, name)
    setSending(false)
    if (!answer.ok) return setFailed(answer.failure)
    void navigate(`/users/${encodeURIComponent(answer.data.userId)}?username=${encodeURIComponent(name)}`)
  }

  return (
    <Card className="flex max-w-2xl flex-col gap-4 p-6">
      <p className="text-ink-soft">
        El servicio de identidad todavía no lista a los usuarios. Busque una cuenta local por su nombre de usuario.
      </p>
      {failed && (
        <FailureNotice
          failure={failed}
          {...(failed === 'not-found' && { title: 'Usuario no encontrado', body: 'No hay una cuenta local con ese nombre.' })}
        />
      )}
      <form onSubmit={(event) => void search(event)} className="flex flex-col items-start gap-3">
        <div className="w-full">
          <TextField
            label="Nombre de usuario"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={72}
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" busy={sending} disabled={!username.trim()}>
            Buscar
          </Button>
          <Link to="/users/new" className={buttonStyles('secondary')}>
            Nuevo usuario
          </Link>
        </div>
      </form>
    </Card>
  )
}
