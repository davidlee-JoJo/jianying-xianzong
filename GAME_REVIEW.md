# 《劍影仙蹤》完善度檢查與建議

> 更新日期：2026-12-17
> 對應 commit：`f3d1b93`

## P0：建議先修（小改動、高效益）

1. **第一章往雲夢澤的出口改綁 `ch01_ending_seen`**
   - 檔案：`public/data/maps/ch01.json`
   - 現況：出口只檢查 `ch01_clear`，玩家打完妖狼王後可以直接往西走去第二章，跳過村長結局對話、`half_jade` 與第一章收尾。
   - 建議：`needFlag` 改為 `ch01_ending_seen`。

2. **第三章「問心」考驗會被山門掌門跳過**
   - 檔案：`public/data/story/ch03.json`
   - 現況：山門的 `ch03_sectmaster_first` 直接設了 `ch03_trial`，之後到正殿找掌門時 `ch03_trial` 會走 `ch03_trial_after`，玩家多半看不到新加的三選一問心劇情。
   - 建議：山門掌門只設 `ch03_sectmaster_met`，不要設 `ch03_trial`；改由正殿的 `ch03_trial_pass` 設定 `ch03_trial` 才開劍冢。

3. **`map_fragment` 仍沒有實際用途**
   - 檔案：`public/data/items.json`、`story/ch03.json`、`story/ch04.json`、`story/ch05.json`
   - 現況：藏經閣事件與寶箱都會給地圖殘卷，但沒有任何消耗或解鎖。
   - 建議：在 ch04 祭壇或 ch05 入口加一段 `take map_fragment` 的隱藏獎勵／捷徑，或讓它解鎖見聞錄的隱藏條目。

4. **結局後缺少收尾與結局收藏感**
   - 檔案：`src/main.ts`、`src/ui/menu.ts`、`public/data/lore.json`
   - 現況：結局播完後回到最終地圖，沒有「結局達成」提示、回標題或結局畫廊；見聞錄目前也只有「輪迴」條目，沒有結局 A／B。
   - 建議：結局末尾加返回標題或結局總覽；`lore.json` 補「結局 A・團圓」、「結局 B・獨行」條目，以 `ending_a`／`ending_b` 解鎖。

5. **`trial_answer_guard/origin/strength` 三個旗標尚未回收**
   - 檔案：`public/data/story/ch03.json`、`story/ch05.json`
   - 現況：玩家在問心選了答案，但後續沒有任何台詞讀取。
   - 建議：ch05 最終戰前或結局加一兩句呼應，讓選擇有回聲。

## P1：內容與體驗打磨

6. **音訊仍只有 WebAudio 合成**
   - BGM／SE 都靠 `src/core/audio.ts` 合成，缺少正式音樂與環境音；這是目前體感上最大的非美術缺口。
   - 可考慮每章獨立主題曲、Boss 戰音樂、結局曲、點擊／腳步／法術音效檔。

7. **未使用的 UI 框架素材**
   - 目前仍未被程式引用：`ui_panel`、`ui_dialog_box`、`ui_btn_normal/hover/active`、`ui_bar_hp/qi/exp_*`、`ui_elem_*`、`ui_cursor`、`ui_cursor_touch`、`ui_save_slot`、`ui_minimap_frame`、`ui_menu_ornament`、`ui_result_frame`、`ui_shop_shelf`。
   - 建議二選一：把 `ui_elem_*` 接進狀態頁／技能介面並考慮九宮格面板，或從 manifest 清掉未用素材，避免維護混淆。

8. **新道具與新劇情的專屬美術**
   - 目前已先用舊圖示／既有 CG 代替；生成 Prompt 見 `ART_PROMPTS.md`。
   - 最優先：`ico_wp_broken_sword`、`ico_wp_reforged_sword`、`ico_ac_dragon_ward`、`cg_ch01_well_sword`、`cg_ch04_ritual_fox`、`cg_ch05_fox_awaken`、`cg_ch05_reforge`。

9. **加入隊伍後的 NPC 仍留在原地**
   - 檔案：`public/data/maps/ch02.json`
   - 現況：蘇綰入隊後渡口仍站著蘇綰 NPC，鐵牛入隊後街上仍站著鐵牛 NPC。
   - 建議：加 `hideIf: "suwan_joined"`／`hideIf: "tieniu_joined"`，或改成入隊後的特殊台詞。

10. **ch04 祭壇族長通關後台詞過時**
    - 檔案：`public/data/maps/ch04.json`、`story/ch04.json`
    - 現況：`ch04_altar` 的 `miao_chief_altar` 在 `ch04_altar_seen` 後永遠說「清掉蠱蟲，才能進蠱洞」，即使 `ch04_clear` 後也一樣。
    - 建議：加 `ch04_clear` 分流台詞。

11. **首次戰鬥引導**
    - 目前沒有新手戰鬥提示；可在第一場竹林遭遇前加一兩句提示（五行相剋、點技能選敵人、連攜值滿了可用連攜）。

## P2：較長期

12. **好感度／羈絆提示與更多事件**
    - 目前羈絆用旗標計算並顯示在見聞錄，但遊戲中沒有升羈絆的 toast／提示；可加小型提示與更多 ch03／ch05 羈絆選項。

13. **無障礙與手機 UX**
    - 對話選項可補鍵盤方向鍵／Enter 操作與 focus 管理；手機目前有虛擬搖桿與簡單 media query，仍建議實機測 16:9 以下與窄螢幕的戰鬥指令面板。

14. **戰鬥平衡與存檔**
    - 模擬 50 場 Boss 勝率約 68%～74%，屬合理區間；可再跑 400 場細調。可考慮結局後自動存檔提示、結局畫廊與 New Game+。
