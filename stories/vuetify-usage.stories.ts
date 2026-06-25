import type { Meta, StoryObj } from '@storybook/vue3'

/**
 * `y:` カスタムアイコンが、`v-icon` だけでなく Vuetify の各アイコンプロパティ
 * （v-btn の icon / prepend-icon、v-text-field の prepend/append/prepend-inner、
 * v-list-item・v-chip・v-alert の icon 等）でも解決されることを実証する。
 *
 * すべて同じ `y:inventory-transfer` を渡している。MDI を渡すのと全く同じ書き方で動く。
 */

const ICON = 'y:inventory-transfer'

const meta = {
  title: 'Usage',
  render: () => ({
    setup() {
      return { icon: ICON }
    },
    template: `
      <div style="display:flex;flex-direction:column;gap:14px;max-width:460px">
        <div style="display:flex;align-items:center;gap:12px">
          <span style="width:200px;font-size:12px;color:#666">v-icon</span>
          <v-icon :icon="icon" />
        </div>

        <div style="display:flex;align-items:center;gap:12px">
          <span style="width:200px;font-size:12px;color:#666">v-btn icon / prepend-icon</span>
          <v-btn :icon="icon" size="small" variant="tonal" />
          <v-btn :prepend-icon="icon" variant="tonal">移動</v-btn>
        </div>

        <div style="font-size:12px;color:#666">v-text-field prepend / prepend-inner / append</div>
        <v-text-field :prepend-icon="icon" :prepend-inner-icon="icon" :append-icon="icon" label="入庫先を検索" density="compact" />

        <div style="display:flex;align-items:center;gap:12px">
          <span style="width:200px;font-size:12px;color:#666">v-chip prepend-icon</span>
          <v-chip :prepend-icon="icon">在庫移動</v-chip>
        </div>

        <div style="font-size:12px;color:#666">v-list-item prepend-icon</div>
        <v-list density="compact">
          <v-list-item :prepend-icon="icon" title="拠点間移動" subtitle="y:inventory-transfer" />
        </v-list>

        <div style="font-size:12px;color:#666">v-alert icon</div>
        <v-alert :icon="icon" type="info" text="y: アイコンが alert の icon でも解決される" />
      </div>
    `,
  }),
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Usage: Story = {}
