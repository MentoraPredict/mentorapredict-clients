import { Badge } from '@/components/atoms/Badge'
import { Field } from '@/components/molecules/Field'
import { RecordValue } from '@/components/templates/RecordSheet'
import { hasScreens } from './hasScreens'
import { STATE_TEXT, type stateOf } from './moduleInfo'

type State = ReturnType<typeof stateOf>

function planText(state: State): string {
  if (state === 'outside') return 'No está en su plan'
  return state === 'mandatory' ? 'Incluido siempre' : 'Incluido en su plan'
}

export function ModuleFacts({ code, state }: { code: string; state: State }) {
  return (
    <>
      <Field label="Código">
        <RecordValue>
          <span className="font-mono">{code}</span>
        </RecordValue>
      </Field>
      <Field label="Estado">
        <RecordValue>
          <Badge tone={state === 'active' ? 'brand' : 'neutral'}>{STATE_TEXT[state]}</Badge>
        </RecordValue>
      </Field>
      <Field label="Plan">
        <RecordValue>{planText(state)}</RecordValue>
      </Field>
    </>
  )
}

export function ModuleScreens({ code, state }: { code: string; state: State }) {
  return (
    <Field label="Pantallas">
      <RecordValue>{hasScreens(code) || state === 'mandatory' ? 'Disponibles' : <Badge>En desarrollo</Badge>}</RecordValue>
    </Field>
  )
}
