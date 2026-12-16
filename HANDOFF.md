# 交接文件 ─ 《劍影仙蹤》

> 給接手的 AI 代理：這份文件假設你對本專案一無所知。讀完應該能在 5 分鐘內接手。
> 最後更新：2026-12-15

---

## 0. 30 秒摘要

| 項目 | 內容 |
|---|---|
| 專案 | 網頁版仙俠回合制 RPG，原創題材（非仙劍 IP） |
| 位置 | `C:\Users\David-L14\Desktop\opencode_project\Project05` |
| 技術 | Vite 6 + TypeScript 5，**無框架**（DOM 做 UI、Canvas 做場景與特效） |
| 進度 | 第 1～5 章主線＋三結局可完整遊玩；CG／字卡、商店／煉丹、延遲載入、動作比例校正、難度平衡已完成 |
| 素材 | 276 筆工作單，**全部到位（100%）**；79 張 sprite atlas、130 張立繪／圖示去背 |
| 下一步 | 先補裝備 UI（換裝／卸下）與商店補貨，再重跑平衡模擬；之後才是真人完整遊玩、BGM、手機虛擬搖桿 |
| 程式碼 | 約 4,300 行，20 個檔案 |

**最重要的一件事：遊戲現在就能跑，而且沒有圖也能玩。** 所有缺圖都會自動畫成帶檔名的佔位圖，所以任何時候都不會「卡在等美術」。

---

## 1. 快速開始

```bash
cd C:\Users\David-L14\Desktop\opencode_project\Project05
npm install
npm run manifest    # 產生 public/assets/manifest.json（清單沒改就不用重跑）
npm run dev         # http://localhost:5173
```

| 指令 | 用途 |
|---|---|
| `npm run dev` | 開發伺服器（HMR） |
| `npm run build` | 型別檢查 + 打包到 `dist/` |
| `npm run preview` | 預覽打包結果 |
| `npm run manifest` | 從 `scripts/assets-data.mjs` 重產執行期 manifest |
| `npm run sheet` | 重產 Excel / CSV 工作單 |
| `npm run check` | 檢查素材到位進度 |
| `npm run validate` | 檢查劇情標籤／旗標／跨檔引用 |
| `npm run sim` | 戰鬥平衡模擬（無瀏覽器） |
| `npm run bbox` | 重新量測動作圖的角色比例 |
| `npm run atlas` | 把逐幀 PNG 合成 sprite sheet（見 §5） |

### 60 秒驗證清單

1. 開 http://localhost:5173 → 看到標題畫面（金色「劍影仙蹤」）
2. 按「新遊戲」→ 出現旁白對話 → 連點推進
3. 走到村長（畫面左中）→ 出現 `E 村長` → 按 `E`
4. 選「我去山裡看看」→ 拿到書信
5. 走到畫面最右側 → 自動切到竹林
6. 走到右上「濃霧深處」→ `E` → 進入妖狼王戰
7. 選「攻擊」→ 點敵人 → 看傷害數字與震動

以上全部通過 = 專案健康。

---

## 2. 目前完成度

### ✅ 已完成

