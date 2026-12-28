<template>
  <div>
    <!-- ── Day card row ─────────────────────────────────────────────────── -->
    <!--
      One row of 7 at every width. Below lg a card is too narrow for sentences: it shows the
      day, its start and end times or an icon, and keeps the wording for screen readers.
    -->
    <div class="grid grid-cols-7 gap-1 sm:gap-2">
        <!-- Loading skeleton cards -->
        <template v-if="schedStore.loading">
          <Skeleton
            v-for="i in 7"
            :key="i"
            height="90px"
            border-radius="12px"
          />
        </template>

        <!-- Real day cards -->
        <template v-else>
          <div
            v-for="day in days"
            :key="day.iso"
            :data-day="day.iso"
            role="button"
            tabindex="0"
            :aria-current="day.iso === selectedDay ? 'true' : undefined"
            :class="[
              'relative min-w-0 rounded-xl border-2 px-0.5 py-2 lg:p-3 cursor-pointer transition-all max-lg:text-center',
              day.iso === selectedDay
                ? 'border-brand-500 bg-brand-50'
                : 'border-gray-200 bg-white hover:border-gray-300',
            ]"
            @click="selectedDay = day.iso"
            @keydown.enter="selectedDay = day.iso"
            @keydown.space.prevent="selectedDay = day.iso"
          >
            <div class="text-[10px] sm:text-xs font-semibold text-gray-500 uppercase">{{ day.label }}</div>
            <div class="text-lg font-bold text-gray-900">{{ day.dayNum }}</div>

            <!-- Public holiday badge (shown above shift or off indicator) -->
            <div v-if="day.holiday" class="mt-1.5 flex items-center gap-1 max-lg:justify-center">
              <span class="text-[10px] font-semibold text-amber-700 bg-amber-100 border border-amber-300 rounded-full px-1.5 py-0.5 leading-tight truncate max-w-full">
                🎉 <span class="max-lg:sr-only">{{ day.holiday }}</span>
              </span>
            </div>

            <!-- Approved leave badge -->
            <div v-if="day.leave" class="mt-1.5 flex items-center gap-1 max-lg:justify-center">
              <span class="text-[10px] font-semibold text-emerald-700 bg-emerald-100 border border-emerald-300 rounded-full px-1.5 py-0.5 leading-tight capitalize truncate max-w-full">
                🌴 <span class="max-lg:sr-only">{{ t(`leave.type.${day.leave}`, day.leave) }}</span>
              </span>
            </div>

            <!-- Shift time: hidden when on approved leave (leave takes priority) -->
            <div v-if="day.shift && !day.leave" class="mt-2">
              <div class="flex max-lg:flex-col items-center gap-1">
                <div class="text-[11px] leading-tight sm:text-xs font-medium text-brand-700">
                  <span class="max-lg:block">{{ day.shift.start_time }}</span><span class="max-lg:sr-only"> – </span><span class="max-lg:block">{{ day.shift.end_time }}</span>
                </div>
                <!-- Split-shift badge: "+1 more" when 2 shifts on same day -->
                <span
                  v-if="day.splitCount > 1"
                  class="text-[10px] font-bold bg-brand-100 text-brand-700 rounded-full px-1.5 leading-4"
                >+{{ day.splitCount - 1 }}</span>
              </div>
            </div>
            <!-- Shift/leave conflict indicator: leave approved but shifts still assigned -->
            <div v-else-if="day.shift && day.leave" class="mt-1.5 flex items-center gap-1 max-lg:justify-center">
              <span class="text-[10px] font-semibold text-orange-700 bg-orange-100 border border-orange-300 rounded-full px-1.5 py-0.5 leading-tight">
                ⚠ <span class="max-lg:sr-only">{{ t('schedule.conflict') }}</span>
              </span>
            </div>
            <div v-else-if="day.holiday" class="max-lg:sr-only mt-1 text-xs text-amber-600 font-medium">{{ t('schedule.publicHoliday') }}</div>
            <div v-else-if="!day.leave" class="mt-2 flex items-center max-lg:justify-center gap-1 text-xs text-gray-400">
              <i class="pi pi-moon text-[10px]" />
              <span class="max-lg:sr-only">{{ t('schedule.dayOff') }}</span>
            </div>
          </div>
        </template>
    </div>

    <!-- ── Selected day detail ─────────────────────────────────────────────── -->
    <div ref="detailPanelRef"></div>

    <!-- Approved leave banner — shown whenever the day is on leave, regardless of shifts -->
    <div v-if="!schedStore.loading && selectedDayLeave" class="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-center">
      <i class="pi pi-sun text-2xl block mb-1.5 text-emerald-500" />
      <div class="font-semibold text-emerald-700">{{ t(`leave.type.${selectedDayLeave}`, selectedDayLeave ?? '') }}</div>
      <div class="text-xs text-emerald-500 mt-0.5">{{ t('schedule.approvedLeave') }}</div>
    </div>

    <!-- Shift conflict warning + cards: only shown when shifts exist AND leave is also active -->
    <template v-if="selectedDayAssignments.length && selectedDayLeave">
      <div class="mt-2 rounded-lg bg-orange-50 border border-orange-200 px-3 py-2 flex items-center gap-2 text-xs text-orange-800">
        <i class="pi pi-exclamation-triangle text-orange-500 flex-shrink-0" />
        {{ t('schedule.leaveConflictWarning') }}
      </div>
      <div class="mt-2 space-y-3 opacity-60">
        <ShiftCard
          v-for="assn in selectedDayAssignments"
          :key="assn.id"
          :assignment="assn"
          :store-id="storeId"
        />
      </div>
    </template>

    <!-- Normal: shifts without leave -->
    <div v-else-if="selectedDayAssignments.length" class="mt-4 space-y-3">
      <ShiftCard
        v-for="assn in selectedDayAssignments"
        :key="assn.id"
        :assignment="assn"
        :store-id="storeId"
      />
    </div>

    <!-- No shifts and no leave: holiday or day off -->
    <div v-else-if="!schedStore.loading && selectedDay && !selectedDayLeave" class="mt-4 text-center py-6 text-sm">
      <template v-if="selectedDayHoliday">
        <i class="pi pi-star text-2xl block mb-2 text-amber-500" />
        <div class="font-semibold text-amber-700">{{ selectedDayHoliday }}</div>
        <div class="text-xs text-amber-500 mt-1">{{ t('schedule.publicHoliday') }}</div>
      </template>
      <template v-else>
        <i class="pi pi-sun text-2xl block mb-2 text-gray-400" />
        <span class="text-gray-400">{{ t('schedule.dayOff') }}</span>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import Skeleton from 'primevue/skeleton'
