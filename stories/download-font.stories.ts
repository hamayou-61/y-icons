import type { Meta, StoryObj } from '@storybook/vue3'
// ビルド成果物（dist/font/）をダウンロード用 URL として読み込む。
// ※ 事前に `npm run build`（build:font）で dist/font/ が生成されている必要がある。
import ttfUrl from '../dist/font/y-icons.ttf?url'
import woffUrl from '../dist/font/y-icons.woff?url'
import woff2Url from '../dist/font/y-icons.woff2?url'
import cssUrl from '../dist/font/y-icons.css?url'

/**
 * アイコンフォントのダウンロード。
 * ここから `y-icons.ttf` を落として OS/Figma にインストールすれば、
 * ギャラリーの「グリフをコピー」→ Figma 貼り付けでアイコンが使える。
 */

interface FontFile {
  url: string
  file: string
  note: string
}

const FILES: FontFile[] = [
  { url: ttfUrl, file: 'y-icons.ttf', note: 'OS/Figma にインストールする本体' },
  { url: woff2Url, file: 'y-icons.woff2', note: 'Web配信用（軽量）' },
  { url: woffUrl, file: 'y-icons.woff', note: 'Web配信用（互換）' },
  { url: cssUrl, file: 'y-icons.css', note: 'Web/ERB 用（@font-face＋yicon クラス）' },
]

const meta = {
  title: 'DownloadFont',
  render: () => ({
    setup() {
      return { files: FILES }
    },
    template: `
      <div style="max-width:560px">
        <h3 style="font-size:16px;margin:0 0 4px">アイコンフォントのダウンロード</h3>
        <p style="font-size:13px;color:#666;margin:0 0 16px">
          <b>y-icons.ttf</b> を落として OS / Figma にインストール → ギャラリーの「グリフをコピー」→ Figma に貼り付けでアイコンが使えます。
        </p>
        <div style="display:flex;flex-direction:column;gap:8px">
          <a v-for="f in files" :key="f.file" :href="f.url" :download="f.file"
            style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid #e0e0e0;border-radius:8px;text-decoration:none;color:#1976d2">
            <span style="font-weight:600">{{ f.file }}</span>
            <span style="font-size:12px;color:#888">{{ f.note }}</span>
            <span style="font-size:12px;color:#1976d2">⬇ ダウンロード</span>
          </a>
        </div>
      </div>
    `,
  }),
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const DownloadFont: Story = { name: 'DownloadFont' }
