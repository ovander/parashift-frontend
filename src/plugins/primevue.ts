import type { App } from 'vue'
import PrimeVue from 'primevue/config'
import Aura from '@primevue/themes/aura'
import { definePreset } from '@primevue/themes'
import ToastService from 'primevue/toastservice'
import ConfirmationService from 'primevue/confirmationservice'
import Tooltip from 'primevue/tooltip'
import 'primeicons/primeicons.css'

// ParaShift brand: sky-blue palette (brand.500 = #0ea5e9)
// Aura's 500 and 600 shades are below a contrast of 4.5:1 with white, so text and filled buttons use 700.
const HUES = { info: 'sky', success: 'green', warn: 'orange', help: 'purple', danger: 'red' }
const eachHue = <T>(style: (hue: string) => T) =>
  Object.fromEntries(Object.entries(HUES).map(([severity, hue]) => [severity, style(hue)]))
const textOnly = eachHue((hue) => ({ color: `{${hue}.700}` }))
const notices = {
  info: { color: '{blue.700}' }, success: { color: '{green.700}' }, warn: { color: '{yellow.700}' }, error: { color: '{red.700}' },
}

const ParaShiftPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50:  '{sky.50}',
      100: '{sky.100}',
      200: '{sky.200}',
      300: '{sky.300}',
      400: '{sky.400}',
      500: '{sky.500}',
      600: '{sky.600}',
      700: '{sky.700}',
      800: '{sky.800}',
      900: '{sky.900}',
      950: '{sky.950}',
    },
    colorScheme: {
      light: {
        primary: { color: '{primary.700}', hoverColor: '{primary.800}', activeColor: '{primary.900}' },
      },
    },
  },
  components: {
    button: {
      colorScheme: {
        light: {
          root: eachHue((hue) => ({
            background: `{${hue}.700}`, hoverBackground: `{${hue}.800}`, activeBackground: `{${hue}.900}`,
            borderColor: `{${hue}.700}`, hoverBorderColor: `{${hue}.800}`, activeBorderColor: `{${hue}.900}`,
          })),
          outlined: textOnly,
          text: textOnly,
        },
      },
    },
    badge:   { colorScheme: { light: eachHue((hue) => ({ background: `{${hue}.700}` })) } },
    message: { colorScheme: { light: notices } },
    toast:   { colorScheme: { light: notices } },
    togglebutton: { colorScheme: { light: { root: { color: '{surface.600}' } } } },
  },
})

export function setupPrimeVue(app: App) {
  app.use(PrimeVue, {
    theme: {
      preset: ParaShiftPreset,
      options: {
        prefix: 'p',
        darkModeSelector: '.dark-mode',
      },
    },
  })
  app.use(ToastService)
  app.use(ConfirmationService)
  app.directive('tooltip', Tooltip)
}
