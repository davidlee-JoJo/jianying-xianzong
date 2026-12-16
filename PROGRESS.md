# PROGRESS.md — 素材 276/276 ＋ 系統打磨

> 最後更新：2026-12-15
> 新視窗接手時，請依序讀：`HANDOFF.md` → `AGENTS.md` → 本文件。

---

## 0. 一句話現況

**素材 276 / 276（100%），第 1～5 章可完整遊玩。**
本輪補上：CG／章節字卡、商店／煉丹、延遲載入（開機不再載 834 MB）、
動作圖比例校正、難度模擬與平衡調整、內容健檢工具。
`npm run build` 通過，瀏覽器實測無 console error。

---

## 1. 目前可執行狀態

| 項目 | 狀態 |
|---|---|
| 專案路徑 | `C:\Users\David-L14\Desktop\opencode_project\Project05` |
| `npm run dev` | 可跑 |
| `npm run build` | 通過（`tsc --noEmit` + `vite build`） |
| `npm run validate` | 通過（標籤／旗標／跨檔引用 0 錯） |
| `npm run check` | 276 / 276 |
| 瀏覽器 console | 無 error |
| 章節內容 | 第 1～5 章主線＋三種結局 |
| 載入策略 | **延遲載入**：開機只載 manifest＋標題 2 張圖 |
| 實測載入量 | 完整跑一輪（含五章轉場與三結局）約 60 / 276 張 |
| `public/assets` | 276 個素材檔＋`manifest.json`＋`anim-scale.json`，約 834 MB |

---

## 2. 本輪完成的工作

### 2.1 CG／章節字卡

- 新增 `src/ui/cinematic.ts`：全畫面 CG 與章節字卡，支援淡入淡出、點擊跳過。
- 新增劇情指令：
  - `{ "t": "cg", "id": "cg_...", "caption": "..." }`：預設等玩家點擊。
  - `{ "t": "card", "id": "ui_chapter_0X", "title": "第X章", "sub": "章名" }`：預設自動 2.4 秒。
- 地圖新增 `enter: { script, flag }`：第一次進入時自動播出入場演出。
- 已接入：
  - 第一章開場：`cg_ch01_awaken` → `ui_chapter_01`
  - 第二～五章進場：章節字卡
  - 第二章渡口：`cg_ch02_boat`
  - 第三章劍冢：`cg_ch03_trial`
  - 第四章祭壇：`cg_ch04_altar`
  - 第五章最終戰：`cg_ch05_final`
  - 三結局：`cg_ending_a/b/c`

### 2.2 商店／煉丹

- `public/data/shops.json`：6 間商店（青石藥鋪、臨水客棧、神秘商人、蜀山丹房、苗寨行商、玄真）。
- `public/data/recipes.json`：8 帖煉丹配方（金創藥、回氣丹、大力丸、龜息丹、清心散、還魂香、續命丹、九轉還魂丹）。
- `src/ui/shop.ts`：買入／賣出，金錢與持有數量即時更新，Esc 關閉。
- 選單新增「煉丹」頁籤：材料不足或金錢不夠時按鈕停用。
- 新增 `{ "t": "heal" }`：全隊回滿，放在藥鋪／客棧／丹房／族長／玄真等休息點。
- 修正重複領取：藥鋪、客棧、長老、族長、玄真、柳如煙的贈禮都加上旗標。

### 2.3 效能：延遲載入

- `src/assets/loader.ts` 改寫：
  - 開機只抓 `manifest.json`、`anim-scale.json`、`bg_title`、`ui_logo`。
  - `get(id)` 第一次被畫到時自動排入佇列，先回傳佔位圖，載入完成後自動替換。
  - 新增 `ensure(id)` / `ensureMany(ids)` / `request(id)` / `isSettled(id)`。
  - 佇列同時最多 6 張，避免一次打爆連線與記憶體。
- 場景、戰鬥、選單、對話、商店都改成就地預載需要的圖。
- 實測：開機 2 張；完整跑完五章＋三結局約 60 張。

### 2.4 動作圖比例校正

- 新增 `scripts/measure-battle-bbox.mjs`（`npm run bbox`）：
  - 逐幀量測我方戰鬥 atlas 的 alpha 邊界框高度。
  - 以 idle 為基準，算出攻擊／施法／受擊要放大多少。
  - 產出 `public/assets/anim-scale.json`。
- `drawFrame` 會依 `anim-scale.json` 調整該動作的繪製高度。
- 目前 8 張 atlas 需要校正，例如：
  - 楚雲澈攻擊 ×1.31、蘇綰攻擊 ×1.28、柳如煙攻擊 ×1.40、玄真攻擊 ×1.38。

