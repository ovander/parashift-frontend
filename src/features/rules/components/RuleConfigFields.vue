<template>
  <div class="space-y-3">
    <!-- MAX_HOURS -->
    <template v-if="type === 'MAX_HOURS'">
      <div class="flex flex-col gap-1">
        <label for="rule-max-hours" class="text-sm font-medium text-gray-700">{{ t('rules.config.maxWeeklyHours') }}</label>
        <InputNumber input-id="rule-max-hours" v-model="config.max_weekly_hours" :min="1" :max="80" suffix=" h" fluid />
      </div>
    </template>

    <!-- MIN_REST -->
    <template v-else-if="type === 'MIN_REST'">
      <div class="flex flex-col gap-1">
        <label for="rule-min-rest" class="text-sm font-medium text-gray-700">{{ t('rules.config.minRestHours') }}</label>
        <InputNumber input-id="rule-min-rest" v-model="config.min_rest_hours" :min="1" :max="24" suffix=" h" fluid />
      </div>
    </template>

    <!-- COVERAGE -->
    <template v-else-if="type === 'COVERAGE'">
      <div class="flex flex-col gap-1">
        <label for="rule-min-employees" class="text-sm font-medium text-gray-700">{{ t('rules.config.minEmployees') }}</label>
        <InputNumber input-id="rule-min-employees" v-model="config.min_employees" :min="1" :max="20" fluid />
      </div>
    </template>

    <!-- ROLE -->
    <template v-else-if="type === 'ROLE'">
      <div class="flex flex-col gap-1">
        <label for="rule-qualification" class="text-sm font-medium text-gray-700">{{ t('rules.config.requiredQualification') }}</label>
        <InputText id="rule-qualification" v-model="config.required_qualification" :placeholder="t('common.example', { value: 'NURSE_LEVEL_2' })" fluid />
      </div>
    </template>

    <!-- NO_OVERLAP — no extra config needed -->
    <template v-else-if="type === 'NO_OVERLAP'">
      <p class="text-sm text-gray-500 italic">{{ t('rules.config.noOverlap') }}</p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import type { RuleType } from '@/types'

defineProps<{ type: RuleType }>()
const { t } = useI18n()
const config = defineModel<Record<string, any>>('config', { default: () => ({}) })
</script>
