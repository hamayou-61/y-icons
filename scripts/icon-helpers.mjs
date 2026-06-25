/**
 * アイコン d 生成の補助（任意ツール）。
 *
 * 目的: 「座標を当てない・計算する」原則の実体化。LLM が x=14.7 を“推測”せず、
 * 24×24 グリッド前提の関数で**主要点を計算**してから d を組む。
 *
 * 使い方（例）: 値を確かめてから手で d に組み込む / そのまま連結する。
 *   node -e "import('./scripts/icon-helpers.mjs').then(h=>{ \
 *     console.log(h.circle(12,12,10)); console.log(h.arrow(4,12,20,12,3)); })"
 *
 * 規約: viewBox 0 0 24 24 / 中心(12,12) / ライブエリア 2〜22 / 帯幅 2dp / 0.5dp スナップ。
 * すべて currentColor 塗りの単一 path 前提（fill/stroke は書かない）。
 */

/** 0.5dp 刻みにスナップ（小数の散らかりを防ぐ） */
export const snap = (n, step = 0.5) => {
  const v = Math.round(n / step) * step
  // -0 や 12.0 を 12 に、12.5 はそのまま
  return Number(v.toFixed(2))
}

const s = snap
const rad = (deg) => (deg * Math.PI) / 180

/** 極座標 → 直交座標（中心 cx,cy / 半径 r / 角度deg, 0°=右, CCW+） */
export const polar = (cx, cy, r, deg) => [s(cx + r * Math.cos(rad(deg))), s(cy - r * Math.sin(rad(deg)))]

/** 真円（外形のみ）。中空にしたい場合は band() を使う。 */
export const circle = (cx, cy, r) => {
  ;[cx, cy, r] = [s(cx), s(cy), s(r)]
  return `M${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}Z`
}

/** リング（中空円）。外半径 ro・内半径 ri を逆回りにして帯幅 = ro-ri 一定。 */
export const ring = (cx, cy, ro, ri) => {
  ;[cx, cy, ro, ri] = [s(cx), s(cy), s(ro), s(ri)]
  // 外形 CW + 内形 CCW（even-odd ではなく nonzero 逆回りで抜く）
  return (
    `M${cx - ro} ${cy}A${ro} ${ro} 0 1 0 ${cx + ro} ${cy}A${ro} ${ro} 0 1 0 ${cx - ro} ${cy}Z` +
    `M${cx - ri} ${cy}A${ri} ${ri} 0 1 1 ${cx + ri} ${cy}A${ri} ${ri} 0 1 1 ${cx - ri} ${cy}Z`
  )
}

/** 角丸長方形（外形のみ）。x,y=左上 / w,h / r=角丸 */
export const roundedRect = (x, y, w, h, r = 2) => {
  ;[x, y, w, h, r] = [s(x), s(y), s(w), s(h), s(r)]
  return (
    `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}` +
    `A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}` +
    `V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
  )
}

/** 太さ w(=2dp 既定) の直線帯（始点→終点）。塗りで線を表現する。 */
export const band = (x1, y1, x2, y2, w = 2) => {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy) || 1
  const nx = (-dy / len) * (w / 2)
  const ny = (dx / len) * (w / 2)
  const p = (px, py) => `${s(px)} ${s(py)}`
  return `M${p(x1 + nx, y1 + ny)}L${p(x2 + nx, y2 + ny)}L${p(x2 - nx, y2 - ny)}L${p(x1 - nx, y1 - ny)}Z`
}

/** 矢印（幹=band 幅w ＋ 三角ヘッド）。head=ヘッドの一辺長。 */
export const arrow = (x1, y1, x2, y2, w = 2, head = 5) => {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  // 幹は頭の付け根まで
  const bx = x2 - ux * head
  const by = y2 - uy * head
  const nx = -uy
  const ny = ux
  const p = (px, py) => `${s(px)} ${s(py)}`
  const tip = p(x2, y2)
  const left = p(bx + nx * (head / 2), by + ny * (head / 2))
  const right = p(bx - nx * (head / 2), by - ny * (head / 2))
  return band(x1, y1, bx, by, w) + `M${tip}L${left}L${right}Z`
}
