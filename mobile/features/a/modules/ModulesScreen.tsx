import { getModuleSettings, type ModuleSetting } from '@mentorapredict/core/tenant/api'
import { MODULES, moduleName } from '@mentorapredict/core/tenant/modules'
import { useCallback } from 'react'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { useApi } from '@/workspace/SessionContext'
import { Entry } from '../shared/Entry'
import { Loaded } from '../shared/Loaded'
import { useLoad } from '../shared/useLoad'

function stateOf(module: ModuleSetting) {
  if (!module.contracted) return 'No contratado'
  if (module.mandatory) return 'Activo · obligatorio'
  return module.enabled ? 'Activo' : 'Apagado'
}

/** Which modules the institution has. They are turned on and off on the web. */
export function ModulesScreen() {
  const api = useApi()
  const load = useCallback(() => getModuleSettings(api), [api])
  const query = useLoad(load)

  return (
    <>
      <PageHeader title="Módulos" lead="Los módulos de su institución y su estado." />
      <Alert tone="info" title="Solo consulta en el teléfono" body="Para activar o desactivar un módulo use la web." />
      <Loaded query={query} label="Cargando los módulos…">
        {({ modules }) =>
          modules.map((module) => (
            <Entry key={module.code} title={moduleName(module.code)} lines={[stateOf(module), MODULES[module.code]?.description ?? module.code]} />
          ))
        }
      </Loaded>
    </>
  )
}
