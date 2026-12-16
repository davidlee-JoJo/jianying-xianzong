# 劍影仙蹤

仙俠回合制 RPG・網頁版・全五章＋三種結局

以「五行相剋」為核心的回合制戰鬥，搭配場景探索、分支對話、商店／煉丹、裝備與連攜技。
Vite 6 + TypeScript，**無前端框架**：UI 用原生 DOM，場景與特效用 Canvas。
276 張原創素材已全部轉為 WebP（約 132 MB）。

---

## 快速開始

```bash
npm install
npm run dev        # http://localhost:5173
```

> `manifest.json` 已隨專案附上；只有修改 `scripts/assets-data.mjs` 或新增素材時才需要 `npm run manifest`。

其他指令：

```bash
npm run build      # 型別檢查 + 打包到 dist/
npm run preview    # 預覽打包結果
npm run check      # 素材到位進度（276 / 276）
npm run validate   # 劇情標籤／旗標／跨檔引用健檢
npm run sim        # 戰鬥平衡模擬（--runs=400 --only=ch03）
npm run webp       # PNG → WebP（作者流程收尾）
npm run bbox       # 重新量測動作圖比例
npm run sheet      # 重新產生素材工作單 Excel / CSV
npm run atlas      # 逐幀 PNG → sprite sheet
npm run atlas:single # 單張圖 → atlas
npm run alpha      # 立繪／圖示去白底
```

---

## 操作

| 輸入 | 功能 |
|---|---|
| `WASD` / 方向鍵 | 移動 |
| 滑鼠點擊 | 點擊移動（A* 尋路）、點擊互動點自動走過去 |
| `E` / `Space` / `Enter` | 互動、推進對話 |
| `Esc` / `M` | 開啟選單 |
| 觸控裝置 | 右下角虛擬搖桿；點擊 NPC／物件自動互動 |

---

## 已實作系統

### 內容
- 第一章「青石村」到第五章「天裂」，共 18 張地圖、127 個劇情節點。
- 三種結局（A 團圓／B 獨行／C 輪迴）。
- 三人隊伍輪替：蘇綰、鐵牛、玄真、柳如煙依劇情加入／暫離，離隊成員保留等級與裝備。

### 探索
- 預繪背景 + 多矩形可走區域。
- 鍵盤自由移動、滑鼠 A* 尋路（含路徑平滑）。
- 互動點、傳送點、寶箱、可重複練功點。
- 角色深度排序、四方向行走動畫、晝夜／場景淡入淡出。

### 對話與劇情
- 打字機、立繪、旁白、分支選項、旗標。
- 劇情指令：`say` `choice` `flag` `give` `battle` `goto` `if` `fade` `join` `leave` `cg` `card` `shop` `heal` `end`。
- CG 全畫面演出、章節字卡、第一次進入地圖的入場演出。

### 回合制戰鬥
- 速度決定行動序（加速／冰凍影響）。
- **五行相剋**：金→木→土→水→火→金，剋制 ×1.5、被剋 ×0.6。
- 技能：單體／全體／治療／復活／增益，真氣消耗。
- 狀態異常：中毒、燃燒、冰凍、麻痺、封印、護盾、加速、虛弱。
- 防禦減傷、暴擊、弱點提示、敵人 AI、逃跑判定、Boss 不可逃。
- **連攜技**：全隊連攜值滿 100 後可發動，全體敵人受大傷並回復全隊生命。
- 戰後結算：經驗、金錢、掉落、升級。

### 成長與資源
- 等級、經驗曲線、升級回滿。
- 武器／防具／飾品裝備，選單可直接換裝、卸下。
- 背包分類、戰鬥外使用消耗品。
- 6 間商店（買入／賣出）、8 帖煉丹配方。
- 休息點全隊回滿；敗北後恢復 50% 生命，避免死亡螺旋。

### 存檔
- 3 個手動格 + 1 個自動存檔（localStorage）。
- 存檔縮圖、章節、等級、遊玩時間。
- 進場景／結束劇情自動存檔。

### 演出與其他
- 粒子、刀光、畫面震動、hit-stop、傷害數字、受擊白閃。
- 程序化 BGM：標題、村莊、水澤、劍冢、苗疆、幽冥、戰鬥共 7 種主題。
- WebAudio 合成音效（不需要音檔）。
- 延遲載入：開機只載 manifest 與標題圖，其餘依場景／戰鬥需求載入。
- 缺圖自動佔位：任何缺圖都會顯示帶檔名的佔位圖，遊戲永遠可跑。

---

## 專案結構

