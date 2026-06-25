/**
 * `y-icons` のフレームワーク非依存エントリ。
 *
 * - `yIconPaths`: name → SVG path の `d`（24×24・currentColor 前提）
 * - 個別の生 SVG は `y-icons/svg/<name>.svg` から参照できる
 * - Vuetify 用アダプタは `y-icons/vuetify` を使う
 */
export { yIconPaths } from './registry.generated.js'
export type { YIconName } from './registry.generated.js'

/** 登録済みアイコン名の一覧 */
import { yIconPaths } from './registry.generated.js'
export const yIconNames: string[] = Object.keys(yIconPaths)
