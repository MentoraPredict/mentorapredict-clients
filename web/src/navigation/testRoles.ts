import { INSTITUTION_ROLES, type BaseRole } from '@/auth/roles'

export const BASE_ROLES_FOR_TESTS = Object.keys(INSTITUTION_ROLES) as BaseRole[]
