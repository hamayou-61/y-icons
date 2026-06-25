import type { Preview } from '@storybook/vue3'
import { setup } from '@storybook/vue3'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import 'vuetify/styles'
import { vuetifyIcons } from '../src/vuetify'

// パッケージの Vuetify アダプタ（vuetifyIcons）を登録し、y: アイコンを解決する
const vuetify = createVuetify({
  components,
  directives,
  icons: vuetifyIcons,
})

setup((app) => {
  app.use(vuetify)
})

const preview: Preview = {
  decorators: [
    (story) => ({
      components: { story },
      template: '<v-app><div style="padding:16px"><story /></div></v-app>',
    }),
  ],
}

export default preview
