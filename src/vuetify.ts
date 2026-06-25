/**
 * `y-icons` の Vuetify アダプタ。
 *
 * `y:` プレフィックスのカスタムアイコン（例: `y:sample`）を解決し、Vuetify 公式の
 * `VSvgIcon` に委譲して描画する。公式 `mdi-svg` セットと同じ描画経路を通るため、
 * `<svg class="v-icon__svg">` のマークアップが Vuetify 標準と一致し、size / color / tag がそのまま効く。
 *
 * 使い方（消費側）:
 *   import { vuetifyIcons } from 'y-icons/vuetify'
 *   createVuetify({ icons: vuetifyIcons })
 *   // テンプレート: <v-icon icon="y:sample" />
 *
 * 既存の `@mdi/font`（フォント）アイコンとは独立して共存する。
 */
import { h } from 'vue'
import type { IconProps, IconSet, VuetifyOptions } from 'vuetify'
import { VSvgIcon } from 'vuetify/components'
import { aliases, mdi } from 'vuetify/iconsets/mdi'
import { yIconPaths } from './registry.generated.js'

/** `y:` カスタムアイコンセット */
export const yIconSet: IconSet = {
  component: (props: IconProps) => {
    const name = String(props.icon)
    const path = yIconPaths[name]

    if (
      path === undefined &&
      typeof process !== 'undefined' &&
      process.env?.NODE_ENV !== 'production'
    ) {
      // eslint-disable-next-line no-console
      console.warn(`[y-icons] Unknown custom icon: "y:${name}"`)
    }

    return h(VSvgIcon, { ...props, icon: path ?? '' })
  },
}

/**
 * createVuetify にそのまま渡せるアイコン設定。
 * 既定セットは MDI フォント、`y:` でカスタム SVG を共存させる。
 */
export const vuetifyIcons: VuetifyOptions['icons'] = {
  defaultSet: 'mdi',
  aliases,
  sets: {
    mdi,
    y: yIconSet,
  },
}
