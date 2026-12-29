<template>
  <div class="flex items-center gap-1 md:gap-2 px-2 md:px-4 py-1 lg:py-2 bg-white border-b border-gray-200 min-w-0">
    <!-- Week navigation -->
    <Button icon="pi pi-chevron-left" text rounded :aria-label="t('schedule.previousWeek')" @click="ctx.prevWeek()" class="flex-shrink-0 w-9 h-9" />
    <span class="text-sm font-semibold text-gray-800 min-w-0 shrink truncate text-center">{{ weekLabel }}</span>
    <Button icon="pi pi-chevron-right" text rounded :aria-label="t('schedule.nextWeek')" @click="ctx.nextWeek()" class="flex-shrink-0 w-9 h-9" />

    <div class="flex-1" />

    <Divider layout="vertical" class="h-5 max-md:!hidden" />

    <!-- AI panel toggle — icon+label on lg+, icon-only with tooltip on smaller screens -->
    <Button
      icon="pi pi-sparkles"
      :label="aiLabel"
      size="small"
      outlined
      v-tooltip.bottom="!aiLabel ? t('ai.suggest') : undefined"
      @click="emit('openAI')"
    />

    <!-- Save indicator -->
    <KSaveBanner :dirty="scheduleStore.dirty" />

    <Divider layout="vertical" class="h-5 max-md:!hidden" />

    <!-- Regenerate — icon-only: destructive, needs confirmation, tooltip explains -->
    <Button
      icon="pi pi-refresh"
      :aria-label="t('schedule.toolbar.regenerateTooltip')"
      size="small"
      severity="warning"
      text
      rounded
      v-tooltip.bottom="t('schedule.toolbar.regenerateTooltip')"
      @click="confirmRegenerate"
    />

    <!-- Reset week — icon-only: destructive, needs confirmation, tooltip explains -->
    <Button
      icon="pi pi-trash"
      :aria-label="t('schedule.toolbar.resetTooltip')"
      size="small"
      severity="danger"
      text
      rounded
      v-tooltip.bottom="t('schedule.toolbar.resetTooltip')"
      @click="confirmReset"
    />

    <!-- DEV ONLY: Audit trail — icon-only -->
    <template v-if="isDev">
      <Divider layout="vertical" class="h-5" />
      <Button
        icon="pi pi-list-check"
        size="small"
        severity="secondary"
        text
        rounded
        v-tooltip.bottom="'[DEV] Audit trail'"
        @click="auditOpen = true"
      />
    </template>
  </div>

  <!-- Audit trail dialog (DEV only) -->
  <ResponsiveDialog
    v-if="isDev"
    v-model:visible="auditOpen"
    :header="t('schedule.toolbar.auditDialogTitle')"
    size="lg"
    :pt="{ content: { style: 'overflow-y: auto' } }"
  >
    <div class="font-mono text-xs space-y-4 text-gray-800">
      <!-- Header -->
      <div class="bg-gray-100 rounded p-3 space-y-1">
        <div><span class="text-gray-500">Week:</span> {{ weekLabel }}</div>
        <div><span class="text-gray-500">Store:</span> {{ ctx.storeId }}</div>
        <div><span class="text-gray-500">Generated:</span> {{ new Date().toISOString() }}</div>
      </div>

      <!-- Shifts -->
      <div>
        <div class="font-semibold text-gray-700 mb-2 uppercase tracking-wide text-[10px]">
          Shifts ({{ auditData.shifts.length }}) — Assignments ({{ auditData.totalAssignments }})
        </div>
        <div
          v-for="s in auditData.shifts"
          :key="s.id"
          class="border border-gray-200 rounded mb-2"
        >
          <div class="bg-gray-50 px-3 py-1.5 flex items-center gap-3 border-b border-gray-200">
            <span class="font-semibold">{{ s.date }} {{ s.start }}–{{ s.end }}</span>
            <span v-if="s.role" class="bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded text-[10px]">{{ s.role }}</span>
            <span class="text-gray-400">{{ t('schedule.toolbar.minStaff') }} {{ s.minStaff }} staff</span>
            <span :class="s.assigned >= s.minStaff ? 'text-green-600' : 'text-red-500'" class="ml-auto">
              {{ s.assigned }}/{{ s.minStaff }} {{ t('schedule.toolbar.assigned') }}
            </span>
          </div>
          <div v-if="s.employees.length" class="divide-y divide-gray-100">
            <div
              v-for="emp in s.employees"
              :key="emp.id"
              class="px-3 py-1 flex items-center gap-2"
            >
              <i class="pi pi-user text-gray-400 text-[10px]" />
              <span>{{ emp.name }}</span>
              <span class="text-gray-400">{{ emp.job_role }}</span>
              <span
                v-if="s.role && emp.job_role !== s.role"
                class="text-amber-600 ml-auto"
              >⚠ role mismatch</span>
            </div>
          </div>
          <div v-else class="px-3 py-1 text-gray-400 italic">{{ t('schedule.toolbar.noAssignments') }}</div>
        </div>
      </div>

      <!-- Coverage gaps -->
      <div v-if="auditData.gaps.length">
        <div class="font-semibold text-gray-700 mb-2 uppercase tracking-wide text-[10px]">
          {{ t('schedule.toolbar.coverageGaps') }} ({{ auditData.gaps.length }})
        </div>
        <div
          v-for="g in auditData.gaps"
          :key="g.label"
          class="flex items-center gap-2 text-red-600 py-0.5"
        >
          <i class="pi pi-exclamation-triangle text-[10px]" />
          {{ g.label }}
        </div>
      </div>
      <div v-else class="text-green-600">{{ t('schedule.toolbar.noCoverageGaps') }}</div>
    </div>

    <template #footer>
      <Button label="Copy JSON" icon="pi pi-copy" outlined size="small" @click="copyAuditJson" />
      <Button :label="t('common.close')" size="small" @click="auditOpen = false" />
    </template>
  </ResponsiveDialog>

  <!-- Reset week confirmation dialog -->
  <ConfirmDialog group="resetWeek" />

  <!-- Regenerate confirmation dialog -->
  <ConfirmDialog group="regenerateWeek" />
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Button from 'primevue/button'
import Divider from 'primevue/divider'
import ResponsiveDialog from '@/components/common/ResponsiveDialog.vue'
import ConfirmDialog from 'primevue/confirmdialog'
import { useConfirm } from 'primevue/useconfirm'
import { useStoreContext } from '@/stores/storeContext'
import { useScheduleStore } from '../stores/scheduleStore'
import { useEmployeeStore } from '@/features/employees/stores/employeeStore'
import { useCoverageStore } from '@/features/coverage/stores/coverageStore'
import KSaveBanner from '@/components/KSaveBanner.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'

