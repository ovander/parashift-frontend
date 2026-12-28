<template>
  <!-- Touch-sized; the sidebar has its own compact flags. -->
  <div class="flex gap-2">
    <button
      v-for="lang in SUPPORTED_LOCALES"
      :key="lang"
      type="button"
      :lang="lang"
      :aria-current="locale === lang ? 'true' : undefined"
      class="flex-1 min-h-11 rounded-lg border px-2 text-sm transition-colors"
      :class="locale === lang
        ? 'border-brand-500 bg-brand-50 text-brand-700 font-semibold'
        : 'border-gray-200 text-gray-600 hover:bg-gray-50'"
      @click="setLocale(lang)"
    >{{ lang === 'fr' ? 'Français' : 'English' }}</button>
  </div>
</template>

<script setup lang="ts">
import { useLocale } from '@/composables/useLocale'

const { locale, setLocale, SUPPORTED_LOCALES } = useLocale()
</script>
