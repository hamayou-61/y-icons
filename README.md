# y-icons

MDI に不足するアイコンを補う独自アイコンパッケージ。1 つの SVG から
**Vue/Vuetify・HTML/CSS・Figma** の 3 経路で使える（MDI 互換：24dp グリッド・単一 `<path>`・`currentColor`）。

[![npm](https://img.shields.io/npm/v/y-icons.svg)](https://www.npmjs.com/package/y-icons)

---

## インストール

```bash
npm install y-icons      # または yarn add y-icons
```

---

## 使い方（3 経路）

### 1. Vue / Vuetify

```ts
import { vuetifyIcons } from 'y-icons/vuetify'
createVuetify({ icons: vuetifyIcons })
```

```vue
<v-icon icon="y:inventory-transfer" />
<!-- v-icon 以外の全 icon プロパティでも同じ書き方で動く -->
<v-text-field prepend-icon="y:inventory-transfer" />
<v-btn :icon="'y:inventory-transfer'" />
```

既存の `mdi` セットと共存する（`mdi-*` はそのまま、`y:` が独自アイコン）。

FW 非依存に使う場合：

```ts
import { yIconPaths, yIconNames } from 'y-icons'  // name→d の map ／ 名前一覧
```

個別の生 SVG は `y-icons/svg/<name>.svg` から参照できる。

### 2. プレーン HTML / CSS（アイコンフォント）

Vuetify を介さない場所（素の HTML、各種テンプレートエンジン等）では、同梱の
`y-icons/font/y-icons.css`（フォント実体 `y-icons.woff2` なども `y-icons/font/` に同梱）を読み込み：

```html
<i class="yicon yicon-inventory-transfer"></i>      <!-- クラス -->
<span class="yicon">inventory-transfer</span>        <!-- 名前リガチャ（ブラウザのみ） -->
```

### 3. Figma

アイコンフォントをインストールして使う（MDI(pictogrammers) と同じ運用）：

| 方法 | Figma 結果 | フォント要否 |
|---|---|---|
| **グリフを貼り付け** | テキスト（`font-family: y-icons` ＋ PUA 文字）でアイコン表示 | **要インストール** |
| **SVG を貼り付け** | ベクター図形（`<svg fill="currentColor">`） | 不要 |

フォント実体（`y-icons.ttf` / `.woff` / `.woff2`）とチートシート（`y-icons.html`）は
パッケージの `y-icons/font/` 配下、または [GitHub Releases](https://github.com/hamayou-61/y-icons/releases) から入手できる。

---

## 設計仕様（参考）

収録アイコンは Material Design アイコン規格（24dp グリッド／キーライン）に準拠：

| 項目 | 値 |
|---|---|
| グリッド | 24×24 dp（viewBox `0 0 24 24` 固定） |
| ライブエリア / 余白 | 中身 ~20×20dp（座標 2〜22）、外周 2dp padding |
| ストローク幅 | 2dp（中空は外形＋内形の逆回りサブパスで表現） |
| 形式 | 単一 `<path>` ／ `fill` を書かない（`currentColor`） |

---

## ライセンス

[MIT](LICENSE)