const { t, locale } = useI18n()
const ctx           = useStoreContext()
const scheduleStore = useScheduleStore()
const employeeStore = useEmployeeStore()
const coverageStore = useCoverageStore()
const confirm       = useConfirm()

// ── Dev flag ───────────────────────────────────────────────────────────
const isDev = import.meta.env.DEV

// ── AI button label: text on lg+, undefined (icon-only) on smaller screens ─
const { isDesktop } = useBreakpoint()
const aiLabel = computed(() => isDesktop.value ? t('ai.suggest') : undefined)

// ── Reset week ─────────────────────────────────────────────────────────
function confirmReset() {
  confirm.require({
    group:   'resetWeek',
    header:  t('schedule.toolbar.resetConfirmTitle'),
    message: t('schedule.toolbar.resetConfirmMessage', { weekLabel: weekLabel.value }),
    icon:    'pi pi-exclamation-triangle',
    rejectLabel:  t('common.cancel'),
    acceptLabel:  t('schedule.toolbar.resetConfirm'),
    acceptClass:  'p-button-danger',
    accept: async () => {
      try {
        await scheduleStore.resetWeek(ctx.storeId, ctx.weekStart)
      } catch {
        // error toast already shown by the store
      }
    },
  })
}

// ── Regenerate week ────────────────────────────────────────────────────
function confirmRegenerate() {
  confirm.require({
    group:   'regenerateWeek',
    header:  t('schedule.toolbar.regenerateConfirmTitle'),
    message: t('schedule.toolbar.regenerateConfirmMessage', { weekLabel: weekLabel.value }),
    icon:    'pi pi-refresh',
    rejectLabel:  t('common.cancel'),
    acceptLabel:  t('schedule.toolbar.regenerateConfirm'),
    acceptClass:  'p-button-warning',
    accept: async () => {
      try {
        await scheduleStore.regenerateWeek(ctx.storeId, ctx.weekStart)
      } catch {
        // error toast already shown by the store
      }
    },
  })
}

const emit = defineEmits<{ (e: 'openAI'): void }>()

// ── Audit trail (DEV only) ─────────────────────────────────────────────
const auditOpen = ref(false)

const auditData = computed(() => {
  const empMap = Object.fromEntries((employeeStore.employees ?? []).map(e => [e.id, e]))

  const shifts = (scheduleStore.shifts ?? []).map(s => {
    const assigned = (scheduleStore.assignments ?? []).filter(a => a.shift_id === s.id)
    return {
      id:        s.id,
      date:      s.date,
      start:     s.start_time,
      end:       s.end_time,
      role:      s.role ?? '',
      minStaff:  s.required_count ?? 1,
      assigned:  assigned.length,
      employees: assigned.map(a => {
        const emp = empMap[a.employee_id]
        return { id: a.employee_id, name: emp?.name ?? a.employee_id, job_role: emp?.job_role ?? '?' }
      }),
    }
  }).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))

  const gaps = coverageStore.items()
    .filter(g => g.status !== 'OK')
    .map(g => ({
      label: `${g.date} ${g.start_time}–${g.end_time} — ${g.assigned_count}/${g.required_count} staff${g.required_role ? ` · needs ${g.required_role}` : ''}`,
    }))

  const shiftIds = new Set(shifts.map(s => s.id))
  const weekAssignments = (scheduleStore.assignments ?? []).filter(a => shiftIds.has(a.shift_id))

  return { shifts, gaps, totalAssignments: weekAssignments.length }
})

function copyAuditJson() {
  const payload = {
    week:    { start: ctx.weekStart, end: ctx.weekEnd },
    storeId: ctx.storeId,
    generatedAt: new Date().toISOString(),
    ...auditData.value,
  }
  navigator.clipboard.writeText(JSON.stringify(payload, null, 2))
}

// ── Week label ─────────────────────────────────────────────────────────
function isoWeekNumber(d: Date): number {
  const date = new Date(d.getTime())
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7)
  const week1 = new Date(date.getFullYear(), 0, 4)
  return 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7)
}

const weekLabel = computed(() => {
  // Parse as local midnight so the displayed label is never 1 day early in UTC+ timezones.
  const start      = new Date(ctx.weekStart + 'T00:00:00')
  const end        = new Date(ctx.weekEnd   + 'T00:00:00')
  const weekNum    = isoWeekNumber(start)
  const dateLocale = locale.value === 'fr' ? 'fr-FR' : 'en-GB'
  return `${t('schedule.week')} ${weekNum} · ${start.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric', year: 'numeric' })}`
})

</script>
