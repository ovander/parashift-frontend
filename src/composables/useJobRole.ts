import { useI18n } from 'vue-i18n'

/** Names a job role in the user's language; a role without a translation is shown as the API sends it. */
export function useJobRole() {
  const { t, te } = useI18n()

  function jobRoleLabel(role?: string | null): string {
    if (!role) return ''
    const key = `employee.jobRole.${role}`
    return te(key) ? t(key) : role.replace(/_/g, ' ')
  }

  return { jobRoleLabel }
}
