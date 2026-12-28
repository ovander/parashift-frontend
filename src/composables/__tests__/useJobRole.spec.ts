import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { useJobRole } from '../useJobRole'

describe('useJobRole', () => {
  it('names a known role, keeps an unknown one readable, and is empty without a role', () => {
    let label!: ReturnType<typeof useJobRole>['jobRoleLabel']
    mount({ setup() { label = useJobRole().jobRoleLabel; return () => null } })
    expect(label('pharmacist_assistant')).toBe('Pharmacist assistant')
    expect(label('night_guard')).toBe('night guard')
    expect(label(undefined)).toBe('')
  })
})
