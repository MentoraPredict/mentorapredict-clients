import { readInstallation } from '@mentorapredict/core/tenant/api'
import type { Installation } from '@mentorapredict/core/tenant/contract'
import { useCallback, useEffect, useState } from 'react'
import { useApi } from '@/api/apiContext'
import type { AppConfig } from '@/config/env'

/**
 * Name and active modules of the installation (MPC-655). While they cannot be known, no optional
 * module shows and the name is the one of the settings of the web.
 */
export function useInstallation(config: AppConfig) {
  const api = useApi()
  const [attempt, setAttempt] = useState(0)
  const [answer, setAnswer] = useState<{ installation: Installation | null } | null>(null)

  useEffect(() => {
    let current = true
    void readInstallation(api).then((installation) => {
      if (current) setAnswer({ installation })
    })
    return () => {
      current = false
    }
  }, [api, attempt])

  const reload = useCallback(() => setAttempt((value) => value + 1), [])
  // During a reload the last answer stays, so the menu does not blink.
  return {
    activeModules: answer?.installation?.activeModules ?? config.activeModules,
    institutionName: answer?.installation?.institutionName ?? config.institutionName,
    loading: !answer,
    reload,
  }
}