| 系統 | 狀態 | 位置 |
|---|---|---|
| 標題畫面／新遊戲／繼續遊戲 | 完成 | `src/main.ts` |
| 場景探索（WASD + 點擊 A* 尋路） | 完成 | `src/world/scene.ts` |
| 角色行走動畫（4 方向） | 完成 | 同上 |
| 對話（打字機／立繪／分支／旗標） | 完成 | `src/ui/dialog.ts` |
| 劇情引擎（8 種指令） | 完成 | `src/main.ts` `runScript` |
| 回合制戰鬥 | 完成 | `src/battle/battle.ts` |
| 五行相剋 | 完成 | 同上 `BEATS` |
| 狀態異常（8 種） | 完成 | 同上 |
| 敵人 AI | 完成 | 同上 `enemyTurn` |
| 戰鬥演出（粒子／震動／hit-stop） | 完成 | `src/fx/fx.ts` |
| 等級／經驗／裝備加成 | 完成 | `src/game/state.ts` |
| 背包／道具使用 | 完成 | `src/ui/menu.ts` |
| 存檔（3 格 + 自動） | 完成 | `src/save.ts` |
| 選單（4 個頁籤） | 完成 | `src/ui/menu.ts` |
| 音效（WebAudio 合成，無音檔） | 完成 | `src/core/audio.ts` |
| 缺圖佔位 | 完成 | `src/assets/placeholder.ts` |
| 背景暫停（省電） | 完成 | `src/main.ts` visibilitychange |
| CG／章節字卡 | 完成 | `src/ui/cinematic.ts`、`cg`／`card` 指令 |
| 商店（買入／賣出） | 完成 | `src/ui/shop.ts`、`shops.json` |
| 煉丹合成 | 完成 | 選單「煉丹」、`recipes.json` |
| 休息點（全隊回滿） | 完成 | `heal` 指令 |
| 延遲載入 | 完成 | `src/assets/loader.ts` |
| 動作圖比例校正 | 完成 | `scripts/measure-battle-bbox.mjs`、`anim-scale.json` |
| 內容健檢／平衡模擬 | 完成 | `validate-data.mjs`、`sim-battles.mjs` |

### ❌ 未完成

| 項目 | 說明 | 優先序 |
|---|---|---|
| 裝備 UI | `defaultEquip` 與 `equipItem()` 已備，但選單還沒有換裝介面 | 最高 |
| 商店補貨 | `qingfeng`、`warrobe`、`hedgehog_armor` 等沒有商店來源 | 高 |
| 真人完整遊玩 QA | 模擬與自動化已跑過，仍需人手確認節奏、文字與體感 | 高 |
| BGM | 只有合成音效 | 中 |
| 連攜技／好感度 | 資料欄位與 UI 圖示已備，邏輯未做 | 低 |
| 手機虛擬搖桿 | 只有等比縮放與點擊移動 | 低 |
| 存檔即時截圖 | 目前用場景背景圖代替 | 低 |
| 素材壓縮 | 延遲載入已緩解，仍可轉 WebP 降低 834 MB | 低 |

---

## 3. 架構地圖

```
src/
├─ main.ts             ★ 入口：標題、劇情流程、場景↔戰鬥切換、主迴圈、輸入
├─ style.css           全部樣式（墨綠+金 主題）
├─ assets/
│  ├─ loader.ts        ★ 資源載入、sprite sheet 取幀、缺圖 fallback
│  └─ placeholder.ts   佔位圖繪製（canvas 現畫）
├─ core/
│  ├─ types.ts         全部型別定義（先讀這個）
│  ├─ util.ts          clamp / rand / wait / el 等
│  └─ audio.ts         WebAudio 合成音效
├─ data/db.ts          載入 public/data/*.json，提供 getChar 等
├─ game/state.ts       ★ 全域狀態：隊伍、背包、旗標、存檔序列化
├─ world/scene.ts      ★ 地圖、A*、行走、互動點、傳送
├─ battle/battle.ts    ★ 回合制戰鬥（最大的一支，約 900 行）
├─ fx/fx.ts            粒子、刀光、傷害數字、震動、閃光
├─ ui/
│  ├─ dialog.ts        對話框
│  ├─ cinematic.ts     CG／章節字卡
│  ├─ hud.ts           章節列 + 隊伍狀態
│  ├─ menu.ts          選單（狀態／道具／煉丹／存檔／系統）
│  └─ shop.ts          商店買入／賣出
└─ save.ts             localStorage 封裝
```

### 資料流

```
public/data/*.json ──┐
                     ├─> src/data/db.ts ──> 各系統
scripts/assets-data.mjs
   └─ npm run manifest ─> public/assets/manifest.json
                              ├─> src/assets/loader.ts ─> canvas 繪製
                              └─ anim-scale.json ─> 動作圖比例校正
```

### 五個關鍵設計決策（改動前先理解）

