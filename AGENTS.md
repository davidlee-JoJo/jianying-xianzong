# AGENTS.md

給在本專案工作的 AI 代理。**完整背景請先讀 `HANDOFF.md`**，這裡只列不能踩的規則。

## 專案

網頁版仙俠回合制 RPG《劍影仙蹤》，Vite 6 + TypeScript，無框架。
第 1～5 章主線＋三種結局可完整遊玩；276 筆美術素材已全部到位。
已完成 CG／章節字卡、商店／煉丹、延遲載入、動作圖比例校正與難度平衡。

## 指令

```bash
npm run dev        # 開發伺服器 :5173
npm run build      # tsc --noEmit && vite build（改完務必跑）
npm run manifest   # 改了 scripts/assets-data.mjs 才需要
npm run check      # 素材到位進度
npm run validate   # 劇情標籤／旗標／跨檔引用健檢
npm run sim        # 戰鬥平衡模擬（--runs=400 --only=ch03）
npm run bbox       # 重新量測動作圖比例（改 atlas 後）
npm run atlas      # 逐幀 PNG 合成 sprite sheet
npm run atlas:single # 單張圖 → 正確 atlas（去背、切格、產生動作）
npm run alpha      # 立繪／圖示／UI 圖示去白底
```

## 硬規則

1. **不要引入前端框架**（React/Vue）。UI 是原生 DOM，場景與特效用 Canvas。
2. **座標一律用 0~1 歸一化值**，繪製時才乘上寬高。
3. **不要移除 `runScript` 的 try/finally**，否則劇情出錯會讓玩家永久卡住。
4. **manifest 的 key 是檔名**（`bg_ch01_village_day`），不是素材編號（`A02`）。
5. **缺圖必須能跑**：`Assets.get()` 永遠要回傳可畫的東西，不要改成 throw。
6. **特效素材是黑底**，用 `mix-blend-mode: screen` 疊加，不要當白底去背。
7. **地圖可走區 `walk` 留在 y 0.36～0.72**，對話框佔底部 22%。
8. **內容改 JSON 不改程式**：`public/data/*.json` 是資料驅動的入口。
9. 改完 TS 一定要 `npx tsc --noEmit` 通過（`noUnusedLocals` 是開的）。
10. 中文註解、繁體中文 UI 文案，維持現有風格。
11. **不要改回一次載入全部素材**：`assets.load()` 只載 manifest 與標題圖，其餘靠 `get()`／`ensure()`。
12. **DOM 背景先 `ensure`**：立繪、圖示用 `cssUrl` 前先 `ensureMany`，否則會停在佔位圖。
13. **改完 atlas 要跑 `npm run bbox`**，否則攻擊／施法姿勢的角色會變小。
14. **隊伍上限 3 人**：劇情 `join` 前先 `leave`，順序反了會拒絕加入。
15. **敗北恢復 50% 是刻意的**，不要改回只留 1 HP（會造成死亡螺旋）。

## 檔案職責

| 檔案 | 負責 |
|---|---|
| `src/main.ts` | 流程控制、劇情執行、模式切換 |
| `src/battle/battle.ts` | 回合制戰鬥（最大檔） |
| `src/world/scene.ts` | 地圖、A*、互動 |
| `src/assets/loader.ts` | 資源與 sprite sheet（延遲載入） |
| `src/game/state.ts` | 隊伍、背包、旗標 |
| `src/ui/cinematic.ts` | CG、章節字卡 |
| `src/ui/shop.ts` | 商店買入／賣出 |
| `public/data/*.json` | 全部遊戲內容（含 shops／recipes） |

## 除錯

```js
__jyxz.state / .flags() / .give() / .join() / .talk() / .battle() / .scene().load()
__jyxz.assets.stats()   // { total, loaded, missing, pending }
```

## 完成定義

改動後至少確認：
- `npx tsc --noEmit` 無錯
- `npm run validate` 無錯
- `npm run dev` 開啟無 console error
- 能從標題 → 新遊戲 → 走到村長 → 對話 → 進竹林 → 打完妖狼王
- 改到後期內容時，順手確認章節轉場與 `cg`／`card` 演出
