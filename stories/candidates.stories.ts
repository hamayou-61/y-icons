import type { Meta, StoryObj } from '@storybook/vue3'

/**
 * 候補プレビュー（選定用）。
 * `candidates/<name>--<n>.svg` を読み込み、アイコンごとに案を横並びで表示する。
 * 各アイコンの上段に **MDI 参照（手本）** を並置し、線の太さ・余白を見比べられる。
 * 採用したら icons/<name>.svg に移して確定（候補からは削除）する。
 */

interface CandidatesArgs {
  size: number
  color: string
}

interface Candidate {
  variant: number
  d: string
}

interface Reference {
  name: string
  d: string
}

// ローカルにある場合のみ読み込む（無ければ MDI 参照の並置をスキップ）。
const referenceModules = import.meta.glob('../candidates/references.json', {
  import: 'default',
  eager: true,
}) as Record<string, Record<string, Reference[]>>
const references: Record<string, Reference[]> = Object.values(referenceModules)[0] ?? {}

// candidates/ 配下の SVG を生文字列として読み込む（Vite）
const modules = import.meta.glob('../candidates/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>

const groups: Record<string, Candidate[]> = {}
for (const [path, svg] of Object.entries(modules)) {
  const file = path.split('/').pop()!.replace(/\.svg$/, '')
  const [name, variantStr] = file.split('--')
  const d = svg.match(/<path\b[^>]*\bd="([^"]+)"/)?.[1] ?? ''
  ;(groups[name] ??= []).push({ variant: Number(variantStr) || 0, d })
}
for (const name of Object.keys(groups)) {
  groups[name].sort((a, b) => a.variant - b.variant)
}
const ENTRIES = Object.entries(groups)

const meta = {
  title: 'icons/Candidates',
  argTypes: {
    size: { control: { type: 'number', min: 16, max: 96, step: 4 } },
    color: { control: 'select', options: ['', 'primary', 'secondary', 'error', 'warning', 'info', 'success'] },
  },
  args: { size: 40, color: '' },
  render: (args: CandidatesArgs) => ({
    setup() {
      const fillColor = args.color ? `rgb(var(--v-theme-${args.color}))` : 'currentColor'
      return { args, entries: ENTRIES, fillColor, references }
    },
    template: `
      <div v-if="entries.length === 0" style="color:#888">候補がありません（candidates/ にSVGを追加してください）。</div>
      <div v-else style="display:flex;flex-direction:column;gap:28px">
        <section v-for="[name, candidates] in entries" :key="name">
          <h3 style="font-size:14px;margin:0 0 8px;color:#333">{{ name }}</h3>

          <div v-if="references[name]" style="margin:0 0 12px;padding:8px 12px;background:#f7f7f9;border-radius:8px">
            <div style="font-size:11px;color:#888;margin-bottom:6px">MDI 参考（手本・線の太さ/余白を合わせる）</div>
            <div style="display:flex;flex-wrap:wrap;gap:16px">
              <div v-for="r in references[name]" :key="r.name" style="display:flex;flex-direction:column;align-items:center;gap:4px">
                <svg viewBox="0 0 24 24" :width="args.size" :height="args.size" :style="{ fill: fillColor, opacity:0.85 }" role="img" aria-hidden="true">
                  <path :d="r.d" />
                </svg>
                <span style="font-size:10px;color:#aaa">{{ r.name }}</span>
              </div>
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:12px">
            <div v-for="c in candidates" :key="c.variant"
              style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px;border:1px solid #e0e0e0;border-radius:8px;min-width:110px">
              <span style="font-size:12px;color:#888">案{{ c.variant }}</span>
              <div style="display:flex;align-items:flex-end;gap:10px">
                <svg viewBox="0 0 24 24" :width="args.size" :height="args.size" :style="{ fill: fillColor }" role="img" aria-hidden="true">
                  <path :d="c.d" />
                </svg>
                <!-- 16px 縮小版（潰れ/中空の抜けを実寸で確認） -->
                <div style="display:flex;flex-direction:column;align-items:center;gap:2px">
                  <svg viewBox="0 0 24 24" width="16" height="16" :style="{ fill: fillColor }" role="img" aria-hidden="true">
                    <path :d="c.d" />
                  </svg>
                  <span style="font-size:9px;color:#bbb">16px</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    `,
  }),
} satisfies Meta<CandidatesArgs>

export default meta
type Story = StoryObj<typeof meta>

export const Candidates: Story = {}