import { useStoreContext } from '@/stores/storeContext'
import { fmtLocal } from '@/utils/dateUtils'
import { useScheduleStore } from '@/features/schedule/stores/scheduleStore'
import { useLeaveStore } from '@/features/leave/stores/leaveStore'
import { useAuthStore } from '@/stores/auth'
import { usePublicHolidays } from '@/features/schedule/composables/usePublicHolidays'
import ShiftCard from './ShiftCard.vue'

const props = defineProps<{ storeId: string }>()

const { t, locale } = useI18n()
const dateLocale = computed(() => locale.value === 'fr' ? 'fr-FR' : 'en-GB')

const ctx        = useStoreContext()
const schedStore = useScheduleStore()
const leaveStore = useLeaveStore()
const auth       = useAuthStore()

const weekStartRef               = computed(() => ctx.weekStart)
const { holidays }               = usePublicHolidays(weekStartRef)
const holidayMap                 = computed(() => {
  const m = new Map<string, string>()
  for (const h of holidays.value) m.set(h.date, h.name)
  return m
})

/** Map ISO date → leave type for the current user's approved leaves that overlap the visible week. */
const myLeaveMap = computed(() => {
  const m = new Map<string, string>()
  const userId = auth.user?.id
  if (!userId) return m
  for (const leave of leaveStore.leaves) {
    if (leave.employee_id !== userId || leave.status !== 'approved') continue
    // Expand the date range into individual days
    const start = new Date(`${leave.start_date}T00:00:00`)
    const end   = new Date(`${leave.end_date}T00:00:00`)
    const d = new Date(start)
    while (d <= end) {
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      m.set(iso, leave.type)
      d.setDate(d.getDate() + 1)
    }
  }
  return m
})

// ── Sprint 3.1: auto-select today if it falls in the current week ──────────
function todayOrMonday(): string {
  const today = fmtLocal(new Date())
  return ctx.weekStart <= today && today <= ctx.weekEnd ? today : ctx.weekStart
}

const selectedDay     = ref<string>(todayOrMonday())
const detailPanelRef  = ref<HTMLElement | null>(null)

// Re-anchor when the user navigates to a different week
watch(() => ctx.weekStart, () => { selectedDay.value = todayOrMonday() })

// Sprint 3.2: scroll the detail panel into view whenever the user selects a new day
watch(selectedDay, async () => {
  await nextTick()
  detailPanelRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
})

// ── Timezone-safe ISO date ─────────────────────────────────────────────────
// toISOString() converts to UTC — in CEST (UTC+2) midnight local becomes
// 22:00 the *previous* day UTC, shifting every card by -1 day.
// Use local year/month/date parts instead to stay in the wall-clock date.
function localIso(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// ── Day cards ──────────────────────────────────────────────────────────────
const days = computed(() =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date(ctx.weekStart + 'T00:00:00')
    d.setDate(d.getDate() + i)
    const iso      = localIso(d)
    // Collect ALL assignments for this employee+day (handles split shifts)
    const myAssns  = schedStore.assignments.filter(
      (a) => a.employee_id === auth.user?.id && a.shift_date === iso,
    )
    // First assignment's shift used for the strip card preview
    const firstAssn = myAssns[0] ?? null
    const shift      = firstAssn ? schedStore.shifts.find((s) => s.id === firstAssn.shift_id) : null
    return {
      iso,
      label:       d.toLocaleDateString(dateLocale.value, { weekday: 'short' }),
      dayNum:      d.getDate(),
      shift,
      assignment:  firstAssn,
      assignments: myAssns,        // all assignments for this day
      splitCount:  myAssns.length, // 0 = off, 1 = single, 2+ = split
      holiday:     holidayMap.value.get(iso) ?? null,
      leave:       myLeaveMap.value.get(iso) ?? null,
    }
  }),
)

// All assignments for the selected day (may be 0, 1, or several for split shifts)
const selectedDayAssignments = computed(() =>
  schedStore.assignments.filter(
    (a) => a.employee_id === auth.user?.id && a.shift_date === selectedDay.value,
  ),
)

// Holiday name for the currently selected day (null if none)
const selectedDayHoliday = computed(() => holidayMap.value.get(selectedDay.value) ?? null)
// Approved leave type for the currently selected day (null if none)
const selectedDayLeave   = computed(() => myLeaveMap.value.get(selectedDay.value) ?? null)
</script>
