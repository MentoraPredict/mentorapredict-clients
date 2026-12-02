import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

// The pages are loaded lazily and compiled on first use: one second is not enough on a busy machine.
configure({ asyncUtilTimeout: 15_000 })

afterEach(cleanup)
