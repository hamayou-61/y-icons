#!/usr/bin/env node

/**
 * SoT（icons/ 配下のSVG群）から、コード用の成果物を生成する。
 *
 * 入力: icons/<name>.svg（24×24・単一path・fillなし＝currentColor 前提）
 * 出力:
 *   - src/registry.generated.ts … name→d の map（adapters / index が import する）
 *   - dist/svg/<name>.svg        … 生SVG（そのまま配布）
 *   - dist/registry.json         … name→d の JSON（FW非依存の消費用）
 *
 * 各SVGは仕様を満たすか検証する（単一path・transform/fill/stroke 無し・viewBox 0 0 24 24）。
 * 違反があればエラーで停止する（SoTを常に仕様準拠に保つ）。
 *
 * さらに“測れる”ジオメトリ衛生を警告レベルで可視化する（停止はしない）:
 *   - 描画範囲(bbox)が 24×24 内 / ライブエリア(2〜22) 食い込み
 *   - 小数の散らかり（0.5dpスナップ漏れ）/ パス複雑度（16px可読性の近似）
 *   - bbox 実寸・光学中心(12,12)からのオフセット（metrics 行）
 * → AIの自己チェック（fail-first）に使う。
 */

import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { resolve, dirname, join, basename } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { optimize } from 'svgo'
import svgPathBounds from 'svg-path-bounds'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const ICONS_DIR = join(ROOT, 'icons')
const DIST_DIR = join(ROOT, 'dist')
const DIST_SVG_DIR = join(DIST_DIR, 'svg')
const REGISTRY_TS = join(ROOT, 'src', 'registry.generated.ts')
const REGISTRY_JSON = join(DIST_DIR, 'registry.json')

// SVGO 設定を読み込む（座標丸め・fill除去などの正規化）
const svgoConfig = (await import(pathToFileURL(join(ROOT, 'svgo.config.mjs')).href)).default

// バウンディングボックスの許容範囲（24グリッド ± わずかな余裕）
const BBOX_MIN = -0.5
const BBOX_MAX = 24.5

// ジオメトリ衛生（fail-first 検証の“測れる”指標）の閾値
const DECIMALS_MAX = 2 // 座標の小数は2桁まで（0.5dpスナップ前提。3桁以上は散らかり）
const COMPLEXITY_WARN = 70 // パスコマンド数。多すぎると 16px で潰れやすい（可読性の近似）
const MIN_FEATURE = 1.0 // bbox が 24 に対し極端に小さい等の異常検知用（dp）

/** SVG 文字列から d を取り出し、仕様を検証する */
const extractPath = (name, svg) => {
  const paths = svg.match(/<path\b[^>]*>/g) ?? []
  if (paths.length !== 1) {
    throw new Error(`[${name}] <path> は1つだけにしてください（${paths.length}個検出）。複合形状は d 内のサブパスで表現する。`)
  }
  if (/\btransform=/.test(svg)) throw new Error(`[${name}] transform は使用禁止です。`)
  if (/\bfill=/.test(svg)) throw new Error(`[${name}] fill は書かないでください（currentColor を効かせる）。`)
  if (/\bstroke=/.test(svg)) throw new Error(`[${name}] stroke は使用禁止です（塗りで表現する）。`)
  if (/<g\b/.test(svg)) throw new Error(`[${name}] <g> は使用禁止です。`)

  const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1]
  if (viewBox !== '0 0 24 24') throw new Error(`[${name}] viewBox は "0 0 24 24" 固定です（検出: "${viewBox ?? 'なし'}"）。`)

  const d = paths[0].match(/\bd="([^"]+)"/)?.[1]
  if (!d) throw new Error(`[${name}] <path> に d 属性がありません。`)
  if (/[\r\n]/.test(d)) throw new Error(`[${name}] d は改行なしの1行にしてください。`)
  return d
}

/** ジオメトリlint: パスのバウンディングボックスが 24×24 グリッド内か検証する */
const lintGeometry = (name, d) => {
  let bounds
  try {
    bounds = svgPathBounds(d) // [minX, minY, maxX, maxY]
  } catch (e) {
    throw new Error(`[${name}] d を解析できませんでした: ${e.message}`)
  }
  const [minX, minY, maxX, maxY] = bounds
  if (minX < BBOX_MIN || minY < BBOX_MIN || maxX > BBOX_MAX || maxY > BBOX_MAX) {
    throw new Error(
      `[${name}] 描画範囲が 24×24 グリッドを超えています: bbox=[${minX.toFixed(1)}, ${minY.toFixed(1)}, ${maxX.toFixed(1)}, ${maxY.toFixed(1)}]`,
    )
  }
  // ライブエリア（2〜22）に対する助言（停止はしない）
  if (minX < 1 || minY < 1 || maxX > 23 || maxY > 23) {
    console.warn(`[build-set] [${name}] 余白(2dp)に食い込んでいます: bbox=[${minX.toFixed(1)}, ${minY.toFixed(1)}, ${maxX.toFixed(1)}, ${maxY.toFixed(1)}]`)
  }
  return bounds
}

