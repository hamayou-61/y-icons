import type { Meta, StoryObj } from '@storybook/vue3'
import { yIconPaths } from '../src'
import codepoints from '../codepoints.json'

/**
 * 本登録済みアイコン（`y:` セット）のギャラリー。
 * SoT（icons/ 配下のSVG）から生成された registry を、実際の Vuetify アダプタ経由で描画する。
 */

interface GalleryArgs {
  size: number
  color: string
}

const NAMES = Object.keys(yIconPaths).sort()

const meta = {
  title: 'CustomIcons',
  argTypes: {
    size: { control: { type: 'number', min: 16, max: 96, step: 4 } },
    color: { control: 'select', options: ['', 'primary', 'secondary', 'error', 'warning', 'info', 'success'] },
  },
  args: { size: 32, color: '' },
  render: (args: GalleryArgs) => ({
    setup() {
      // Figma 貼り付け用の SVG 文字列を生成（fill: currentColor で Figma 側でも色変更可）
      const svgFor = (name: string) =>
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${yIconPaths[name]}" fill="currentColor"/></svg>`

      const copySvg = async (name: string) => {
        try {
          await navigator.clipboard.writeText(svgFor(name))
        } catch {
          // クリップボード非対応環境では握りつぶす（プレビュー用途のため）
        }
      }

      // MDI の「Copy Glyph」相当：PUA文字を y-icons フォント指定つきでコピー。
      // Figma に貼ると y-icons フォントのテキストになる（要フォントインストール）。
      const cps = codepoints as Record<string, number>
      const copyGlyph = async (name: string) => {
        const char = String.fromCodePoint(cps[name])
        const html = `<span style="font-family:'y-icons'">${char}</span>`
        try {
          await navigator.clipboard.write([
            new ClipboardItem({
              'text/plain': new Blob([char], { type: 'text/plain' }),
              'text/html': new Blob([html], { type: 'text/html' }),
            }),
          ])
        } catch {
          try {
            await navigator.clipboard.writeText(char)
          } catch {
            // 握りつぶす（プレビュー用途のため）
          }
        }
      }

      return { args, names: NAMES, copySvg, copyGlyph }
    },
    template: `
      <div v-if="names.length === 0" style="color:#888">アイコンがありません（icons/ にSVGを追加してください）。</div>
      <div v-else style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:12px">
        <div v-for="name in names" :key="name"
          style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px;border:1px solid #e0e0e0;border-radius:8px">
          <v-icon :icon="'y:' + name" :size="args.size" :color="args.color || undefined" />
          <span style="font-size:12px;color:#555;word-break:break-all;text-align:center">y:{{ name }}</span>
          <div style="display:flex;flex-direction:column;gap:4px;width:100%">
            <button type="button" @click="copyGlyph(name)"
              style="font-size:11px;color:#1976d2;background:none;border:1px solid #cfe0f5;border-radius:4px;padding:2px 8px;cursor:pointer">
              グリフをコピー
            </button>
            <button type="button" @click="copySvg(name)"
              style="font-size:11px;color:#1976d2;background:none;border:1px solid #cfe0f5;border-radius:4px;padding:2px 8px;cursor:pointer">
              SVGをコピー
            </button>
          </div>
        </div>
      </div>
    `,
  }),
} satisfies Meta<GalleryArgs>

export default meta
type Story = StoryObj<typeof meta>

export const CustomIcons: Story = { name: 'CustomIcons' }
