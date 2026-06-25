#!/usr/bin/env node

/**
 * SoT（icons/ 配下のSVG群）から Figma 用アイコンフォントを生成する（リガチャ対応）。
 *
 * 各グリフに2つのアクセス方法を持たせる:
 *   1. PUA コードポイント（例: U+F102）… 互換・直接挿入用
 *   2. **リガチャ**（アイコン名そのもの。例: "inventory-transfer"）
 *      → Figma/エディタで **名前を打つとアイコンに変わる**（MDIより楽）
 *
 * 出力（dist/font/）: y-icons.ttf / .woff / .woff2 / .css ＋ codepoints.json 更新。
 *
 * 内部: svgicons2svgfont（SVGフォント＋リガチャ）→ svg2ttf → ttf2woff / ttf2woff2。
 * コードポイントは リポ直下 codepoints.json で固定（追記専用）。
 */

import SVGIcons2SVGFontStream from 'svgicons2svgfont'
import svg2ttf from 'svg2ttf'
import ttf2woff from 'ttf2woff'
import ttf2woff2 from 'ttf2woff2'
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, createReadStream, copyFileSync } from 'node:fs'
import { resolve, dirname, join, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const ICONS_DIR = join(ROOT, 'icons')
const FONT_OUT = join(ROOT, 'dist', 'font')
const CODEPOINTS_SRC = join(ROOT, 'codepoints.json')

const FONT_NAME = 'y-icons'
const START_CODEPOINT = 0xf101 // PUA 開始

const loadCodepoints = () => {
  if (!existsSync(CODEPOINTS_SRC)) return {}
  try {
    return JSON.parse(readFileSync(CODEPOINTS_SRC, 'utf8'))
  } catch {
    console.warn('[build-font] codepoints.json の解析に失敗。空から開始します。')
    return {}
  }
}

/** SVG群から SVGフォント文字列を生成（各グリフに PUA＋名前リガチャを付与） */
const buildSvgFont = (icons) =>
  new Promise((resolve, reject) => {
    const stream = new SVGIcons2SVGFontStream({
      fontName: FONT_NAME,
      normalize: true,
      fontHeight: 1000,
      log: () => {},
    })
    let out = ''
    stream.on('data', (chunk) => {
      out += chunk
    })
    stream.on('end', () => resolve(out))
    stream.on('error', reject)

    for (const { name, file, codepoint } of icons) {
      const glyph = createReadStream(file)
      // unicode 配列: [PUA文字, 名前リガチャ]。複数文字の文字列はリガチャ扱いになる。
      glyph.metadata = { unicode: [String.fromCodePoint(codepoint), name], name }
      stream.write(glyph)
    }
    stream.end()
  })

const toHex = (cp) => cp.toString(16)

const buildCss = (cps, names) => {
  const face = `@font-face {
  font-family: "${FONT_NAME}";
  src: url("./${FONT_NAME}.woff2") format("woff2"),
       url("./${FONT_NAME}.woff") format("woff"),
       url("./${FONT_NAME}.ttf") format("truetype");
  font-weight: normal;
  font-style: normal;
}
.yicon {
  font-family: "${FONT_NAME}";
  font-style: normal;
  font-weight: normal;
  line-height: 1;
  text-transform: none;
  letter-spacing: normal;
  /* リガチャを有効化（名前を打つとアイコンに変わる） */
  font-feature-settings: "liga" 1;
  -webkit-font-feature-settings: "liga" 1;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
}
`
  const classes = names
    .map((n) => `.yicon-${n}:before { content: "\\${toHex(cps[n])}"; }`)
    .join('\n')
  return face + classes + '\n'
}

const main = async () => {
  if (!existsSync(FONT_OUT)) mkdirSync(FONT_OUT, { recursive: true })

  const files = readdirSync(ICONS_DIR).filter((f) => f.endsWith('.svg')).sort()
  if (files.length === 0) {
    console.error('[build-font] icons/ に SVG がありません。')
    process.exit(1)
  }
  const names = files.map((f) => basename(f, '.svg'))

  // コードポイント割当（既存維持・新規のみ追記）
  const cps = { ...loadCodepoints() }
  const used = new Set(Object.values(cps))
  let next = START_CODEPOINT
  for (const name of names) {
    if (!cps[name]) {
      while (used.has(next)) next++
      cps[name] = next
      used.add(next)
      next++
    }
  }

  const icons = names.map((name) => ({ name, file: join(ICONS_DIR, `${name}.svg`), codepoint: cps[name] }))
  const svgFont = await buildSvgFont(icons)
  const ttf = Buffer.from(svg2ttf(svgFont, { description: 'y-icons custom icons (with ligatures)' }).buffer)
  const woffOut = ttf2woff(new Uint8Array(ttf))
  const woff = Buffer.from(woffOut.buffer ?? woffOut)
  const woff2 = ttf2woff2(ttf)

  writeFileSync(join(FONT_OUT, `${FONT_NAME}.ttf`), ttf)
  writeFileSync(join(FONT_OUT, `${FONT_NAME}.woff`), woff)
  writeFileSync(join(FONT_OUT, `${FONT_NAME}.woff2`), woff2)
  writeFileSync(join(FONT_OUT, `${FONT_NAME}.css`), buildCss(cps, names))

  // 安定割当を更新（コミット対象）。dist にも同梱。
  writeFileSync(CODEPOINTS_SRC, JSON.stringify(cps, null, 2) + '\n')
  copyFileSync(CODEPOINTS_SRC, join(FONT_OUT, 'codepoints.json'))

  console.log(`[build-font] ${names.length} 個のアイコンから ${FONT_NAME} を生成（リガチャ対応）: ${names.join(', ')}`)
  console.log('[build-font] Figma: 名前を打つ（例 "inventory-transfer"）とアイコンに変わります。')
}

main().catch((err) => {
  console.error('[build-font] 生成に失敗しました:', err)
  process.exit(1)
})