/**
 * ジオメトリ衛生lint（fail-first の“測れる”指標。停止はせず警告で可視化する）。
 * - 小数の散らかり: 座標小数が DECIMALS_MAX 桁超 → 0.5dp スナップ漏れの疑い
 * - 複雑度: パスコマンド数。多いほど 16px で潰れやすい（可読性の近似）
 * - 中心オフセット/サイズ: グリッド中心(12,12)からのズレと bbox 実寸を数値提示
 */
const lintHygiene = (name, d, bounds) => {
  // 数値トークンを抽出（指数表記は使わない前提）
  const nums = d.match(/-?\d*\.\d+|-?\d+/g) ?? []
  const sloppy = nums.filter((t) => {
    const dot = t.indexOf('.')
    return dot >= 0 && t.length - dot - 1 > DECIMALS_MAX
  })
  if (sloppy.length) {
    const sample = [...new Set(sloppy)].slice(0, 6).join(', ')
    console.warn(
      `[build-set] [${name}] 小数が散らかっています（${DECIMALS_MAX}桁超 ${sloppy.length}個）: ${sample} … 0.5dp 刻みにスナップを。`,
    )
  }

  const commands = (d.match(/[a-zA-Z]/g) ?? []).length
  if (commands > COMPLEXITY_WARN) {
    console.warn(
      `[build-set] [${name}] パスが複雑です（コマンド ${commands}個 > ${COMPLEXITY_WARN}）。16px で潰れやすいので簡素化を検討。`,
    )
  }

  const [minX, minY, maxX, maxY] = bounds
  const w = maxX - minX
  const h = maxY - minY
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const offX = cx - 12
  const offY = cy - 12
  if (w < MIN_FEATURE || h < MIN_FEATURE) {
    console.warn(`[build-set] [${name}] 描画が極端に小さい/細い: size=${w.toFixed(1)}×${h.toFixed(1)}dp。`)
  }
  if (Math.abs(offX) > 1 || Math.abs(offY) > 1) {
    console.warn(
      `[build-set] [${name}] 中心が (12,12) からズレています: center=(${cx.toFixed(1)}, ${cy.toFixed(1)}) offset=(${offX.toFixed(1)}, ${offY.toFixed(1)})。光学中心を確認。`,
    )
  }
  // 数値メトリクス（情報）: size・center・複雑度
  console.log(
    `[build-set] [${name}] metrics: size=${w.toFixed(1)}×${h.toFixed(1)}dp center=(${cx.toFixed(1)},${cy.toFixed(1)}) cmds=${commands} decimals>${DECIMALS_MAX}=${sloppy.length}`,
  )
}

const files = readdirSync(ICONS_DIR).filter((f) => f.endsWith('.svg')).sort()
if (files.length === 0) {
  console.error('[build-set] icons/ に SVG がありません。')
  process.exit(1)
}

// dist/svg を作り直す
rmSync(DIST_SVG_DIR, { recursive: true, force: true })
mkdirSync(DIST_SVG_DIR, { recursive: true })

/** @type {Record<string,string>} */
const registry = {}
for (const file of files) {
  const name = basename(file, '.svg')
  const raw = readFileSync(join(ICONS_DIR, file), 'utf8')

  // SVGO で正規化（座標丸め・fill除去）。失敗時は元のSVGで続行。
  let normalized = raw
  try {
    const result = optimize(raw, { ...svgoConfig, path: file })
    if (result.data) normalized = result.data
  } catch (e) {
    console.warn(`[build-set] [${name}] SVGO 正規化に失敗（元SVGで継続）: ${e.message}`)
  }

  const d = extractPath(name, normalized)
  const bounds = lintGeometry(name, d)
  lintHygiene(name, d, bounds)
  registry[name] = d
  // 正規化済みSVGを配布物として書き出す
  writeFileSync(join(DIST_SVG_DIR, file), normalized)
}

const names = Object.keys(registry)

// src/registry.generated.ts
const entries = names.map((n) => `  ${JSON.stringify(n)}: ${JSON.stringify(registry[n])},`).join('\n')
const ts = `/* 自動生成ファイル。直接編集しないこと（SoT は icons/ 配下の SVG）。
 * 生成: npm run build:set */
export const yIconPaths: Record<string, string> = {
${entries}
}

export type YIconName = keyof typeof yIconPaths
`
if (!existsSync(dirname(REGISTRY_TS))) mkdirSync(dirname(REGISTRY_TS), { recursive: true })
writeFileSync(REGISTRY_TS, ts)

// dist/registry.json
writeFileSync(REGISTRY_JSON, JSON.stringify(registry, null, 2))

console.log(`[build-set] ${names.length} 個のアイコンを処理しました: ${names.join(', ')}`)
console.log(`[build-set] 出力: src/registry.generated.ts, dist/svg/, dist/registry.json`)