```
Project05/
├─ index.html
├─ vite.config.ts
├─ tsconfig.json
├─ public/
│  ├─ assets/                  ← 276 張 WebP + manifest.json + anim-scale.json
│  │  ├─ bg/  battle/bg/  cg/
│  │  ├─ char/{portrait,walk,battle,design}/
│  │  ├─ enemy/  boss/  item/  skill/  ui/  fx/
│  └─ data/                    ← 遊戲資料（可直接熱改）
│     ├─ characters.json  skills.json  enemies.json  items.json
│     ├─ encounters.json  shops.json  recipes.json
│     ├─ maps/ch01~ch05.json
│     └─ story/ch01~ch05.json
├─ src/
│  ├─ main.ts                  流程控制、劇情執行、場景↔戰鬥切換
│  ├─ style.css
│  ├─ assets/
│  │  ├─ loader.ts             延遲載入、sprite sheet、anim-scale
│  │  └─ placeholder.ts        佔位圖繪製
│  ├─ core/
│  │  ├─ types.ts              全部型別
│  │  ├─ util.ts               工具
│  │  └─ audio.ts              WebAudio 音效與 BGM
│  ├─ data/db.ts               資料載入
│  ├─ game/state.ts            隊伍、背包、裝備、旗標、存檔序列化
│  ├─ world/scene.ts           地圖、尋路、行走、互動
│  ├─ battle/battle.ts         回合制戰鬥、連攜技
│  ├─ fx/fx.ts                 粒子、震動、傷害數字
│  ├─ ui/
│  │  ├─ dialog.ts             對話框
│  │  ├─ cinematic.ts          CG／章節字卡
│  │  ├─ hud.ts                章節列、隊伍狀態
│  │  ├─ menu.ts               選單（狀態／道具／煉丹／存檔／系統）
│  │  ├─ shop.ts               商店買入／賣出
│  │  └─ joystick.ts           手機虛擬搖桿
│  └─ save.ts                  localStorage 存檔
└─ scripts/
   ├─ assets-data.mjs          素材清單資料源
   ├─ gen-manifest.mjs         產生執行期 manifest
   ├─ check-assets.mjs         素材健檢
   ├─ convert-to-webp.mjs      PNG → WebP
   ├─ measure-battle-bbox.mjs  動作圖比例量測
   ├─ sim-battles.mjs          戰鬥平衡模擬
   ├─ validate-data.mjs        內容健檢
   ├─ build-atlas.mjs          逐幀合成 atlas
   ├─ convert-single-to-atlas.mjs 單張圖 → atlas
   └─ remove-white-bg.mjs      立繪／圖示去白底
```

---

## 資料驅動

所有內容都在 `public/data/*.json`，改完重新整理即可生效，不需要重新打包。

### 新增一段劇情

在 `public/data/story/ch0X.json` 的 `labels` 加一個節點：

```json
"my_scene": [
  { "t": "say", "who": "村長", "portrait": "por_npc_chief", "text": "……" },
  { "t": "choice", "opts": [
      { "text": "好", "goto": "my_scene_yes", "setFlag": "agreed" },
      { "text": "不好", "goto": "my_scene_no" }
  ]}
]
```

再讓地圖上的 NPC 或物件指向它即可。

### 新增一場戰鬥

1. `enemies.json` 加敵人
2. `encounters.json` 加遭遇組合
3. 劇情用 `{ "t": "battle", "id": "your_encounter", "win": "label_a", "lose": "label_b" }`

### 新增技能

在 `skills.json`：

```json
"my_skill": {
  "id": "my_skill", "name": "招式名", "element": "fire",
  "power": 1.5, "qi": 10, "target": "enemy",
  "fx": "fx_explosion", "desc": "說明",
  "status": { "id": "burn", "turns": 3, "chance": 0.5 }
}
```

再把 id 加進 `characters.json` 對應角色的 `skills` 陣列。

---

## 素材流程

素材已全部轉為 WebP，`public/assets` 只保留 `.webp`：

```bash
npm run check      # 確認 276 / 276
npm run webp       # 若有新 PNG，轉成 WebP 並更新 manifest
```

重新產生 atlas／去背後的收尾：

```bash
npm run atlas:single -- --only=walk_suwan --force
npm run alpha -- --only=por_suwan_normal --force
npm run bbox       # 重新量測動作圖比例
npm run webp       # PNG → WebP（作者流程一律輸出 PNG 暫存）
```

PNG 原檔會移到 `backup/assets-png/`（不進版控），可作為回溯或 `--force` 重轉來源。

---

## 除錯用 API

在瀏覽器 console：

```js
__jyxz.state                      // 目前遊戲狀態
__jyxz.flags()                    // 目前旗標
__jyxz.give('wound_salve', 5)     // 給道具
__jyxz.join('suwan')              // 讓蘇綰入隊
__jyxz.save(1)                    // 存到第 1 格
__jyxz.talk('bamboo_boss')        // 直接播某段劇情
__jyxz.battle('ch01_boss')        // 直接開戰
__jyxz.scene().load('ch01_bamboo')// 直接跳場景
__jyxz.assets.stats()             // { total, loaded, missing, pending }
__jyxz.audio.debug()              // BGM／音訊狀態
```

---

## 已知限制

| 項目 | 說明 |
|---|---|
| 真人完整 QA | 已用模擬與瀏覽器自動化跑過五章，仍需人手確認節奏與文字 |
| 連攜技 | 目前是全隊連攜值版本，不是角色好感度版本 |
| 素材 | 已轉 WebP；背景仍是既有 WebP，未重新壓縮 |
| 存檔 | localStorage，清除瀏覽器資料會消失 |

---

## 授權

原創作品。角色、地名、劇情與素材皆為原創，未使用任何既有 IP。