1. **座標全部用 0~1 的歸一化值**，繪製時才乘上畫布寬高。所以地圖、NPC、戰鬥站位在任何解析度都一致。
2. **戰鬥邏輯用 async/await 寫**，`await wait(300)` 就是演出停頓。不要改成狀態機，會變複雜。
3. **UI 用 DOM，場景與特效用 Canvas**。兩者靠 `z-index` 分層（canvas 1 → fx 3 → ui 4）。
4. **資料驅動**：劇情、地圖、技能、敵人全在 JSON，程式只做通用引擎。改內容不用碰 TS。
5. **缺圖不報錯**：`Assets.get()` 永遠回傳可畫的東西。這是刻意的，讓程式與美術能並行。

---

## 4. 素材導入流程 ★重點

### 4.1 你不需要重跑 manifest

`manifest.json` 已經列出全部 276 筆（含路徑與動畫資訊）。**把圖丟進對應路徑就會生效，重新整理頁面即可。**

只有當你修改 `scripts/assets-data.mjs`（增減素材）時，才需要 `npm run manifest`。

### 4.2 路徑與格式

| 分類 | 資料夾 | 副檔名 | 尺寸 |
|---|---|---|---|
| 場景背景 | `public/assets/bg/`、`bg/ch01/` | **.webp** | 2560×1440 |
| 戰鬥背景 | `public/assets/battle/bg/` | **.webp** | 2560×1440 |
| CG | `public/assets/cg/` | .png | 2560×1440 |
| 定裝稿 | `public/assets/char/design/` | .png | 3072×1024 |
| 立繪 | `public/assets/char/portrait/` | .png | 2048×3072 |
| 行走圖 | `public/assets/char/walk/` | .png | 512×768（4×4 格，每格 128×192） |
| 戰鬥 Sprite | `public/assets/char/battle/` | .png | 1024×1365 × N 格 |
| 敵人 | `public/assets/enemy/` | .png | 1024×1024 × N 格 |
| Boss | `public/assets/boss/` | .png | 生成 1024×1024，atlas 每格 512×512 |
| 道具 | `public/assets/item/` | .png | 512×512 |
| 技能 | `public/assets/skill/` | .png | 512×512 |
| UI | `public/assets/ui/` | .png | 依工作單 |
| 特效 | `public/assets/fx/` | .png | 512×512 × N 格，**黑底** |

> ⚠️ 背景一定要 `.webp`。若你手上是 PNG，改成同名 `.webp` 再放，否則會顯示佔位圖。

### 4.3 Wave 0 清單（70 筆，最先做）

| 分類 | 數量 | 內容 |
|---|---|---|
| R 定裝稿 | 6 | `design_chuyunche` `design_suwan` `design_tieniu` `design_liuruyan` `design_xuanzhen` `design_cangwu` |
| I UI | 46 | 對話框、面板、按鈕×3、血/氣/經驗條、五行×5、狀態×8、游標×2、指令×6、存檔框、Logo、章節字卡×5、小地圖框、箭頭、愛心×2、銅錢、裝飾、結算框、商店框 |
| J 特效 | 18 | `fx_slash_a/b` `fx_sword_qi` `fx_rune_metal/wood/water/fire/earth` `fx_explosion` `fx_smoke` `fx_spark` `fx_water_splash` `fx_leaves` `fx_snow` `fx_heal` `fx_shadow` `fx_lightning` `fx_ice` |

完整檔名：`export/csv/Wave0.csv`

**J 類特效是黑底**，不要白底去背。程式用 `mix-blend-mode: screen` 疊加。

### 4.4 Wave 1 清單（51 筆，第一章）

