import { ImagePlus } from 'lucide-react'
import { useId, useState, type ChangeEvent } from 'react'
import { Button } from '@/components/atoms/Button'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { InitialsAvatar } from '@/components/atoms/InitialsAvatar'
import { Dialog } from '@/components/molecules/Dialog'
import { IMAGE_FAILURES } from '../identity/imageFile'
import { readPhoto } from './photo'

interface PhotoDialogProps {
  /** Whose photo it is, for the initials while there is none. */
  name: string
  /** The photo the form has now, or '' when there is none. */
  current: string
  /** Puts the photo in the form; it is saved with the "Guardar" of the screen. An empty value removes it. */
  onApply: (picture: string) => void
  onClose: () => void
}

/**
 * Changes the photo of a person: the person chooses a file from their computer and sees it before using it.
 * Nothing is sent here: the change waits for "Guardar".
 */
export function PhotoDialog({ name, current, onApply, onClose }: PhotoDialogProps) {
  const [chosen, setChosen] = useState<string>()
  const [error, setError] = useState<string>()
  const [reading, setReading] = useState(false)
  const errorId = useId()

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // So that the same file can be chosen again after a mistake.
    event.target.value = ''
    if (!file) return
    setError(undefined)
    setReading(true)
    const result = await readPhoto(file)
    setReading(false)
    if (result.ok) setChosen(result.picture)
    else setError(IMAGE_FAILURES[result.failure])
  }

  return (
    <Dialog title="Foto de la persona" footer={false} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <span className="[&>span]:size-24 [&>span]:text-3xl">
            <InitialsAvatar name={name} picture={chosen ?? (current || undefined)} />
          </span>
          <div className="flex flex-col items-start gap-1">
            <label className={`${buttonStyles('secondary')} cursor-pointer focus-within:ring-2 focus-within:ring-brand`}>
              <ImagePlus className="size-4" aria-hidden="true" />
              {chosen || current ? 'Elegir otra imagen' : 'Elegir una imagen'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={reading}
                aria-describedby={error ? errorId : undefined}
                onChange={(event) => void choose(event)}
              />
            </label>
            <p className="text-sm text-ink-soft">PNG, JPG o WebP, de hasta 5 MB. Se recorta en cuadrado.</p>
          </div>
        </div>
        {reading && <p role="status">Leyendo la imagen…</p>}
        {error && (
          <p id={errorId} role="alert" className="text-sm font-semibold text-danger">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button
            disabled={!chosen || reading}
            onClick={() => {
              if (!chosen) return
              onApply(chosen)
              onClose()
            }}
          >
            Usar esta foto
          </Button>
          {current && (
            <Button
              variant="secondary"
              onClick={() => {
                onApply('')
                onClose()
              }}
            >
              Quitar la foto
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
