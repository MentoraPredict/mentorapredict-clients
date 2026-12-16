import type { IntegrationProvider } from '@mentorapredict/core/integrations/api'
import { PROVIDER_RULES } from '@mentorapredict/core/integrations/texts'
import { useId } from 'react'
import { Input } from '@/components/atoms/Input'
import { Field } from '@/components/molecules/Field'
import type { Draft, Problems } from './validation'

interface ConnectionFieldsProps {
  provider: IntegrationProvider
  draft: Draft
  onChange: (next: Draft) => void
  /** Shown only after the person tried to save. */
  problems: Problems
  disabled: boolean
  /** The connection exists and already has a secret: the field is only for replacing it. */
  secretSet?: boolean
}

function FieldError({ id, text }: { id: string; text: string | undefined }) {
  return text ? (
    <p id={id} className="mt-1 text-sm font-semibold text-danger">
      {text}
    </p>
  ) : null
}

/** The fields that the person writes, shared by the new connection and the one that is edited. Only the ones that the provider uses. */
export function ConnectionFields({ provider, draft, onChange, problems, disabled, secretSet = false }: ConnectionFieldsProps) {
  const rules = PROVIDER_RULES[provider]
  const base = useId()
  const set = (field: keyof Draft) => (value: string) => onChange({ ...draft, [field]: value })
  const invalid = (text: string | undefined, id: string) => (text ? { 'aria-invalid': true, 'aria-describedby': id } : {})

  return (
    <>
      <Field label="Nombre" htmlFor={`${base}-name`}>
        <Input
          id={`${base}-name`}
          value={draft.name}
          maxLength={80}
          autoComplete="off"
          placeholder="Por ejemplo, n8n de la institución"
          disabled={disabled}
          {...invalid(problems.name, `${base}-name-error`)}
          onChange={(event) => set('name')(event.target.value)}
        />
        <FieldError id={`${base}-name-error`} text={problems.name} />
      </Field>
      {rules.endpoint === 'required' && (
        <Field label="Dirección" htmlFor={`${base}-endpoint`}>
          <Input
            id={`${base}-endpoint`}
            value={draft.endpoint}
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder={rules.endpointExample}
            disabled={disabled}
            {...invalid(problems.endpoint, `${base}-endpoint-error`)}
            onChange={(event) => set('endpoint')(event.target.value)}
          />
          <FieldError id={`${base}-endpoint-error`} text={problems.endpoint} />
        </Field>
      )}
      {rules.model && (
        <Field label="Modelo" htmlFor={`${base}-model`}>
          <Input
            id={`${base}-model`}
            value={draft.model}
            maxLength={80}
            autoComplete="off"
            spellCheck={false}
            placeholder={rules.modelExample}
            disabled={disabled}
            {...invalid(problems.model, `${base}-model-error`)}
            onChange={(event) => set('model')(event.target.value)}
          />
          <FieldError id={`${base}-model-error`} text={problems.model} />
        </Field>
      )}
      {rules.secret !== 'none' && (
        <Field label={rules.secretLabel} htmlFor={`${base}-secret`}>
          <Input
            id={`${base}-secret`}
            type="password"
            value={draft.secret}
            maxLength={500}
            autoComplete="new-password"
            spellCheck={false}
            placeholder={secretSet ? 'Hay una clave guardada' : rules.secret === 'optional' ? 'Opcional' : ''}
            disabled={disabled}
            aria-describedby={`${base}-secret-hint`}
            onChange={(event) => set('secret')(event.target.value)}
          />
          <p id={`${base}-secret-hint`} className="mt-1 text-sm text-ink-soft">
            {secretSet
              ? 'Escriba otra solo si quiere reemplazarla. Nunca se muestra la que está guardada.'
              : 'Se guarda en el servicio y nunca se vuelve a mostrar. Puede dejarla para después.'}
          </p>
        </Field>
      )}
    </>
  )
}