| 分類 | 數量 | 內容 |
|---|---|---|
| A 背景 | 9 | `bg_title` `bg_ch01_village_day/dusk/fire` `bg_ch01_well` `bg_ch01_chief_house` `bg_ch01_herb_shop` `bg_ch01_bamboo` `bt_bg_forest` |
| B CG | 2 | `cg_ch01_awaken` `cg_chapter_title` |
| C 立繪 | 4 | 楚雲澈 normal / smile / angry / sad |
| D NPC | 2 | `por_npc_chief` `por_npc_herbalist` |
| E 行走 | 3 | `walk_chuyunche` `walk_chief` `walk_herbalist` |
| F 戰鬥 | 9 | 楚雲澈 ×5 動作、`enemy_wolf` `enemy_boar` `enemy_wisp` `boss_wolf_king` |
| G 道具 | 15 | 鐵劍、青鋒劍、布衣、皮甲、玉珮、護符、金創藥、回氣丹、解毒散、醒神茶、妖丹、蛛絲、狼牙、書信、青銅鑰匙 |
| H 技能 | 7 | 御劍術、萬劍訣、破空斬、庚金劍氣、烈焰符、回春術、聚氣訣 |

完整檔名：`export/csv/Wave1.csv`

### 4.5 Sprite sheet 排版規則（最容易出錯）

工作單裡的 `排版（atlas）` 欄寫得很清楚，例如：

```
bat_chuyunche_attack   1 列 x 8 欄（每格 1024x1365）
walk_chuyunche         4 列 x 4 欄（每格 128x192）
enemy_wolf             1 列 x 13 欄（每格 1024x1024）
boss_wolf_king         1 列 x 27 欄（每格 512x512）
fx_slash_a             1 列 x 6 欄（每格 512x512）
```

> **Boss 的格子是 512，不是 1536。** 因為 27 幀 × 1536 = 41472px 寬，會超過瀏覽器單張紋理上限（16384）。生成時用 1024×1024，合成時自動縮到 512。其餘分類的格子尺寸都等於生成尺寸。

**兩種做法：**

**做法 A：直接生成整條 strip**（適合特效 J 類）
把 8 格畫在同一張橫向圖上，等分格子，中心對齊。

**做法 B：逐幀生成，再用工具合成**（建議用於角色／敵人）
```
public/assets/_src/bat_chuyunche_attack/
  attack_1.png
  attack_2.png
  ...
  attack_8.png

npm run atlas
→ 自動合成 public/assets/char/battle/bat_chuyunche_attack.png
```
檔名規則與 `分鏡腳本` 工作表的「檔名」欄完全一致（`<anim>_<n>`，n 從 1 開始）。
尺寸不一致時工具會自動縮放到格子大小（預乘 alpha 雙線性，不會出現黑邊）。

行走圖的幀名是 `down_1..4` `left_1..4` `right_1..4` `up_1..4`。

```bash
npm run atlas                      # 合成全部
npm run atlas -- --only=enemy_wolf # 只做一組
npm run atlas -- --dry             # 只預覽，不寫檔
```

如果 frames 已經合成好一整張，也可以在 `_src/<檔名>/` 放一個 `sheet.png`，工具會自動縮放到正確尺寸後直接採用。

### 4.5.1 單張圖轉 atlas（AI 直接產圖、沒有逐幀時）

如果手上只有一張 2048×2048 的白底插畫（不是格狀），用：

```bash
npm run atlas:single                 # 轉換 manifest 裡所有「單張但需要 atlas」的素材
npm run atlas:single -- --only=walk_chuyunche
npm run atlas:single -- --dry
npm run atlas:single -- --force      # 從 backup/single-images/ 重轉
```

它會自動去白底、裁留白、依 `manifest` 的 `sheet` 規格切格，並用平移／旋轉／縮放產生動作。
原圖會備份在 `backup/single-images/`（已列入 `.gitignore`），所以可重複執行。
只處理 `walk` / `battle` / `enemy` / `boss` / `fx`；背景、立繪、圖示不是 atlas，不會被動到。

### 4.5.2 立繪／圖示去白底

```bash
npm run alpha                 # 立繪、道具／技能圖示、UI 圖示
npm run alpha -- --only=por_npc_chief
npm run alpha -- --dry
npm run alpha -- --force      # 從 backup/single-images/ 重做
```