### 2.5 完整遊玩 QA／難度平衡

- 新增 `scripts/validate-data.mjs`（`npm run validate`）：
  - 檢查 `goto` / `if` / `battle.win/lose` 的標籤是否存在。
  - 檢查 `give` 道具、`join` 角色、`battle` 遭遇、`shop` 商店、`cg/card` 素材。
  - 檢查地圖出口、NPC 劇本、商店商品、煉丹材料。
  - 檢查「有讀取但沒設定」的旗標。
- 新增 `scripts/sim-battles.mjs`（`npm run sim`）：
  - 用與 `battle.ts` 相同的傷害／行動序／狀態公式，對每個遭遇跑蒙地卡羅。
  - 輸出勝率、平均回合、剩餘生命。
- 實際修正：
  - `dagger_flurry` 原本 3 段 × 1.9 倍（合計 5.7 倍），改成 3 段 × 0.8 倍（合計 2.4 倍）。
  - 一般敵人血量／攻擊上調，讓戰鬥有 4～6 回合。
  - Boss 血量／攻擊上調，讓 Boss 戰落在 12～17 回合。
  - 遭遇經驗上調，避免血量變厚後變成純拖時間。
  - 同伴加入等級對齊主角曲線：鐵牛 3、玄真 7、柳如煙 8、蘇綰歸隊 9。
  - 每章新增一個**可重複**的妖物點，卡關時可以練功。
  - 敗北後全隊恢復 50% 生命／真氣，避免 1 HP 死亡螺旋。
  - 隊伍硬上限 3 人，避免劇情 join/leave 順序造成 4 人。

目前模擬結果（300 場／檢查點）：

| 戰鬥 | 勝率 | 平均回合 |
|---|---:|---:|
| 妖狼王 Lv1 | 95% | 12.4 |
| 妖狼王 Lv3 | 100% | 5.0 |
| 蘆葦伏擊 | 100% | 5.3 |
| 澤主蛟龍 | 86% | 14.3 |
| 劍靈攔路 | 99% | 5.2 |
| 劍冢守護者 | 62% | 14.0 |
| 蠱蟲湧出 | 100% | 4.5 |
| 毒蛛與蠱師 | 96% | 5.4 |
| 蠱母 | 74% | 13.5 |
| 血池鬼卒 | 96% | 6.2 |
| 蒼梧 | 68% | 16.8 |
| 蒼梧・真身 | 69% | 15.1 |

> 模擬假設玩家會用技能、吃藥、換裝備。**注意**：目前選單尚未接上裝備 UI，且部分模擬用裝備
> （青鋒劍、雲紋戰袍、軟蝟甲）不在商店中，所以實際難度會比上表高一些。
> 裝備 UI 接上、商店補齊後，請重跑 `npm run sim` 再微調。

### 2.6 文件與工具

- `package.json` 新增：
  - `npm run bbox`：重新量測動作圖比例。
  - `npm run sim`：戰鬥平衡模擬。
  - `npm run validate`：內容健檢。
- `scripts/check-assets.mjs` 忽略 `anim-scale.json`，維持 276/276。
- 標題副標改為「全五章・青石村到天裂」；「關於」更新為全五章。

### 2.7 收尾狀態：裝備系統（部分完成）

- 已完成：
  - `CharacterDef.defaultEquip`：同伴加入時自帶裝備。
    - 蘇綰：折扇＋法衣
    - 鐵牛：開山斧＋皮甲
    - 柳如煙：柳葉匕＋法衣
    - 玄真：拂塵＋道袍
  - `state.equipItem()` / `unequipItem()`：換裝／卸下，原裝備回背包，並重新 clamp 生命與真氣。
- **尚未接上**：
  - 選單「狀態」頁還沒有裝備欄位與替換清單，玩家目前**無法手動更換**裝備。
  - 因此商店買到的武器／防具暫時無法穿上；`qingfeng`、`warrobe`、`hedgehog_armor` 等也還沒有商店來源。
  - `newGame()` 仍會把初始鐵劍／粗布衣同時放進背包與裝備欄（舊有行為），接裝備 UI 時一併整理。
- 接手第一步（建議）：
  1. 在 `src/ui/menu.ts` 的 `renderStatus()` 加上武器／防具／飾品三個按鈕。
  2. 點擊後列出背包中 `type` 相符的道具，呼叫 `equipItem()`。
  3. 補「卸下」與能力值變化提示。
  4. 把缺的裝備補進各章商店，再重跑 `npm run sim`。

---

## 3. 已驗證項目

### 3.1 靜態檢查

