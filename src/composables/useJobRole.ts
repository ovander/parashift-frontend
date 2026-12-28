import { useI18n } from 'vue-i18n'

/** Names a job role in the user's language; an unknown one keeps its code, with spaces for underscores. */
export function useJobRole() {
  const { t, te } = useI18n()

  function jobRoleLabel(role?: string | null): string {
    if (!role) return ''
    const key = `employee.jobRole.${role}`
    return te(key) ? t(key) : role.replace(/_/g, ' ')
  }

  return { jobRoleLabel }
}