只把「與邊界相連的白」變成透明，不裁切、不縮放，所以構圖與 CSS 定位不變。
`ui_chapter_02/03`、`ui_result_frame`、`ui_shop_shelf` 是滿版元件，刻意排除。
角色身上的白色（衣領、白鬚、硬幣方孔、徽章內圈）會保留。

### 4.6 導入後的驗證

```bash
npm run check
```

會顯示完成度百分比與缺少清單。然後重新整理頁面，佔位圖應該被真實圖取代。

如果某張圖仍顯示佔位圖，檢查：
1. 副檔名對不對（背景是 `.webp`）
2. 檔名大小寫（全小寫、底線）
3. 路徑層級（例如 `bg/ch01/` 不是 `bg/`）

### 4.7 延遲載入（重要）

`public/assets` 約 834 MB，**不要再一次載入全部**。

`src/assets/loader.ts` 現在的行為：

| 方法 | 用途 |
|---|---|
| `assets.load()` | 只讀 manifest 與開機必要圖（`bg_title`、`ui_logo`） |
| `assets.get(id)` | 同步取圖；第一次被畫到時自動排入佇列，先回傳佔位圖 |
| `assets.ensure(id)` | 等待某張圖載入完成（UI 要顯示前用） |
| `assets.ensureMany(ids)` | 一次等待多張 |
| `assets.request(id)` | 只排隊、不等待 |
| `assets.isSettled(id)` | 已載入或已確定缺圖 |

使用原則：

- Canvas 每幀繪製：直接 `drawCover` / `drawFrame`，`get()` 會自動排隊。
- DOM 背景（立繪、圖示）：先 `await assets.ensureMany(...)` 再建立 DOM，或載入完成後重畫一次（HUD／選單／對話已處理）。
- 戰鬥開始：`Battle.preload(encId)` 會預載背景、我方 4 個動作、敵人、指令圖示。
- 場景切換：`main.preloadScene()` 會預載地圖背景、NPC 行走圖、隊伍立繪。
- 開機後 `assets.stats()` 應顯示 `loaded` 很小（約 2），這是正常的。

### 4.8 動作圖比例（anim-scale）

攻擊／施法姿勢的角色本體常常比 idle 小。`npm run bbox` 會量測 alpha 邊界框，
寫入 `public/assets/anim-scale.json`，`drawFrame` 會自動套用。
重新產生 atlas 後請重跑一次：

```bash
npm run bbox
```

---

## 5. 資料格式（改內容必看）

### 5.1 角色 `public/data/characters.json`

```json
"chuyunche": {
  "id": "chuyunche",
  "name": "楚雲澈",
  "title": "青石村少年",
  "element": "metal",              // metal|wood|water|fire|earth|none
  "base":  { "hp":120, "qi":40, "atk":22, "def":14, "spd":18 },
  "growth":{ "hp":22,  "qi":8,  "atk":4.2,"def":2.6,"spd":1.4 },  // 每級成長
  "skills": ["yujian","pokong"],
  "portrait": "por_chuyunche_normal",
  "battle": "bat_chuyunche",       // 會自動接 _idle / _attack ...
  "walk": "walk_chuyunche",
  "joinLevel": 1,
  "defaultEquip": { "weapon": "iron_sword", "armor": "cloth_robe" },
  "bio": "..."
}
```

### 5.2 技能 `skills.json`

```json
"yujian": {
  "id":"yujian", "name":"御劍術", "element":"metal",
  "power":1.35,          // 傷害倍率，0 = 無傷害
  "heal":0,              // 治療倍率（乘 atk）
  "qi":6,
  "target":"enemy",      // enemy|allEnemies|ally|allAllies|self|deadAlly
  "hits":1,
  "fx":"fx_sword_qi",
  "pierce":0.25,         // 無視防禦比例
  "status":{ "id":"freeze", "turns":2, "chance":0.35 },
  "desc":"..."
}
```

狀態 id：`poison burn freeze paralyze seal shield haste weak`