- `npx tsc --noEmit`：0 錯。
- `npm run build`：通過。
- `npm run validate`：0 錯、0 警告。
- `npm run check`：276 / 276，0 缺、0 多餘。

### 3.2 瀏覽器實測

- 標題 → 新遊戲 → CG（`cg_ch01_awaken`）→ 第一章字卡 → 開場對話。
- 村長對話 → 選項 → 拿到書信與 `chief_quest`／`has_letter`。
- 藥鋪：對話 → 贈藥 → 全隊恢復 → 商店買入／賣出。
- 選單「煉丹」：材料足夠時可煉製，材料與金錢正確扣除。
- 妖狼王戰：
  - 只用普攻會輸（正常，逼玩家用技能／道具）。
  - 使用萬劍訣／破空斬＋金創藥可贏，旗標與獎勵正確。
- 章節轉場：
  - `ch01_village` → `ch02_dock`（第二章字卡＋渡口 CG）
  - `ch02_town` → `ch03_gate`（第三章字卡）
  - `ch03_tomb` → `ch04_village`（第四章字卡）
  - `ch04_cave` → `ch05_entrance`（第五章字卡）
  - `ch05_throne` → `ch05_final`
- 三結局 CG 與結局文字都正常。
- 三人戰鬥版面、敵人血條、指令圖示、動作比例正常。
- 存檔 → 重新整理 → 繼續遊戲：隊伍 3 人、等級、背包、旗標、地圖都保留。
- 延遲載入：整輪結束 `loaded=60 / total=276`、`missing=0`、`pending=0`。

---

## 4. 尚未完成／已知限制

| 項目 | 說明 | 優先序 |
|---|---|---|
| 裝備 UI | 換裝／卸下的介面尚未接上；商店裝備目前買了不能穿 | 最高 |
| 商店補貨 | `qingfeng`、`warrobe`、`hedgehog_armor` 等沒有商店來源 | 高 |
| 真人完整遊玩 | 模擬與自動化已跑過，仍需人手從頭玩到尾確認節奏與文字 | 高 |
| BGM | 只有 WebAudio 合成音效，沒有背景音樂 | 中 |
| 手機虛擬搖桿 | 目前只有等比縮放與點擊移動 | 中 |
| 連攜技／好感度 | 資料欄位與 UI 圖示已備，邏輯未做 | 低 |
| 素材壓縮 | 延遲載入已大幅緩解，但 834 MB 仍偏大，可轉 WebP | 低 |
| `npm run check` | 只比對檔名，不驗證尺寸／alpha | 低 |

---

## 5. 指令

```bash
npm run dev
npm run build
npm run check           # 素材到位進度
npm run validate        # 劇情／旗標／引用健檢
npm run sim             # 戰鬥平衡模擬（--runs=400 --only=ch03）
npm run bbox            # 重新量測動作圖比例
npm run manifest        # 只有改 assets-data.mjs 才需要
npm run atlas           # 逐幀 PNG → atlas（_src 流程）
npm run atlas:single    # 單張圖 / 4×4 行走圖 → atlas
npm run alpha           # 立繪／圖示／UI 去白底
```

重新轉換：

```bash
npm run atlas:single -- --only=walk_suwan --force
npm run alpha -- --only=por_suwan_normal --force
npm run bbox -- --dry
```

---

## 6. 除錯 API

```js
__jyxz.state
__jyxz.flags()
__jyxz.give('wound_salve', 5)
__jyxz.join('suwan')
__jyxz.talk('chief')
__jyxz.battle('ch01_boss')
__jyxz.scene().load('ch01_bamboo')
__jyxz.assets            // 資源載入器
__jyxz.assets.stats()    // { total, loaded, missing, pending }
```

---

## 7. 最終統計

| 項目 | 數量 |
|---|---:|
| 工作單總數 | 276 |
| 已到位 | 276 |
| 缺少 | 0 |
| Sheet atlas | 79 |
| 動作比例校正 | 8 張 atlas |
| 地圖 | 18 |
| 劇情節點 | 127 |
| 敵人 | 21 |
| 遭遇 | 13 |
| 道具 | 51 |
| 技能 | 33 |
| 商店 | 6 |
| 煉丹配方 | 8 |
| 旗標 | 47 |

---

## 8. 交接一句話

> 素材與五章內容都已完成，CG／字卡／商店／煉丹／延遲載入／動作比例也都補上。
> 目前唯一明顯的半成品是「裝備 UI」：資料、`defaultEquip`、`equipItem()` 都已備好，
> 但選單還不能換裝，所以商店的武器防具買了暫時穿不上。
> 接手後先補裝備 UI 與商店補貨，再重跑 `npm run sim`，最後真人從頭玩到尾。
