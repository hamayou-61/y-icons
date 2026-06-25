/**
 * SVGO 設定（アイコン正規化用）。
 *
 * - viewBox は保持（24×24 を維持）
 * - パスデータの座標は小数2桁に丸める（散らかりを防ぐ）
 * - path の fill 属性は除去（currentColor を効かせる）
 *
 * 外部由来（Iconify / Recraft / Figma 書き出し）の SVG をこの設定で通すと、
 * 仕様（単一path・fillなし・24グリッド）へ寄せやすくなる。
 */
export default {
  multipass: true,
  plugins: [
    {
      name: 'preset-default',
      params: {
        overrides: {
          removeViewBox: false,
          convertPathData: { floatPrecision: 2 },
          cleanupNumericValues: { floatPrecision: 2 },
        },
      },
    },
    { name: 'removeAttrs', params: { attrs: 'path:fill' } },
  ],
}