### 5.3 敵人 `enemies.json` / 遭遇 `encounters.json`

```json
"wolf": {
  "id":"wolf","name":"野狼",
  "hp":70,"atk":16,"def":8,"spd":16,"element":"wood",
  "exp":14,"gold":6,
  "sprite":"enemy_wolf","scale":1,
  "skills":["bite"],
  "drops":[{"item":"demon_core","chance":0.25}]
}
```

```json
"ch01_wolves": {
  "id":"ch01_wolves","name":"竹林遇襲",
  "enemies":["wolf","wolf"],
  "bg":"bt_bg_forest",
  "exp":34,"gold":16,
  "flee":true
}
```

### 5.4 地圖 `maps/ch01.json`

```json
"ch01_village": {
  "id":"ch01_village","name":"青石村","chapter":"序章・青石村",
  "bg":"bg_ch01_village_day",
  "spawn":[0.5,0.62],
  "walk":[{"x":0.05,"y":0.4,"w":0.9,"h":0.32}],   // 可走區域，可多個矩形
  "exits":[{"x":0.93,"y":0.42,"w":0.07,"h":0.26,
            "to":"ch01_bamboo","label":"往竹林","at":[0.08,0.6]}],
  "npcs":[{"id":"chief","name":"村長","x":0.3,"y":0.5,
           "sprite":"walk_chief","script":"chief"}],
  "objects":[{"id":"chest1","x":0.62,"y":0.55,"kind":"chest",
              "label":"舊木箱","item":"wound_salve","qty":2,"once":true}]
}
```

**重要：可走區域 `walk` 請留在畫面 y 0.36～0.72 之間。**
y 0.76 以下會被對話框遮住（對話框佔底部 22%）。

物件欄位：`kind` 是 `chest` 或 `point`；`point` 用 `script` 觸發劇情；`hideIf`/`showIf` 用旗標控制。

### 5.5 劇情 `story/ch01.json`

```json
"labels": {
  "chief": [
    { "t":"if", "flag":"chief_quest", "then":"chief_after", "else":"chief_first" }
  ],
  "chief_first": [
    { "t":"say", "who":"村長", "portrait":"por_npc_chief", "text":"..." },
    { "t":"say", "text":"旁白文字", "narr":true },
    { "t":"choice", "opts":[
        { "text":"好", "goto":"accept", "setFlag":"agreed" },
        { "text":"不好", "goto":"decline" }
    ]},
    { "t":"give", "item":"letter", "qty":1 },
    { "t":"flag", "name":"has_letter" },
    { "t":"battle", "id":"ch01_boss", "win":"boss_win", "lose":"boss_lose" },
    { "t":"goto", "label":"other" },
    { "t":"fade", "ms":900 },
    { "t":"end" }
  ]
}
```

指令完整清單：`say` `choice` `flag` `give` `battle` `goto` `if` `fade` `join` `leave` `cg` `card` `shop` `heal` `end`

```json
{ "t": "cg",   "id": "cg_ch02_boat", "caption": "一葉扁舟…" }
{ "t": "card", "id": "ui_chapter_02", "title": "第二章", "sub": "雲夢澤" }
{ "t": "shop", "id": "ch02_merchant" }
{ "t": "heal" }
```

- `cg` 省略 `ms` 時會等玩家點擊；`card` 預設自動停留 2.4 秒，可點擊跳過。
- `shop` 會開商店，關閉後劇情才繼續。
- `heal` 全隊回滿生命與真氣。

### 5.6 商店 `shops.json`

```json
"ch02_merchant": {
  "id": "ch02_merchant",
  "name": "神秘商人的貨擔",
  "greeting": "活著回來，才有下一筆生意。",
  "items": ["strength_pill", "guard_pill", "scale_armor"],
  "sellRate": 0.55
}
```

### 5.7 煉丹 `recipes.json`

```json
"brew_wound_salve": {
  "id": "brew_wound_salve",
  "name": "金創藥",
  "result": "wound_salve",
  "qty": 2,
  "mats": [{ "item": "lingzhi", "qty": 1 }, { "item": "snake_gall", "qty": 1 }],
  "gold": 10
}
```

### 5.8 地圖入場演出

```json
"enter": { "script": "ch02_enter", "flag": "ch02_entered" }
```

第一次載入這張地圖時會執行 `script`；`flag` 用來避免重播。
劇情腳本裡放 `card`／`cg` 即可做出章節字卡。

---

## 6. 已知陷阱（踩過的坑）

| # | 陷阱 | 說明 |
|---|---|---|
| 1 | manifest 的 key 是**檔名**不是編號 | `bg_ch01_village_day`，不是 `A02`。改 `gen-manifest.mjs` 時別改回去 |
| 2 | `has()` 代表「真實圖已載入」 | 佔位圖不算。`drawFrame` 靠這個決定要不要切 atlas |
| 3 | 佔位圖尺寸 ≠ atlas 格子尺寸 | 所以 `drawFrame` 對佔位圖走「整張縮放」分支，不要合併邏輯 |
| 4 | 對話框佔底部 22% | 地圖可走區不要放太低 |
| 5 | 戰鬥站位是固定比例 | 敵人 y≈0.64、我方 y≈0.96、指令面板右側 26% |
| 6 | 特效必須黑底 | `fx_*` 用 screen 混合，白底會變成一塊白 |
| 7 | `runScript` 有 try/finally | 不要移除，否則出錯會讓玩家永久卡住 |
| 8 | HMR 會整頁重載 | 改 `.ts` 時遊戲會回到標題畫面，這是正常的 |
| 9 | localStorage key | `jyxz_save_v1_<slot>`，slot 0 是自動存檔 |
| 10 | 音效需要使用者互動解鎖 | 第一次點擊時 `audio.unlock()`，瀏覽器才允許播放 |
| 11 | 延遲載入不是「壞掉」 | 開機只載 2 張圖；`assets.get()` 第一次會先回傳佔位圖，載完自動替換 |
| 12 | DOM 背景要先 `ensure` | 立繪／圖示用 `cssUrl` 前先 `ensureMany`，否則會停在佔位圖 |
| 13 | 動作圖比例表 | 重新產生 atlas 後要跑 `npm run bbox`，否則攻擊姿勢會變小 |
| 14 | 隊伍上限 3 人 | 劇情 `join` 前要先 `leave`，否則第 4 人會被拒絕加入 |
| 15 | 敗北恢復 50% | 刻意避免 1 HP 死亡螺旋，不要改回只留 1 HP |

---

## 7. 除錯 API

瀏覽器 console：

```js
__jyxz.state                      // 完整遊戲狀態
__jyxz.flags()                    // 目前旗標陣列
__jyxz.give('wound_salve', 5)     // 給道具
__jyxz.join('suwan')              // 讓蘇綰入隊
__jyxz.save(1)                    // 存到第 1 格
__jyxz.talk('bamboo_boss')        // 直接播某段劇情
__jyxz.battle('ch01_boss')        // 直接開戰
__jyxz.scene().load('ch01_bamboo')// 直接跳場景
__jyxz.scene().player.x = 0.5     // 直接移動角色
__jyxz.assets                     // 資源載入器（可查 has / info）
__jyxz.assets.stats()             // { total, loaded, missing, pending }
```

---

## 8. 下一步建議（照順序）

### 階段 1：素材落地（✅ 已完成）
1. Wave 0～5 已全部匯入（276/276）
2. 79 張 sprite 已用 `npm run atlas:single` 轉成正確 atlas
3. 130 張立繪／圖示已用 `npm run alpha` 去白底
4. 276 張全部到位

### 階段 2：三人隊伍（✅ 已完成）
1. 第二章讓蘇綰、鐵牛入隊
2. 第三章玄真暫時入隊，鐵牛留守
3. 第四章柳如煙暫時入隊，蘇綰被俘
4. 隊伍上限維持 3 人；離隊成員會進 `state.reserve`，保留等級與裝備
5. 戰鬥版面已用 3 人實測

### 階段 3：第 2～5 章（✅ 已完成）
1. 新增 `public/data/maps/ch02~ch05.json`、`story/ch02~ch05.json`
2. `src/data/db.ts` 已加入 5 個 map／story 檔
3. 新敵人：水鬼、蘆葦妖、石傀儡、劍靈、幻影、蠱蟲群、毒蛛、蠱師、鬼卒、血蝠、骨甲兵、天樞殺手
4. 新 Boss：澤主蛟龍、劍冢守護者、蠱母、蒼梧、蒼梧・真身
5. 新道具／技能與章節轉場旗標已完成
6. 結局 A／B／C 由最後的選擇決定

### 階段 4：打磨（部分完成）

- ✅ CG／章節字卡（`cg`／`card`，`map.enter`）
- ✅ 商店 UI（買入／賣出）
- ✅ 煉丹合成（選單頁籤）
- ✅ 延遲載入（開機 2 張）
- ✅ 動作圖比例校正（`anim-scale.json`）
- ✅ 難度模擬與平衡（`npm run sim`）
- ⬜ 連攜技（好感度系統）
- ⬜ BGM（`src/core/audio.ts` 加 buffer 播放）
- ⬜ 手機虛擬搖桿

### 階段 5：真人 QA（下一步）

1. 從標題一路玩到第五章，確認每章節奏、字數與轉場。
2. 確認三種結局都能走到，旗標沒有殘留。
3. 依實際體感微調 Boss（模擬是樂觀估計）。
4. 檢查延遲載入在慢網路下的佔位圖是否會閃太久。

---

## 9. 檔案清單

| 檔案 | 行數（約） | 說明 |
|---|---|---|
| `src/main.ts` | 640 | 入口與流程控制 |
| `src/battle/battle.ts` | 1210 | 戰鬥系統 |
| `src/world/scene.ts` | 480 | 場景與尋路 |
| `src/style.css` | 1250 | 全部樣式 |
| `src/ui/menu.ts` | 430 | 選單（含煉丹） |
| `src/ui/shop.ts` | 250 | 商店買入／賣出 |
| `src/ui/cinematic.ts` | 160 | CG／章節字卡 |
| `src/assets/loader.ts` | 360 | 資源載入（延遲載入） |
| `src/game/state.ts` | 310 | 遊戲狀態 |
| `src/fx/fx.ts` | 250 | 特效 |
| `src/ui/dialog.ts` | 180 | 對話 |
| `src/core/audio.ts` | 140 | 音效 |
| `src/assets/placeholder.ts` | 160 | 佔位圖 |
| `src/data/db.ts` | 110 | 資料載入 |
| `src/save.ts` | 70 | 存檔 |
| `src/ui/hud.ts` | 150 | HUD |
| `src/core/types.ts` | 290 | 型別 |
| `src/core/util.ts` | 80 | 工具 |
| `scripts/assets-data.mjs` | 900 | 素材清單資料源 |
| `scripts/gen-asset-sheet.mjs` | 600 | 產生 Excel |
| `scripts/gen-manifest.mjs` | 90 | 產生 manifest |
| `scripts/check-assets.mjs` | 90 | 素材健檢 |
| `scripts/build-atlas.mjs` | 180 | 逐幀合成 atlas |
| `scripts/measure-battle-bbox.mjs` | 130 | 動作圖比例量測 |
| `scripts/sim-battles.mjs` | 470 | 戰鬥平衡模擬 |
| `scripts/validate-data.mjs` | 230 | 內容健檢 |

---

## 10. 一句話總結

> 引擎、素材與五章內容都已完成，系統打磨（CG／字卡／商店／煉丹／延遲載入／動作比例／平衡）也補上。
> 接手後第一件事是 `npm run dev` 確認能跑，第二件事是 `npm run validate` 與 `npm run sim`，
> 然後從標題開始，用人手完整玩一遍。
