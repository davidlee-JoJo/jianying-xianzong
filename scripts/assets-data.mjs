/**
 * 《劍影仙蹤》美術素材資料源
 * ---------------------------------------------------------------
 * 這是唯一的事實來源 (single source of truth)。
 * 修改這裡 → 執行 `npm run sheet` → 重新產出 CSV / Excel。
 *
 * 欄位說明：
 *   id      編號（不可重複，程式會驗證）
 *   cat     大分類
 *   sub     子分類
 *   preset  風格預設代號（見 PRESETS）
 *   file    檔名（不含副檔名）
 *   dir     存放資料夾（相對於 public/assets/）
 *   desc    中文說明
 *   subject 主體 prompt 片段（英文，直接接在 STYLE_CORE 後面）
 *   ratio   生圖比例
 *   size    輸出尺寸
 *   frames  幀數
 *   wave    交付波次 0~5
 *   pri     優先度 ★ / ☆
 *   note    備註
 */

export const PROJECT = {
  title: '劍影仙蹤',
  subtitle: 'AI 美術素材工作單',
  version: '1.0.0',
  generated: '2026-12-14',
};

/* ------------------------------------------------------------------ */
/* 風格聖經                                                            */
/* ------------------------------------------------------------------ */

export const STYLE_CORE = `hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality`;

export const NEGATIVE = `text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition`;

export const PRESETS = [
  {
    code: 'S',
    name: '場景背景',
    prefix: `game background, 45-degree top-down isometric-ish view, wide establishing shot, no characters,`,
    ratio: '16:9',
    size: '2560x1440',
    bg: '不需去背',
    tips: '先生成中央 70%，再用 outpainting 補四周，避免邊緣扭曲。同地點的晝/昏/夜請用白天版 img2img 改光，不要重新生成。',
  },
  {
    code: 'C',
    name: 'CG 插畫',
    prefix: `key visual illustration, dramatic cinematic composition, two characters max,`,
    ratio: '16:9',
    size: '2560x1440',
    bg: '不需去背',
    tips: '可當宣傳圖，構圖要有明確視覺焦點與景深。',
  },
  {
    code: 'P',
    name: '角色立繪',
    prefix: `character portrait, full body standing, front view, neutral pose, plain white background, soft studio rim light,`,
    ratio: '2:3',
    size: '2048x3072',
    bg: '白底，需去背',
    tips: '先出定裝稿 → 鎖 seed → img2img (denoise 0.35) 換表情。人物佔畫面 85%，腳底對齊底部。',
  },
  {
    code: 'R',
    name: '定裝稿',
    prefix: `character design reference sheet, three views: front view, side view, back view, the same character repeated three times, T-pose neutral, full body, plain white background, consistent costume and weapon,`,
    ratio: '3:1',
    size: '3072x1024',
    bg: '白底，需去背',
    tips: '每個角色的第一張圖。定案後鎖 seed，之後所有立繪／行走／戰鬥圖都以它為參考圖。這張沒定案，其他圖全部白做。',
  },
  {
    code: 'W',
    name: '行走圖',
    prefix: `top-down 3/4 view character sprite, small full body, 2.5-head chibi proportion, plain white background,`,
    ratio: '1:1',
    size: '1024x1024',
    bg: '白底，需去背',
    tips: '唯一允許偏 chibi 的類別。寫實比例在 64x96 格子裡會糊掉。4 方向 x 4 幀。',
  },
  {
    code: 'B',
    name: '戰鬥 Sprite',
    prefix: `battle sprite, dynamic full body, side view facing right, plain white background,`,
    ratio: '3:4',
    size: '1024x1365',
    bg: '白底，需去背',
    tips: '一律面向右側，程式會自動翻轉。同角色所有動畫共用同一 seed 與定裝參考圖。',
  },
  {
    code: 'E',
    name: '敵人',
    prefix: `creature design, monster, side view facing right, plain white background,`,
    ratio: '1:1',
    size: '1024x1024',
    bg: '白底，需去背',
    tips: '面向右側。Boss 使用 1536x1536。',
  },
  {
    code: 'I',
    name: '圖示',
    prefix: `game item icon, 45-degree isometric view, centered, single soft drop shadow, clean edges, plain white background,`,
    ratio: '1:1',
    size: '512x512',
    bg: '白底，需去背',
    tips: '統一 45 度等角視角，四周留 8% 邊距。全部生成完再統一調色，否則金色會不一致。',
  },
  {
    code: 'X',
    name: '特效',
    prefix: `visual effect sprite, pure black background, additive glow, centered, no character,`,
    ratio: '1:1',
    size: '512x512',
    bg: '黑底，不需去背',
    tips: '程式用 mix-blend-mode: screen 疊加，黑會自動透明。務必純黑 #000000。',
  },
  {
    code: 'U',
    name: 'UI 元件',
    prefix: `game ui element, ornate Chinese cloud pattern, aged parchment texture, gold trim,`,
    ratio: '自訂',
    size: '自訂',
    bg: '依元件而定',
    tips: '先做一張「UI 元件母片」，其餘用 img2img 延伸，確保金色與材質一致。文字一律不要讓 AI 畫。',
  },
];

export const WORKFLOW = [
  ['① 角色定裝', '每個角色先生成「三視圖定裝稿」（正面／側面／背面），定案後當作後續所有圖的參考圖。'],
  ['② 固定種子', '同一角色所有圖使用同一個 seed，只改 prompt 的動作／表情段落。'],
  ['③ 圖生圖', '立繪表情差分：用定裝稿 img2img，denoise 0.35~0.45，只改臉部描述。'],
  ['④ 色彩鎖定', '全部生成完，統一過一組 LUT（暗部偏青、亮部偏暖黃），避免每張色調不一。'],
  ['⑤ 場景連貫', '同一地點的晝／昏／夜，用白天版 img2img 改光，不要重新生成，否則建築會變形。'],
  ['⑥ 手部修正', 'AI 最常崩的是握劍的手。武器類建議先畫手，再用 inpaint 補武器。'],
  ['⑦ 去背', '白底 → alpha 收縮 1px 去白邊 → 檢查髮絲邊緣。'],
  ['⑧ 打包', '縮放至目標尺寸 → WebP q80（背景）／PNG-8（精靈）→ atlas 合批 → 寫入 assets.json。'],
];

export const PITFALLS = [
  ['背景邊緣扭曲、建築變形', '先生成中央 70%，再用 outpainting 補四周。'],
  ['同一角色每次長得不一樣', '定裝稿 + 固定 seed + img2img，三件套缺一不可。'],
  ['立繪去背後有白邊', '生成時加 plain white background，去背後把 alpha 收縮 1px。'],
  ['手部崩壞', '縮小人物比重（佔 60% 而非 90%），或事後 inpaint。'],
  ['精靈圖每幀動作不連貫', '同 seed + 姿態控制（ControlNet / pose），只改肢體描述。'],
  ['每張圖色調不一致', '全部完成後統一過 LUT，不要在生成階段逐張手調。'],
  ['中文字生成失敗', '不要讓 AI 畫字。Logo 與字卡用真實書法字型排版。'],
  ['特效邊緣有黑邊', '特效用純黑底 + screen 混合，不要用白底去背。'],
];

/* ------------------------------------------------------------------ */
/* 素材清單                                                            */
/* ------------------------------------------------------------------ */

const A_SCENE = [
  // ---- A-1 主線場景 ----
  { id: 'A01', sub: '主線場景', preset: 'S', file: 'bg_title', dir: 'bg/', desc: '標題畫面：雲海劍峰', subject: `floating sword-shaped mountain peak above an endless sea of clouds, ancient stone gate with weathered sword carvings, dawn golden light, distant cranes, epic scale`, note: '左側留 40% 空白放 Logo', wave: 1, pri: '★' },
  { id: 'A02', sub: '主線場景', preset: 'S', file: 'bg_ch01_village_day', dir: 'bg/ch01/', desc: '青石村・白天', subject: `small ancient Chinese mountain village at midday, stone-paved path, wooden houses with grey tiled roofs, vegetable gardens, laundry lines, distant green hills, warm sunlight`, note: '可走區集中畫面中下', wave: 1, pri: '★' },
  { id: 'A03', sub: '主線場景', preset: 'S', file: 'bg_ch01_village_dusk', dir: 'bg/ch01/', desc: '青石村・黃昏', subject: `same village at dusk, orange-purple sky, lanterns being lit, long shadows, smoke from chimneys`, note: '由 A02 img2img，denoise 0.45', ref: 'A02', dn: 0.45, wave: 1, pri: '★' },
  { id: 'A04', sub: '主線場景', preset: 'S', file: 'bg_ch01_village_fire', dir: 'bg/ch01/', desc: '青石村・夜・火災', subject: `same village at night burning, collapsed roof, embers and thick smoke, red firelight on walls, ominous`, note: '由 A02 img2img，色調改紅', ref: 'A02', dn: 0.5, wave: 1, pri: '★' },
  { id: 'A05', sub: '主線場景', preset: 'S', file: 'bg_ch01_well', dir: 'bg/ch01/', desc: '村口古井', subject: `old stone well at village edge, moss and ivy, wooden bucket, single bare tree, overcast sky, quiet uneasy mood`, note: '', wave: 1, pri: '★' },
  { id: 'A06', sub: '主線場景', preset: 'S', file: 'bg_ch01_chief_house', dir: 'bg/ch01/', desc: '村長家・內景', subject: `interior of a village elder's wooden house, low table, tea set, hanging scrolls, paper window light, warm dim`, note: '室內，透視要收斂', wave: 1, pri: '★' },
  { id: 'A07', sub: '主線場景', preset: 'S', file: 'bg_ch01_herb_shop', dir: 'bg/ch01/', desc: '藥鋪・內景', subject: `interior of a traditional Chinese herbal medicine shop, hundreds of wooden drawers, hanging dried herbs, brass scale, green-tinted light`, note: '', wave: 1, pri: '★' },
  { id: 'A08', sub: '主線場景', preset: 'S', file: 'bg_ch01_bamboo', dir: 'bg/ch01/', desc: '竹林小徑', subject: `narrow path through dense bamboo forest, dappled light shafts, fallen leaves, mist between stalks`, note: '', wave: 1, pri: '★' },
  { id: 'A09', sub: '主線場景', preset: 'S', file: 'bg_ch02_dock', dir: 'bg/ch02/', desc: '雲夢澤・渡口', subject: `wooden pier on a vast misty marsh lake, moored small boat, reeds, distant water town silhouette, pale morning fog`, note: '', wave: 2, pri: '★' },
  { id: 'A10', sub: '主線場景', preset: 'S', file: 'bg_ch02_reed', dir: 'bg/ch02/', desc: '雲夢澤・蘆葦迷宮', subject: `endless reed maze in shallow water, tall silver reeds, narrow winding water path, low sun, disorienting`, note: '可生成 2 張拼接', wave: 2, pri: '☆' },
  { id: 'A11', sub: '主線場景', preset: 'S', file: 'bg_ch02_town', dir: 'bg/ch02/', desc: '水鄉街道', subject: `Jiangnan water town street, canal with stone bridge, white walls and black tiles, red lanterns, willow trees, light rain`, note: '', wave: 2, pri: '★' },
  { id: 'A12', sub: '主線場景', preset: 'S', file: 'bg_ch02_inn', dir: 'bg/ch02/', desc: '客棧大廳', subject: `interior of a lively ancient Chinese inn, wooden tables, hanging menu boards, wine jars, warm lantern light`, note: '', wave: 2, pri: '★' },
  { id: 'A13', sub: '主線場景', preset: 'S', file: 'bg_ch02_inn_room', dir: 'bg/ch02/', desc: '客棧客房', subject: `small inn guest room at night, wooden bed with canopy, oil lamp, paper window, moonlight`, note: '', wave: 2, pri: '☆' },
  { id: 'A14', sub: '主線場景', preset: 'S', file: 'bg_ch03_gate', dir: 'bg/ch03/', desc: '蜀山山門', subject: `imposing mountain gate of a sword sect, thousand stone steps, towering pines, carved sword motifs, clouds below, cold blue dawn`, note: '氣勢鏡頭，仰角', wave: 3, pri: '★' },
  { id: 'A15', sub: '主線場景', preset: 'S', file: 'bg_ch03_hall', dir: 'bg/ch03/', desc: '蜀山正殿', subject: `grand hall of a sword sect, towering pillars, bronze incense burners, hanging banners, shaft of light from high window, solemn`, note: '', wave: 3, pri: '★' },
  { id: 'A16', sub: '主線場景', preset: 'S', file: 'bg_ch03_tomb', dir: 'bg/ch03/', desc: '劍冢', subject: `underground sword tomb, thousands of ancient swords stabbed into rocky ground, blue spirit flames, floating dust, sacred eerie`, note: '關鍵場景，規格拉滿', wave: 3, pri: '★' },
  { id: 'A17', sub: '主線場景', preset: 'S', file: 'bg_ch03_library', dir: 'bg/ch03/', desc: '藏經閣', subject: `ancient scripture pavilion, towering bookshelves, scrolls, floating dust in light beam, candle`, note: '', wave: 3, pri: '☆' },
  { id: 'A18', sub: '主線場景', preset: 'S', file: 'bg_ch04_village', dir: 'bg/ch04/', desc: '苗寨廣場', subject: `Miao ethnic village on mountain terraces, wooden stilt houses, silver ornaments hanging, totem poles, drums, purple-red dusk`, note: '', wave: 4, pri: '★' },
  { id: 'A19', sub: '主線場景', preset: 'S', file: 'bg_ch04_altar', dir: 'bg/ch04/', desc: '苗寨祭壇', subject: `Miao sacrificial altar, stone circle, animal skulls, burning braziers, hanging colored cloth strips, ominous purple smoke`, note: '', wave: 4, pri: '★' },
  { id: 'A20', sub: '主線場景', preset: 'S', file: 'bg_ch04_cave', dir: 'bg/ch04/', desc: '蠱洞', subject: `humid limestone cave, glowing green moss and insect cocoons on walls, dripping water, narrow wooden walkway`, note: '', wave: 4, pri: '★' },
  { id: 'A21', sub: '主線場景', preset: 'S', file: 'bg_ch05_entrance', dir: 'bg/ch05/', desc: '幽冥地宮入口', subject: `entrance to an underworld palace, massive black stone doors with demon reliefs, crimson fog, broken chains`, note: '', wave: 5, pri: '★' },
  { id: 'A22', sub: '主線場景', preset: 'S', file: 'bg_ch05_blood', dir: 'bg/ch05/', desc: '血池', subject: `vast underground blood pool, stone bridges over crimson liquid, hanging cages, red glowing veins on walls`, note: '', wave: 5, pri: '★' },
  { id: 'A23', sub: '主線場景', preset: 'S', file: 'bg_ch05_throne', dir: 'bg/ch05/', desc: '王座廳', subject: `demon lord throne hall, giant bone throne, shattered pillars, floating embers, oppressive darkness with red backlight`, note: '', wave: 5, pri: '★' },
  { id: 'A24', sub: '主線場景', preset: 'S', file: 'bg_ch05_final', dir: 'bg/ch05/', desc: '天裂・最終戰場', subject: `sky torn open above a floating ruined temple, cracks of golden light, swirling debris, apocalyptic, epic final battle stage`, note: '最高規格', wave: 5, pri: '★' },

  // ---- A-2 戰鬥背景 ----
  { id: 'A25', sub: '戰鬥背景', preset: 'S', file: 'bt_bg_forest', dir: 'battle/bg/', desc: '竹林戰場', subject: `bamboo forest clearing, flat open ground in foreground for battle, mist, side-scrolling composition`, note: '前景留 35% 平地', wave: 1, pri: '★' },
  { id: 'A26', sub: '戰鬥背景', preset: 'S', file: 'bt_bg_water', dir: 'battle/bg/', desc: '水澤戰場', subject: `shallow marsh water battlefield, reeds on sides, distant water town, flat water surface foreground`, note: '', wave: 2, pri: '★' },
  { id: 'A27', sub: '戰鬥背景', preset: 'S', file: 'bt_bg_mountain', dir: 'battle/bg/', desc: '山道戰場', subject: `mountain cliff ledge, stone platform, clouds, pine silhouette, flat rock foreground`, note: '', wave: 3, pri: '★' },
  { id: 'A28', sub: '戰鬥背景', preset: 'S', file: 'bt_bg_tomb', dir: 'battle/bg/', desc: '劍冢戰場', subject: `sword tomb interior, swords in ground, blue flames, flat stone floor foreground`, note: '', wave: 3, pri: '★' },
  { id: 'A29', sub: '戰鬥背景', preset: 'S', file: 'bt_bg_cave', dir: 'battle/bg/', desc: '洞窟戰場', subject: `cave chamber, glowing moss, stalactites, flat wet floor`, note: '', wave: 4, pri: '★' },
  { id: 'A30', sub: '戰鬥背景', preset: 'S', file: 'bt_bg_temple', dir: 'battle/bg/', desc: '廢寺戰場', subject: `abandoned temple courtyard, broken statues, incense smoke, flat stone tiles`, note: '', wave: 5, pri: '★' },
  { id: 'A31', sub: '戰鬥背景', preset: 'S', file: 'bt_bg_palace', dir: 'battle/bg/', desc: '地宮戰場', subject: `underworld palace hall, black pillars, red braziers, flat obsidian floor`, note: '', wave: 5, pri: '★' },
  { id: 'A32', sub: '戰鬥背景', preset: 'S', file: 'bt_bg_void', dir: 'battle/bg/', desc: '虛空戰場（終戰）', subject: `void dimension, floating rock platform, swirling golden cracks, starless dark, flat platform foreground`, note: '最終戰用', wave: 5, pri: '★' },
  { id: 'A33', sub: '主線場景', preset: 'S', file: 'bg_ch01_home', dir: 'bg/ch01/', desc: '楚雲澈的家・內景', subject: `simple rustic interior of a poor herb gatherer's wooden house in a Chinese mountain village at dawn, woven bamboo herb basket and drying herbs by the wall, simple wooden bed with rough blanket, small clay stove, worn cloth belt hanging on a wooden peg, pale blue dawn mist visible through the open window, quiet lonely atmosphere`, note: '第一章開場醒來', wave: 1, pri: '☆' },
];

const B_CG = [
  { id: 'B01', sub: '章節 CG', preset: 'C', file: 'cg_ch01_awaken', dir: 'cg/', desc: '斷劍覺醒（序章高潮）', subject: `young swordsman kneeling in burning village at night, broken sword glowing with blue light in his hand, embers swirling, tears and determination`, note: '主角初登場', wave: 1, pri: '★' },
  { id: 'B02', sub: '章節 CG', preset: 'C', file: 'cg_ch02_boat', dir: 'cg/', desc: '澤上小舟・初見', subject: `boy and girl in a small boat on misty marsh at dawn, girl in white holding medicine basket, reeds, soft pink sky, first meeting`, note: '感情線起點', wave: 2, pri: '☆' },
  { id: 'B03', sub: '章節 CG', preset: 'C', file: 'cg_ch03_trial', dir: 'cg/', desc: '劍冢試煉', subject: `young swordsman standing in sword tomb surrounded by ten thousand floating swords, blue spirit light, trial of the sect`, note: '覺醒名場面', wave: 3, pri: '☆' },
  { id: 'B04', sub: '章節 CG', preset: 'C', file: 'cg_ch04_altar', dir: 'cg/', desc: '蠱母現身', subject: `giant insect mother goddess emerging from Miao altar, purple smoke, warriors below raising weapons, horror`, note: '', wave: 4, pri: '☆' },
  { id: 'B05', sub: '章節 CG', preset: 'C', file: 'cg_ch05_final', dir: 'cg/', desc: '最終對決', subject: `swordsman and demon lord clashing mid-air above torn sky, golden and crimson energy, debris, epic scale`, note: '', wave: 5, pri: '★' },
  { id: 'B06', sub: '結局 CG', preset: 'C', file: 'cg_ending_a', dir: 'cg/', desc: '結局 A・團圓', subject: `swordsman and healer girl standing on mountain peak at sunrise, hands held, warm golden light, peaceful, hopeful`, note: '', wave: 5, pri: '★' },
  { id: 'B07', sub: '結局 CG', preset: 'C', file: 'cg_ending_b', dir: 'cg/', desc: '結局 B・獨行', subject: `lone swordsman walking away on a snow-covered road, back view, sword on back, empty village behind, cold blue, melancholy`, note: '', wave: 5, pri: '★' },
  { id: 'B08', sub: '結局 CG', preset: 'C', file: 'cg_ending_c', dir: 'cg/', desc: '結局 C・輪迴', subject: `girl dissolving into petals of light under a giant tree, boy reaching out, ethereal white and gold, bittersweet`, note: '', wave: 5, pri: '☆' },
  { id: 'B09', sub: '共用', preset: 'C', file: 'cg_chapter_title', dir: 'cg/', desc: '章節字卡底圖', subject: `empty ancient scroll background with ink wash mountains and drifting clouds, large blank center area`, note: '5 章共用', wave: 1, pri: '★' },
  { id: 'B10', sub: '章節 CG', preset: 'C', file: 'cg_ch01_well_sword', dir: 'cg/', desc: '古井拾劍', subject: `pre-dawn misty Chinese mountain village, mossy ancient stone well, young swordsman in plain grey-blue hemp robe kneeling beside the well pulling out a half-broken ancient jian wrapped with faded grey cloth, cold blue spiritual glow reflecting in well water, quiet destiny`, note: '第一章古井取得斷劍', wave: 1, pri: '★' },
  { id: 'B11', sub: '章節 CG', preset: 'C', file: 'cg_ch02_inn_night', dir: 'cg/', desc: '客棧夜談', subject: `warm oil lamp on a wooden table inside a riverside Chinese inn room at night, towering muscular man in brown leather vest laughing softly, gentle girl healer in white and pale-green hanfu arranging medicine bottles, young swordsman seen from behind in foreground, open window showing misty water town rooftops and moonlight, intimate warm atmosphere`, note: 'ch02 客棧夜談', wave: 2, pri: '☆' },
  { id: 'B12', sub: '章節 CG', preset: 'C', file: 'cg_ch03_xuanzhen_memory', dir: 'cg/', desc: '玄真回憶無名劍客', subject: `old Chinese Daoist sword immortal in ragged grey robe with long white beard and wine gourd sitting on stone steps in a sword tomb, clear sorrowful eyes, behind him a ghostly memory vision in pale blue-gold light of a nameless swordsman walking alone into a rift in the sky with a broken sword, countless ancient swords planted in the earth, guilt and remembrance`, note: 'ch03 玄真酒後吐真言', wave: 3, pri: '☆' },
  { id: 'B13', sub: '章節 CG', preset: 'C', file: 'cg_ch04_ritual_fox', dir: 'cg/', desc: '祭壇白狐虛影', subject: `dark Miao altar inside a cavern lit by torches, girl in white ritual robe with gold embroidery bound at the center of a huge glowing crimson-purple insect talisman array, long hair loose, eyes closed in pain, vast translucent snow-white fox spirit silhouette rising behind her, black-and-crimson clad female assassin and young swordsman in grey-blue hemp robe tense in foreground`, note: 'ch04 祭壇白狐血脈暗示', wave: 4, pri: '★' },
  { id: 'B14', sub: '章節 CG', preset: 'C', file: 'cg_ch05_fox_awaken', dir: 'cg/', desc: '白狐血脈覺醒', subject: `entrance of a vast cold underground palace with ancient stone stairs descending into darkness, girl healer transformed in a white ritual robe with gold embroidery and glowing silver fox patterns, long hair loose, eyes closed in serene resolve, majestic translucent white fox spirit aura curling around her and flowing toward a broken sword, soft white sacred light, towering muscular man and young swordsman in silhouette behind her`, note: 'ch05 明說白狐血脈', wave: 5, pri: '★' },
  { id: 'B15', sub: '章節 CG', preset: 'C', file: 'cg_ch05_reforge', dir: 'cg/', desc: '天裂前斷劍重鑄', subject: `surreal void filled with countless floating broken swords like frozen rain of blades, young swordsman in grey-blue hemp robe holding the hilt as a glowing sword shard fuses back into the broken blade, radiant burst of warm golden and cold white sword light exploding from the seam, restored blade growing whole in his hands, white ritual-robed girl with silver fox embroidery watching with hope, shattered metal fragments and light particles swirling upward, epic sacred moment`, note: 'ch05 最終戰前重鑄斷劍', wave: 5, pri: '★' },
];

const C_PORTRAIT = [
  { id: 'C01', sub: '楚雲澈', preset: 'P', file: 'por_chuyunche_normal', dir: 'char/portrait/', desc: '楚雲澈・普通', subject: `17-year-old Chinese boy swordsman, plain grey-blue hemp robe with cloth belt, short messy black hair, worn leather boots, simple iron sword at waist, calm determined eyes`, note: '基準稿，其餘表情由此 img2img', wave: 1, pri: '★' },
  { id: 'C02', sub: '楚雲澈', preset: 'P', file: 'por_chuyunche_smile', dir: 'char/portrait/', desc: '楚雲澈・微笑', subject: `17-year-old Chinese boy swordsman, plain grey-blue hemp robe with cloth belt, short messy black hair, worn leather boots, simple iron sword at waist, gentle slight smile, relaxed shoulders`, note: 'img2img C01, denoise 0.35', ref: 'C01', wave: 1, pri: '★' },
  { id: 'C03', sub: '楚雲澈', preset: 'P', file: 'por_chuyunche_angry', dir: 'char/portrait/', desc: '楚雲澈・憤怒', subject: `17-year-old Chinese boy swordsman, plain grey-blue hemp robe with cloth belt, short messy black hair, worn leather boots, simple iron sword at waist, furious expression, gritted teeth, gripping sword hilt`, note: 'img2img C01, denoise 0.35', ref: 'C01', wave: 1, pri: '★' },
  { id: 'C04', sub: '楚雲澈', preset: 'P', file: 'por_chuyunche_sad', dir: 'char/portrait/', desc: '楚雲澈・悲傷', subject: `17-year-old Chinese boy swordsman, plain grey-blue hemp robe with cloth belt, short messy black hair, worn leather boots, simple iron sword at waist, downcast eyes, sorrowful, tear at corner of eye`, note: 'img2img C01, denoise 0.35', ref: 'C01', wave: 1, pri: '★' },
  { id: 'C05', sub: '蘇綰', preset: 'P', file: 'por_suwan_normal', dir: 'char/portrait/', desc: '蘇綰・普通', subject: `18-year-old Chinese girl healer, white and pale-green hanfu with embroidered herb patterns, long black hair half tied with jade pin, medicine basket, gentle eyes`, note: '基準稿', wave: 2, pri: '★' },
  { id: 'C06', sub: '蘇綰', preset: 'P', file: 'por_suwan_smile', dir: 'char/portrait/', desc: '蘇綰・微笑', subject: `18-year-old Chinese girl healer, white and pale-green hanfu, long black hair half tied with jade pin, medicine basket, soft warm smile, hands clasped`, note: 'img2img C05', ref: 'C05', wave: 2, pri: '★' },
  { id: 'C07', sub: '蘇綰', preset: 'P', file: 'por_suwan_shy', dir: 'char/portrait/', desc: '蘇綰・羞澀', subject: `18-year-old Chinese girl healer, white and pale-green hanfu, long black hair half tied with jade pin, medicine basket, blushing cheeks, looking away, hand near mouth`, note: 'img2img C05', ref: 'C05', wave: 2, pri: '★' },
  { id: 'C08', sub: '蘇綰', preset: 'P', file: 'por_suwan_sad', dir: 'char/portrait/', desc: '蘇綰・悲傷', subject: `18-year-old Chinese girl healer, white and pale-green hanfu, long black hair half tied with jade pin, medicine basket, teary eyes, biting lip`, note: 'img2img C05', ref: 'C05', wave: 2, pri: '★' },
  { id: 'C09', sub: '鐵牛', preset: 'P', file: 'por_tieniu_normal', dir: 'char/portrait/', desc: '鐵牛・普通', subject: `towering muscular Chinese man, 25, brown leather vest over bare chest, tiger-skin shoulder wrap, huge iron axe on back, thick eyebrows, honest face`, note: '基準稿', wave: 2, pri: '☆' },
  { id: 'C10', sub: '鐵牛', preset: 'P', file: 'por_tieniu_laugh', dir: 'char/portrait/', desc: '鐵牛・大笑', subject: `towering muscular Chinese man, brown leather vest, tiger-skin wrap, iron axe on back, loud open-mouthed laugh, hands on hips`, note: 'img2img C09', ref: 'C09', wave: 2, pri: '☆' },
  { id: 'C11', sub: '鐵牛', preset: 'P', file: 'por_tieniu_angry', dir: 'char/portrait/', desc: '鐵牛・怒吼', subject: `towering muscular Chinese man, brown leather vest, tiger-skin wrap, roaring, veins on neck, axe raised`, note: 'img2img C09', ref: 'C09', wave: 2, pri: '☆' },
  { id: 'C12', sub: '柳如煙', preset: 'P', file: 'por_liuruyan_normal', dir: 'char/portrait/', desc: '柳如煙・普通', subject: `22-year-old Chinese woman assassin, form-fitting black and crimson robe, high ponytail with red ribbon, hidden daggers, cold half-smile, sharp eyes`, note: '基準稿', wave: 4, pri: '☆' },
  { id: 'C13', sub: '柳如煙', preset: 'P', file: 'por_liuruyan_smirk', dir: 'char/portrait/', desc: '柳如煙・冷笑', subject: `22-year-old Chinese woman assassin, black and crimson robe, high ponytail with red ribbon, mocking smirk, arms crossed, hip cocked`, note: 'img2img C12', ref: 'C12', wave: 4, pri: '☆' },
  { id: 'C14', sub: '柳如煙', preset: 'P', file: 'por_liuruyan_serious', dir: 'char/portrait/', desc: '柳如煙・認真', subject: `22-year-old Chinese woman assassin, black and crimson robe, high ponytail, deadly serious, eyes narrowed, dagger drawn`, note: 'img2img C12', ref: 'C12', wave: 4, pri: '☆' },
  { id: 'C15', sub: '玄真', preset: 'P', file: 'por_xuanzhen_drunk', dir: 'char/portrait/', desc: '玄真・醉態', subject: `old Chinese Daoist sword immortal, 70, ragged grey robe, long white beard, wine gourd in hand, flushed cheeks, squinting drunken smile`, note: '基準稿', wave: 3, pri: '☆' },
  { id: 'C16', sub: '玄真', preset: 'P', file: 'por_xuanzhen_serious', dir: 'char/portrait/', desc: '玄真・劍仙真身', subject: `old Chinese Daoist sword immortal, 70, grey robe billowing, long white beard, sudden sharp gaze, sword aura, no longer drunk`, note: 'img2img C15, denoise 0.5', ref: 'C15', dn: 0.5, wave: 3, pri: '☆' },
  { id: 'C17', sub: '蘇綰', preset: 'P', file: 'por_suwan_ritual', dir: 'char/portrait/', desc: '蘇綰・祭服（終章）', subject: `18-year-old Chinese girl in white ritual robe with gold embroidery, long hair loose, standing inside a glowing seal circle, solemn, faint tears`, note: '由 R02 延伸，服裝大幅變更', ref: 'R02', dn: 0.65, wave: 4, pri: '☆' },
  { id: 'C18', sub: '楚雲澈', preset: 'P', file: 'por_chuyunche_saint', dir: 'char/portrait/', desc: '楚雲澈・劍聖（終章）', subject: `young Chinese swordsman in white and blue immortal robe, sword floating beside him, glowing runes, calm transcendent expression`, note: '由 R01 延伸，服裝大幅變更', ref: 'R01', dn: 0.65, wave: 5, pri: '☆' },
  { id: 'C19', sub: '蒼梧', preset: 'P', file: 'por_cangwu_human', dir: 'char/portrait/', desc: '蒼梧・人形', subject: `elegant demon lord, tall, black and gold robe with long sleeves, long white hair, cracked porcelain mask covering half face, floating faintly`, note: '與 F45／F46 共用 R06', ref: 'R06', dn: 0.55, wave: 5, pri: '★' },
  { id: 'C20', sub: '蘇綰', preset: 'P', file: 'por_suwan_fox', dir: 'char/portrait/', desc: '蘇綰・靈狐真身', subject: `nine-tailed white fox spirit, silver-white fur, nine translucent tails, glowing blue eyes, ethereal, faint girl silhouette within`, note: '由 R02 延伸，獸化變形', ref: 'R02', dn: 0.6, wave: 5, pri: '☆' },
  { id: 'C21', sub: '鐵牛', preset: 'P', file: 'por_tieniu_sad', dir: 'char/portrait/', desc: '鐵牛・落寞', subject: `towering muscular Chinese man, brown leather vest over bare chest, tiger-skin shoulder wrap, huge iron axe strapped on his back, usually cheerful face now lowered eyes and a quiet lonely expression`, note: '由 R03 延伸', ref: 'R03', dn: 0.45, wave: 2, pri: '☆' },
  { id: 'C22', sub: '柳如煙', preset: 'P', file: 'por_liuruyan_soft', dir: 'char/portrait/', desc: '柳如煙・釋然', subject: `22-year-old Chinese woman assassin, black and crimson robe, high ponytail with red ribbon, paired willow-leaf daggers at her belt, sharp guarded eyes softened with a faint relieved half-smile, relaxed shoulders`, note: '由 R04 延伸', ref: 'R04', dn: 0.45, wave: 4, pri: '☆' },
  { id: 'C23', sub: '玄真', preset: 'P', file: 'por_xuanzhen_sad', dir: 'char/portrait/', desc: '玄真・愧疚', subject: `old Chinese Daoist sword immortal, ragged grey robe, long white beard, wine gourd hanging at his waist, long straight sword held loosely, eyes filled with old guilt and grief, shoulders slightly bowed, no longer drunk`, note: '由 R05 延伸', ref: 'R05', dn: 0.45, wave: 3, pri: '☆' },
  { id: 'C24', sub: '蘇綰', preset: 'P', file: 'por_suwan_ritual_smile', dir: 'char/portrait/', desc: '蘇綰・祭服・堅定微笑', subject: `18-year-old Chinese girl healer in a white ritual robe with gold embroidery and subtle silver fox patterns, long black hair loose, gentle determined smile, calm clear eyes, faint white spiritual light around her sleeves`, note: '由 C17 延伸', ref: 'C17', dn: 0.45, wave: 5, pri: '☆' },
];

const D_NPC = [
  { id: 'D01', sub: 'NPC', preset: 'P', file: 'por_npc_chief', dir: 'char/portrait/', desc: '村長', subject: `kind old Chinese village elder, 70, grey beard, brown robe, wooden staff, weathered face`, note: '', wave: 1, pri: '★' },
  { id: 'D02', sub: 'NPC', preset: 'P', file: 'por_npc_herbalist', dir: 'char/portrait/', desc: '藥鋪老闆', subject: `middle-aged Chinese herb shop owner, round glasses, apron, ink-stained fingers, squinting`, note: '', wave: 1, pri: '★' },
  { id: 'D03', sub: 'NPC', preset: 'P', file: 'por_npc_innkeeper', dir: 'char/portrait/', desc: '客棧掌櫃', subject: `plump cheerful Chinese innkeeper woman, 45, towel on shoulder, hair bun, abacus`, note: '', wave: 2, pri: '☆' },
  { id: 'D04', sub: 'NPC', preset: 'P', file: 'por_npc_sectmaster', dir: 'char/portrait/', desc: '蜀山掌門', subject: `stern Chinese sword sect master, 50, white and silver robe, long straight sword, imposing, grey-streaked hair`, note: '', wave: 3, pri: '☆' },
  { id: 'D05', sub: 'NPC', preset: 'P', file: 'por_npc_elder', dir: 'char/portrait/', desc: '傳功長老', subject: `ancient Chinese sect elder, 80, hunched, long white eyebrows, holding a whisk`, note: '', wave: 3, pri: '☆' },
  { id: 'D06', sub: 'NPC', preset: 'P', file: 'por_npc_miao_chief', dir: 'char/portrait/', desc: '苗寨族長', subject: `Miao tribal chieftain woman, 55, elaborate silver headdress, dark indigo embroidered robe, tattooed chin`, note: '', wave: 4, pri: '☆' },
  { id: 'D07', sub: 'NPC', preset: 'P', file: 'por_npc_miao_girl', dir: 'char/portrait/', desc: '苗女阿蠻', subject: `Miao girl, 16, silver neck rings, colorful embroidered dress, bright curious eyes`, note: '', wave: 4, pri: '☆' },
  { id: 'D08', sub: 'NPC', preset: 'P', file: 'por_npc_drunk', dir: 'char/portrait/', desc: '酒館醉漢', subject: `scruffy Chinese drunkard, torn robe, wine stain, slumped against wall, bleary eyes`, note: '', wave: 2, pri: '☆' },
  { id: 'D09', sub: 'NPC', preset: 'P', file: 'por_npc_merchant', dir: 'char/portrait/', desc: '神秘商人', subject: `mysterious travelling merchant, hooded dark cloak, half-face mask, lantern, sly`, note: '', wave: 2, pri: '☆' },
  { id: 'D10', sub: 'NPC', preset: 'P', file: 'por_npc_spy', dir: 'char/portrait/', desc: '天樞閣密探', subject: `elegant Chinese spy in black, veiled hat, fan, standing in shadow`, note: '', wave: 3, pri: '☆' },
];

const E_WALK = [
  { id: 'E01', sub: '主角', preset: 'W', file: 'walk_chuyunche', dir: 'char/walk/', desc: '行走圖・楚雲澈', subject: `small chibi-proportioned Chinese boy swordsman in grey-blue robe, walking pose`, frames: 16, note: '4 方向 x 4 幀，每幀 128x192', wave: 1, pri: '★' },
  { id: 'E02', sub: '主角', preset: 'W', file: 'walk_suwan', dir: 'char/walk/', desc: '行走圖・蘇綰', subject: `small chibi-proportioned Chinese girl healer in white-green hanfu, walking pose`, frames: 16, note: '4 方向 x 4 幀', wave: 2, pri: '★' },
  { id: 'E03', sub: 'NPC', preset: 'W', file: 'walk_chief', dir: 'char/walk/', desc: '行走圖・村長', subject: `small old village elder with staff, walking`, frames: 16, note: '4 方向 x 4 幀', wave: 1, pri: '★' },
  { id: 'E04', sub: 'NPC', preset: 'W', file: 'walk_herbalist', dir: 'char/walk/', desc: '行走圖・藥鋪老闆', subject: `small middle-aged shopkeeper with apron, walking`, frames: 16, note: '4 方向 x 4 幀', wave: 1, pri: '★' },
  { id: 'E05', sub: '主角', preset: 'W', file: 'walk_tieniu', dir: 'char/walk/', desc: '行走圖・鐵牛', subject: `small chibi-proportioned bulky man with axe on back, walking`, frames: 16, note: '4 方向 x 4 幀', wave: 2, pri: '☆' },
  { id: 'E06', sub: '主角', preset: 'W', file: 'walk_liuruyan', dir: 'char/walk/', desc: '行走圖・柳如煙', subject: `small chibi-proportioned woman assassin in black robe, walking`, frames: 16, note: '4 方向 x 4 幀', wave: 4, pri: '☆' },
  { id: 'E07', sub: '主角', preset: 'W', file: 'walk_xuanzhen', dir: 'char/walk/', desc: '行走圖・玄真', subject: `small chibi-proportioned old Daoist with wine gourd, walking`, frames: 16, note: '4 方向 x 4 幀', wave: 3, pri: '☆' },
  { id: 'E08', sub: 'NPC', preset: 'W', file: 'walk_innkeeper', dir: 'char/walk/', desc: '行走圖・客棧掌櫃', subject: `small chibi-proportioned plump innkeeper woman, walking`, frames: 16, note: '4 方向 x 4 幀', wave: 2, pri: '☆' },
  { id: 'E09', sub: 'NPC', preset: 'W', file: 'walk_sectmaster', dir: 'char/walk/', desc: '行走圖・蜀山掌門', subject: `small chibi-proportioned sword sect master in white robe, walking`, frames: 16, note: '4 方向 x 4 幀', wave: 3, pri: '☆' },
  { id: 'E10', sub: 'NPC', preset: 'W', file: 'walk_elder', dir: 'char/walk/', desc: '行走圖・傳功長老', subject: `small chibi-proportioned ancient elder with whisk, walking`, frames: 16, note: '4 方向 x 4 幀', wave: 3, pri: '☆' },
  { id: 'E11', sub: 'NPC', preset: 'W', file: 'walk_miao_chief', dir: 'char/walk/', desc: '行走圖・苗寨族長', subject: `small chibi-proportioned Miao chieftain woman with silver headdress, walking`, frames: 16, note: '4 方向 x 4 幀', wave: 4, pri: '☆' },
  { id: 'E12', sub: 'NPC', preset: 'W', file: 'walk_miao_girl', dir: 'char/walk/', desc: '行走圖・苗女阿蠻', subject: `small chibi-proportioned Miao girl in embroidered dress, walking`, frames: 16, note: '4 方向 x 4 幀', wave: 4, pri: '☆' },
  { id: 'E13', sub: 'NPC', preset: 'W', file: 'walk_drunk', dir: 'char/walk/', desc: '行走圖・醉漢', subject: `small chibi-proportioned drunkard stumbling`, frames: 16, note: '4 方向 x 4 幀', wave: 2, pri: '☆' },
  { id: 'E14', sub: 'NPC', preset: 'W', file: 'walk_merchant', dir: 'char/walk/', desc: '行走圖・神秘商人', subject: `small chibi-proportioned hooded merchant, walking`, frames: 16, note: '4 方向 x 4 幀', wave: 2, pri: '☆' },
  { id: 'E15', sub: 'NPC', preset: 'W', file: 'walk_spy', dir: 'char/walk/', desc: '行走圖・密探', subject: `small chibi-proportioned veiled spy, walking`, frames: 16, note: '4 方向 x 4 幀', wave: 3, pri: '☆' },
];

// 戰鬥動畫：每個「角色動作」一列
const F_BATTLE = [
  { id: 'F01', sub: '楚雲澈', preset: 'B', file: 'bat_chuyunche_idle', dir: 'char/battle/', desc: '楚雲澈・待機', subject: `standing ready, sword lowered, subtle breathing`, frames: 6, note: '基準姿勢，其餘動畫由此延伸', wave: 1, pri: '★' },
  { id: 'F02', sub: '楚雲澈', preset: 'B', file: 'bat_chuyunche_attack', dir: 'char/battle/', desc: '楚雲澈・攻擊', subject: `dashing forward, horizontal sword slash, motion blur`, frames: 8, note: '同 seed', wave: 1, pri: '★' },
  { id: 'F03', sub: '楚雲澈', preset: 'B', file: 'bat_chuyunche_hurt', dir: 'char/battle/', desc: '楚雲澈・受擊', subject: `recoiling, head back, flinching`, frames: 3, note: '同 seed', wave: 1, pri: '★' },
  { id: 'F04', sub: '楚雲澈', preset: 'B', file: 'bat_chuyunche_cast', dir: 'char/battle/', desc: '楚雲澈・施法', subject: `sword raised overhead, blue energy gathering`, frames: 8, note: '同 seed', wave: 1, pri: '★' },
  { id: 'F05', sub: '楚雲澈', preset: 'B', file: 'bat_chuyunche_victory', dir: 'char/battle/', desc: '楚雲澈・勝利', subject: `sheathing sword, confident stance`, frames: 6, note: '同 seed', wave: 1, pri: '★' },

  { id: 'F06', sub: '蘇綰', preset: 'B', file: 'bat_suwan_idle', dir: 'char/battle/', desc: '蘇綰・待機', subject: `girl healer standing with medicine basket, gentle breathing`, frames: 6, note: '基準姿勢', wave: 2, pri: '★' },
  { id: 'F07', sub: '蘇綰', preset: 'B', file: 'bat_suwan_attack', dir: 'char/battle/', desc: '蘇綰・攻擊', subject: `throwing a fan of glowing herb powder`, frames: 8, note: '同 seed', wave: 2, pri: '★' },
  { id: 'F08', sub: '蘇綰', preset: 'B', file: 'bat_suwan_hurt', dir: 'char/battle/', desc: '蘇綰・受擊', subject: `recoiling, arms up, flinching`, frames: 3, note: '同 seed', wave: 2, pri: '★' },
  { id: 'F09', sub: '蘇綰', preset: 'B', file: 'bat_suwan_cast', dir: 'char/battle/', desc: '蘇綰・施法', subject: `palms together, green healing light`, frames: 8, note: '同 seed', wave: 2, pri: '★' },
  { id: 'F10', sub: '蘇綰', preset: 'B', file: 'bat_suwan_victory', dir: 'char/battle/', desc: '蘇綰・勝利', subject: `relieved smile, hands clasped`, frames: 6, note: '同 seed', wave: 2, pri: '★' },

  { id: 'F11', sub: '鐵牛', preset: 'B', file: 'bat_tieniu_idle', dir: 'char/battle/', desc: '鐵牛・待機', subject: `bulky man standing, axe resting on shoulder`, frames: 6, note: '基準姿勢', wave: 2, pri: '☆' },
  { id: 'F12', sub: '鐵牛', preset: 'B', file: 'bat_tieniu_attack', dir: 'char/battle/', desc: '鐵牛・攻擊', subject: `overhead axe smash, ground impact`, frames: 8, note: '同 seed', wave: 2, pri: '☆' },
  { id: 'F13', sub: '鐵牛', preset: 'B', file: 'bat_tieniu_hurt', dir: 'char/battle/', desc: '鐵牛・受擊', subject: `staggering back, grimacing`, frames: 3, note: '同 seed', wave: 2, pri: '☆' },
  { id: 'F14', sub: '鐵牛', preset: 'B', file: 'bat_tieniu_cast', dir: 'char/battle/', desc: '鐵牛・施法', subject: `roaring, red aura gathering`, frames: 8, note: '同 seed', wave: 2, pri: '☆' },
  { id: 'F15', sub: '鐵牛', preset: 'B', file: 'bat_tieniu_victory', dir: 'char/battle/', desc: '鐵牛・勝利', subject: `beating chest, laughing`, frames: 6, note: '同 seed', wave: 2, pri: '☆' },

  { id: 'F16', sub: '柳如煙', preset: 'B', file: 'bat_liuruyan_idle', dir: 'char/battle/', desc: '柳如煙・待機', subject: `woman assassin standing sideways, dagger reversed`, frames: 6, note: '基準姿勢', wave: 4, pri: '☆' },
  { id: 'F17', sub: '柳如煙', preset: 'B', file: 'bat_liuruyan_attack', dir: 'char/battle/', desc: '柳如煙・攻擊', subject: `spinning dagger throw, crimson streak`, frames: 8, note: '同 seed', wave: 4, pri: '☆' },
  { id: 'F18', sub: '柳如煙', preset: 'B', file: 'bat_liuruyan_hurt', dir: 'char/battle/', desc: '柳如煙・受擊', subject: `twisting away, wincing`, frames: 3, note: '同 seed', wave: 4, pri: '☆' },
  { id: 'F19', sub: '柳如煙', preset: 'B', file: 'bat_liuruyan_cast', dir: 'char/battle/', desc: '柳如煙・施法', subject: `poison mist released from sleeve, purple`, frames: 8, note: '同 seed', wave: 4, pri: '☆' },
  { id: 'F20', sub: '柳如煙', preset: 'B', file: 'bat_liuruyan_victory', dir: 'char/battle/', desc: '柳如煙・勝利', subject: `tossing dagger and catching it, smirk`, frames: 6, note: '同 seed', wave: 4, pri: '☆' },

  { id: 'F21', sub: '玄真', preset: 'B', file: 'bat_xuanzhen_idle', dir: 'char/battle/', desc: '玄真・待機', subject: `old Daoist standing loosely, gourd in hand, sword floating`, frames: 6, note: '基準姿勢', wave: 3, pri: '☆' },
  { id: 'F22', sub: '玄真', preset: 'B', file: 'bat_xuanzhen_attack', dir: 'char/battle/', desc: '玄真・攻擊', subject: `drunken sword dance, flowing robe, blue trail`, frames: 8, note: '同 seed', wave: 3, pri: '☆' },
  { id: 'F23', sub: '玄真', preset: 'B', file: 'bat_xuanzhen_hurt', dir: 'char/battle/', desc: '玄真・受擊', subject: `stumbling back, robe fluttering`, frames: 3, note: '同 seed', wave: 3, pri: '☆' },
  { id: 'F24', sub: '玄真', preset: 'B', file: 'bat_xuanzhen_cast', dir: 'char/battle/', desc: '玄真・施法', subject: `ten thousand sword illusions around him, golden light`, frames: 8, note: '同 seed', wave: 3, pri: '☆' },
  { id: 'F25', sub: '玄真', preset: 'B', file: 'bat_xuanzhen_victory', dir: 'char/battle/', desc: '玄真・勝利', subject: `drinking from gourd, satisfied`, frames: 6, note: '同 seed', wave: 3, pri: '☆' },

  // ---- 敵人 ----
  { id: 'F26', sub: '敵人', preset: 'E', file: 'enemy_wolf', dir: 'enemy/', desc: '野狼', subject: `feral grey wolf, matted fur, glowing yellow eyes, snarling`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 1, pri: '★' },
  { id: 'F27', sub: '敵人', preset: 'E', file: 'enemy_boar', dir: 'enemy/', desc: '山豬妖', subject: `mutated boar demon, tusks, bony armor plates, red eyes`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 1, pri: '★' },
  { id: 'F28', sub: '敵人', preset: 'E', file: 'enemy_wisp', dir: 'enemy/', desc: '鬼火', subject: `floating blue ghost flame with faint screaming face, trailing embers`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 1, pri: '★' },
  { id: 'F29', sub: '敵人', preset: 'E', file: 'enemy_drowned', dir: 'enemy/', desc: '水鬼', subject: `drowned corpse spirit, dripping, long black hair over face, pale blue`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 2, pri: '☆' },
  { id: 'F30', sub: '敵人', preset: 'E', file: 'enemy_reed', dir: 'enemy/', desc: '蘆葦妖', subject: `humanoid bundle of reeds and vines, hollow eyes, swamp`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 2, pri: '☆' },
  { id: 'F31', sub: '敵人', preset: 'E', file: 'enemy_gu_swarm', dir: 'enemy/', desc: '蠱蟲群', subject: `swarm of black centipedes and beetles forming a shape`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 4, pri: '☆' },
  { id: 'F32', sub: '敵人', preset: 'E', file: 'enemy_golem', dir: 'enemy/', desc: '石傀儡', subject: `stone golem made of carved temple fragments, glowing runes`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 3, pri: '☆' },
  { id: 'F33', sub: '敵人', preset: 'E', file: 'enemy_sword_spirit', dir: 'enemy/', desc: '劍靈', subject: `ghostly swordsman made of blue light, translucent, floating swords`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 3, pri: '☆' },
  { id: 'F34', sub: '敵人', preset: 'E', file: 'enemy_spider', dir: 'enemy/', desc: '毒蛛', subject: `giant purple spider, dripping venom, multiple eyes`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 4, pri: '☆' },
  { id: 'F35', sub: '敵人', preset: 'E', file: 'enemy_gu_master', dir: 'enemy/', desc: '蠱師', subject: `Miao shaman in black robe, insect mask, holding a jar`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 4, pri: '☆' },
  { id: 'F36', sub: '敵人', preset: 'E', file: 'enemy_soldier', dir: 'enemy/', desc: '幽冥鬼卒', subject: `underworld soldier, bone armor, tattered banner, crimson glow`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 5, pri: '☆' },
  { id: 'F37', sub: '敵人', preset: 'E', file: 'enemy_bat', dir: 'enemy/', desc: '血蝠', subject: `giant blood bat, torn wings, red veins`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 5, pri: '☆' },
  { id: 'F38', sub: '敵人', preset: 'E', file: 'enemy_skeleton', dir: 'enemy/', desc: '骨甲兵', subject: `skeleton warrior in black lacquered armor, halberd`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 5, pri: '☆' },
  { id: 'F39', sub: '敵人', preset: 'E', file: 'enemy_phantom', dir: 'enemy/', desc: '幻影', subject: `mirror image of a swordsman made of smoke, distorted`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 3, pri: '☆' },
  { id: 'F40', sub: '敵人', preset: 'E', file: 'enemy_assassin', dir: 'enemy/', desc: '天樞殺手', subject: `assassin in dark blue, twin blades, masked`, frames: 13, note: 'idle 4 / attack 6 / hurt 3', wave: 5, pri: '☆' },

  // ---- Boss ----
  { id: 'F41', sub: 'Boss', preset: 'E', file: 'boss_wolf_king', dir: 'boss/', desc: '妖狼王', subject: `colossal three-eyed wolf king, scarred, mane of shadow, standing on bones`, frames: 27, note: 'idle 6 / attack 8 / hurt 3 / special 10，尺寸 1536x1536', wave: 1, pri: '★' },
  { id: 'F42', sub: 'Boss', preset: 'E', file: 'boss_dragon', dir: 'boss/', desc: '澤主蛟龍', subject: `serpentine marsh dragon, moss-covered scales, antlers, water dripping`, frames: 27, note: '同上', wave: 2, pri: '☆' },
  { id: 'F43', sub: 'Boss', preset: 'E', file: 'boss_tomb_guardian', dir: 'boss/', desc: '劍冢守護者', subject: `armored spirit knight fused with thousands of swords, no face, blue flame`, frames: 27, note: '同上', wave: 3, pri: '☆' },
  { id: 'F44', sub: 'Boss', preset: 'E', file: 'boss_gu_mother', dir: 'boss/', desc: '蠱母', subject: `giant insect goddess, humanoid upper body, centipede lower body, purple chitin`, frames: 27, note: '同上', wave: 4, pri: '☆' },
  { id: 'F45', sub: 'Boss', lookKey: '蒼梧', preset: 'E', file: 'boss_cangwu', dir: 'boss/', desc: '蒼梧', subject: `elegant demon lord in black and gold robes, long white hair, cracked porcelain mask, floating`, frames: 27, note: 'idle 6 / attack 8 / hurt 3 / special 10，參考 R06', wave: 5, pri: '★' },
  { id: 'F46', sub: 'Boss', lookKey: '蒼梧', preset: 'E', file: 'boss_cangwu_true', dir: 'boss/', desc: '蒼梧・真身', subject: `colossal demon god form, obsidian skin, six arms, golden cracks across body, halo of broken swords`, frames: 27, note: 'idle 6 / attack 8 / hurt 3 / special 10，參考 R06', wave: 5, pri: '★' },
];

const G_ITEM = [
  // 武器
  { id: 'G01', sub: '武器', preset: 'I', file: 'ico_wp_iron_sword', dir: 'item/', desc: '鐵劍', subject: `simple worn iron jian sword, plain hilt`, note: '', wave: 1, pri: '★' },
  { id: 'G02', sub: '武器', preset: 'I', file: 'ico_wp_qingfeng', dir: 'item/', desc: '青鋒劍', subject: `elegant slender jian sword, pale green jade hilt, cloud engraving`, note: '', wave: 1, pri: '★' },
  { id: 'G03', sub: '武器', preset: 'I', file: 'ico_wp_duanshui', dir: 'item/', desc: '斷水劍', subject: `straight sword with water-ripple pattern blade, blue tassel`, note: '', wave: 2, pri: '☆' },
  { id: 'G04', sub: '武器', preset: 'I', file: 'ico_wp_chixiao', dir: 'item/', desc: '赤霄劍', subject: `crimson flaming sword, ember particles`, note: '', wave: 3, pri: '☆' },
  { id: 'G05', sub: '武器', preset: 'I', file: 'ico_wp_miao_dao', dir: 'item/', desc: '苗刀', subject: `curved Miao broadsword, silver and bone handle`, note: '', wave: 4, pri: '☆' },
  { id: 'G06', sub: '武器', preset: 'I', file: 'ico_wp_axe', dir: 'item/', desc: '開山斧', subject: `heavy iron battle axe, leather-wrapped shaft`, note: '', wave: 2, pri: '☆' },
  { id: 'G07', sub: '武器', preset: 'I', file: 'ico_wp_dagger', dir: 'item/', desc: '柳葉匕', subject: `paired willow-leaf daggers, black sheath`, note: '', wave: 4, pri: '☆' },
  { id: 'G08', sub: '武器', preset: 'I', file: 'ico_wp_whisk', dir: 'item/', desc: '拂塵', subject: `Daoist horsetail whisk, white jade handle`, note: '', wave: 3, pri: '☆' },
  { id: 'G09', sub: '武器', preset: 'I', file: 'ico_wp_bow', dir: 'item/', desc: '長弓', subject: `lacquered longbow, silk string`, note: '', wave: 3, pri: '☆' },
  { id: 'G10', sub: '武器', preset: 'I', file: 'ico_wp_fan', dir: 'item/', desc: '折扇', subject: `folding fan with ink landscape painting, steel ribs`, note: '', wave: 3, pri: '☆' },
  { id: 'G11', sub: '武器', preset: 'I', file: 'ico_wp_flute', dir: 'item/', desc: '玉簫', subject: `white jade flute with tassel`, note: '', wave: 3, pri: '☆' },
  { id: 'G12', sub: '武器', preset: 'I', file: 'ico_wp_heavy', dir: 'item/', desc: '玄鐵重劍', subject: `massive black meteoric iron greatsword`, note: '', wave: 3, pri: '☆' },
  // 防具
  { id: 'G13', sub: '防具', preset: 'I', file: 'ico_ar_cloth', dir: 'item/', desc: '粗布衣', subject: `coarse hemp robe folded neatly`, note: '', wave: 1, pri: '★' },
  { id: 'G14', sub: '防具', preset: 'I', file: 'ico_ar_leather', dir: 'item/', desc: '皮甲', subject: `studded leather armor vest`, note: '', wave: 1, pri: '★' },
  { id: 'G15', sub: '防具', preset: 'I', file: 'ico_ar_daoist', dir: 'item/', desc: '道袍', subject: `grey Daoist robe with bagua embroidery`, note: '', wave: 3, pri: '☆' },
  { id: 'G16', sub: '防具', preset: 'I', file: 'ico_ar_scale', dir: 'item/', desc: '鱗甲', subject: `fish-scale lamellar armor`, note: '', wave: 2, pri: '☆' },
  { id: 'G17', sub: '防具', preset: 'I', file: 'ico_ar_robe', dir: 'item/', desc: '法衣', subject: `flowing white silk spell robe with gold trim`, note: '', wave: 3, pri: '☆' },
  { id: 'G18', sub: '防具', preset: 'I', file: 'ico_ar_hedgehog', dir: 'item/', desc: '軟蝟甲', subject: `spiked soft armor`, note: '', wave: 4, pri: '☆' },
  { id: 'G19', sub: '防具', preset: 'I', file: 'ico_ar_cloak', dir: 'item/', desc: '斗篷', subject: `dark travel cloak with hood`, note: '', wave: 2, pri: '☆' },
  { id: 'G20', sub: '防具', preset: 'I', file: 'ico_ar_warrobe', dir: 'item/', desc: '雲紋戰袍', subject: `blue cloud-patterned battle robe`, note: '', wave: 3, pri: '☆' },
  // 飾品
  { id: 'G21', sub: '飾品', preset: 'I', file: 'ico_ac_jade', dir: 'item/', desc: '玉珮', subject: `white jade pendant on red cord`, note: '', wave: 1, pri: '★' },
  { id: 'G22', sub: '飾品', preset: 'I', file: 'ico_ac_charm', dir: 'item/', desc: '護身符', subject: `yellow paper talisman with red seal script`, note: '', wave: 1, pri: '★' },
  { id: 'G23', sub: '飾品', preset: 'I', file: 'ico_ac_bell', dir: 'item/', desc: '銀鈴', subject: `silver bell with engraved pattern`, note: '', wave: 4, pri: '☆' },
  { id: 'G24', sub: '飾品', preset: 'I', file: 'ico_ac_hairpin', dir: 'item/', desc: '髮簪', subject: `jade hairpin with butterfly`, note: '', wave: 2, pri: '☆' },
  { id: 'G25', sub: '飾品', preset: 'I', file: 'ico_ac_beads', dir: 'item/', desc: '念珠', subject: `wooden prayer beads`, note: '', wave: 3, pri: '☆' },
  { id: 'G26', sub: '飾品', preset: 'I', file: 'ico_ac_tassel', dir: 'item/', desc: '劍穗', subject: `red sword tassel`, note: '', wave: 3, pri: '☆' },
  // 丹藥
  { id: 'G27', sub: '丹藥', preset: 'I', file: 'ico_pt_wound', dir: 'item/', desc: '金創藥', subject: `small ceramic jar of wound salve, red label`, note: '', wave: 1, pri: '★' },
  { id: 'G28', sub: '丹藥', preset: 'I', file: 'ico_pt_qi', dir: 'item/', desc: '回氣丹', subject: `round white pill on a porcelain spoon`, note: '', wave: 1, pri: '★' },
  { id: 'G29', sub: '丹藥', preset: 'I', file: 'ico_pt_antidote', dir: 'item/', desc: '解毒散', subject: `green powder packet, bamboo leaf wrap`, note: '', wave: 1, pri: '★' },
  { id: 'G30', sub: '丹藥', preset: 'I', file: 'ico_pt_revive', dir: 'item/', desc: '還魂香', subject: `glowing golden incense stick`, note: '', wave: 2, pri: '☆' },
  { id: 'G31', sub: '丹藥', preset: 'I', file: 'ico_pt_strength', dir: 'item/', desc: '大力丸', subject: `red muscular pill, steam`, note: '', wave: 2, pri: '☆' },
  { id: 'G32', sub: '丹藥', preset: 'I', file: 'ico_pt_guard', dir: 'item/', desc: '龜息丹', subject: `blue turtle-shell pill`, note: '', wave: 3, pri: '☆' },
  { id: 'G33', sub: '丹藥', preset: 'I', file: 'ico_pt_calm', dir: 'item/', desc: '清心散', subject: `clear crystal vial of blue liquid`, note: '', wave: 3, pri: '☆' },
  { id: 'G34', sub: '丹藥', preset: 'I', file: 'ico_pt_life', dir: 'item/', desc: '續命丹', subject: `dark red pill with gold veins`, note: '', wave: 4, pri: '☆' },
  { id: 'G35', sub: '丹藥', preset: 'I', file: 'ico_pt_tea', dir: 'item/', desc: '醒神茶', subject: `cup of steaming herbal tea`, note: '', wave: 1, pri: '☆' },
  { id: 'G36', sub: '丹藥', preset: 'I', file: 'ico_pt_supreme', dir: 'item/', desc: '九轉還魂丹', subject: `nine-layered golden elixir, radiant`, note: '', wave: 5, pri: '☆' },
  // 素材
  { id: 'G37', sub: '素材', preset: 'I', file: 'ico_mt_demon_core', dir: 'item/', desc: '妖丹', subject: `glowing purple demon core crystal`, note: '', wave: 1, pri: '★' },
  { id: 'G38', sub: '素材', preset: 'I', file: 'ico_mt_spider_silk', dir: 'item/', desc: '蛛絲', subject: `coil of white spider silk`, note: '', wave: 1, pri: '★' },
  { id: 'G39', sub: '素材', preset: 'I', file: 'ico_mt_wolf_fang', dir: 'item/', desc: '狼牙', subject: `large curved wolf fang`, note: '', wave: 1, pri: '☆' },
  { id: 'G40', sub: '素材', preset: 'I', file: 'ico_mt_lingzhi', dir: 'item/', desc: '靈芝', subject: `red lingzhi mushroom`, note: '', wave: 2, pri: '☆' },
  { id: 'G41', sub: '素材', preset: 'I', file: 'ico_mt_cold_iron', dir: 'item/', desc: '寒鐵礦', subject: `chunk of blue-black iron ore`, note: '', wave: 3, pri: '☆' },
  { id: 'G42', sub: '素材', preset: 'I', file: 'ico_mt_snake_gall', dir: 'item/', desc: '蛇膽', subject: `dark green snake gallbladder in jar`, note: '', wave: 2, pri: '☆' },
  { id: 'G43', sub: '素材', preset: 'I', file: 'ico_mt_gu_worm', dir: 'item/', desc: '蠱蟲', subject: `glass jar with writhing black worm`, note: '', wave: 4, pri: '☆' },
  { id: 'G44', sub: '素材', preset: 'I', file: 'ico_mt_blood_jade', dir: 'item/', desc: '血玉', subject: `crimson jade stone, translucent`, note: '', wave: 5, pri: '☆' },
  { id: 'G45', sub: '素材', preset: 'I', file: 'ico_mt_dragon_scale', dir: 'item/', desc: '龍鱗', subject: `iridescent blue-green scale`, note: '', wave: 4, pri: '☆' },
  { id: 'G46', sub: '素材', preset: 'I', file: 'ico_mt_he_shou_wu', dir: 'item/', desc: '千年何首烏', subject: `gnarled old root, human-shaped`, note: '', wave: 3, pri: '☆' },
  { id: 'G47', sub: '素材', preset: 'I', file: 'ico_mt_talisman_paper', dir: 'item/', desc: '符紙', subject: `stack of blank yellow talisman paper`, note: '', wave: 3, pri: '☆' },
  { id: 'G48', sub: '素材', preset: 'I', file: 'ico_mt_soul_crystal', dir: 'item/', desc: '魂晶', subject: `pale blue soul crystal with trapped mist`, note: '', wave: 5, pri: '☆' },
  // 任務道具
  { id: 'G49', sub: '任務道具', preset: 'I', file: 'ico_qs_letter', dir: 'item/', desc: '書信', subject: `old sealed letter with red wax`, note: '', wave: 1, pri: '★' },
  { id: 'G50', sub: '任務道具', preset: 'I', file: 'ico_qs_bronze_key', dir: 'item/', desc: '青銅鑰匙', subject: `ornate bronze key with cloud head`, note: '', wave: 1, pri: '★' },
  { id: 'G51', sub: '任務道具', preset: 'I', file: 'ico_qs_half_jade', dir: 'item/', desc: '半塊玉佩', subject: `broken half of a jade pendant`, note: '', wave: 2, pri: '☆' },
  { id: 'G52', sub: '任務道具', preset: 'I', file: 'ico_qs_map', dir: 'item/', desc: '地圖殘卷', subject: `torn map fragment on old paper`, note: '', wave: 3, pri: '☆' },
  { id: 'G53', sub: '任務道具', preset: 'I', file: 'ico_qs_token', dir: 'item/', desc: '苗寨令牌', subject: `Miao tribal wooden token with totem`, note: '', wave: 4, pri: '☆' },
  { id: 'G54', sub: '任務道具', preset: 'I', file: 'ico_qs_sword_shard', dir: 'item/', desc: '斷劍碎片', subject: `glowing fragment of a broken sword`, note: '', wave: 5, pri: '☆' },
  { id: 'G55', sub: '武器', preset: 'I', file: 'ico_wp_broken_sword', dir: 'item/', desc: '斷劍', subject: `a short broken ancient Chinese jian sword, only half of the blade remains, jagged snapped edge, worn rusty iron with faint cold blue spiritual glow along the fracture, faded grey cloth wrapped around the hilt`, note: '主角開場斷劍', wave: 1, pri: '★' },
  { id: 'G56', sub: '武器', preset: 'I', file: 'ico_wp_reforged_sword', dir: 'item/', desc: '斷劍・重鑄', subject: `a fully restored ancient Chinese jian sword, seamless glowing golden-white seam where the broken blade was reforged, cold steel blade with warm golden spiritual light, faded grey cloth still wrapped around the hilt, small floating sword-light motes`, note: '天裂前重鑄', wave: 5, pri: '★' },
  { id: 'G57', sub: '飾品', preset: 'I', file: 'ico_ac_dragon_ward', dir: 'item/', desc: '龍鱗護符', subject: `an ornate Chinese protective talisman amulet, a luminous blue-green dragon scale set in aged bronze, folded yellow talisman paper strips with red cinnabar brush marks, braided crimson and gold cord, subtle water-vapor glow`, note: '龍鱗煉製護符', wave: 4, pri: '☆' },
];

const H_SKILL = [
  { id: 'H01', sub: '劍系', preset: 'I', file: 'skl_yujian', dir: 'skill/', desc: '御劍術', subject: `a sword flying on a blue energy trail`, note: '', wave: 1, pri: '★' },
  { id: 'H02', sub: '劍系', preset: 'I', file: 'skl_wanjian', dir: 'skill/', desc: '萬劍訣', subject: `dozens of small swords radiating in a circle`, note: '', wave: 1, pri: '★' },
  { id: 'H03', sub: '劍系', preset: 'I', file: 'skl_pokong', dir: 'skill/', desc: '破空斬', subject: `crescent white slash cutting through air`, note: '', wave: 1, pri: '★' },
  { id: 'H04', sub: '劍系', preset: 'I', file: 'skl_meteor', dir: 'skill/', desc: '流星趕月', subject: `sword streaking like a meteor`, note: '', wave: 3, pri: '☆' },
  { id: 'H05', sub: '劍系', preset: 'I', file: 'skl_tiangang', dir: 'skill/', desc: '天罡劍陣', subject: `circular formation of swords with runes`, note: '', wave: 3, pri: '☆' },
  { id: 'H06', sub: '劍系', preset: 'I', file: 'skl_jianxin', dir: 'skill/', desc: '劍心通明', subject: `glowing sword inside a lotus of light`, note: '', wave: 3, pri: '☆' },
  { id: 'H07', sub: '五行', preset: 'I', file: 'skl_metal', dir: 'skill/', desc: '庚金劍氣', subject: `golden metal sword qi, sharp geometric shards`, note: '', wave: 1, pri: '★' },
  { id: 'H08', sub: '五行', preset: 'I', file: 'skl_wood', dir: 'skill/', desc: '青藤纏繞', subject: `green thorny vines coiling`, note: '', wave: 2, pri: '★' },
  { id: 'H09', sub: '五行', preset: 'I', file: 'skl_water', dir: 'skill/', desc: '寒冰咒', subject: `ice crystal shards and frost`, note: '', wave: 2, pri: '★' },
  { id: 'H10', sub: '五行', preset: 'I', file: 'skl_fire', dir: 'skill/', desc: '烈焰符', subject: `flaming talisman paper burning`, note: '', wave: 1, pri: '★' },
  { id: 'H11', sub: '五行', preset: 'I', file: 'skl_earth', dir: 'skill/', desc: '落石術', subject: `falling boulders with dust`, note: '', wave: 3, pri: '★' },
  { id: 'H12', sub: '五行', preset: 'I', file: 'skl_thunder', dir: 'skill/', desc: '五雷正法', subject: `blue lightning bolt striking`, note: '', wave: 3, pri: '☆' },
  { id: 'H13', sub: '五行', preset: 'I', file: 'skl_wind', dir: 'skill/', desc: '罡風訣', subject: `swirling wind blades, leaves`, note: '', wave: 3, pri: '☆' },
  { id: 'H14', sub: '五行', preset: 'I', file: 'skl_light', dir: 'skill/', desc: '淨世梵音', subject: `radiant golden bell with lotus`, note: '', wave: 3, pri: '☆' },
  { id: 'H15', sub: '輔助', preset: 'I', file: 'skl_heal', dir: 'skill/', desc: '回春術', subject: `green healing light and petals`, note: '', wave: 1, pri: '★' },
  { id: 'H16', sub: '輔助', preset: 'I', file: 'skl_revive', dir: 'skill/', desc: '復甦', subject: `golden phoenix feather glow`, note: '', wave: 2, pri: '★' },
  { id: 'H17', sub: '輔助', preset: 'I', file: 'skl_shield', dir: 'skill/', desc: '金剛護體', subject: `golden barrier shield`, note: '', wave: 3, pri: '☆' },
  { id: 'H18', sub: '輔助', preset: 'I', file: 'skl_haste', dir: 'skill/', desc: '疾風步', subject: `wind swirl around boots`, note: '', wave: 2, pri: '☆' },
  { id: 'H19', sub: '輔助', preset: 'I', file: 'skl_detox', dir: 'skill/', desc: '解毒咒', subject: `clear water droplet dissolving purple poison`, note: '', wave: 2, pri: '☆' },
  { id: 'H20', sub: '輔助', preset: 'I', file: 'skl_focus', dir: 'skill/', desc: '聚氣訣', subject: `swirling qi spiral, blue-white`, note: '', wave: 1, pri: '★' },
];

const I_UI = [
  { id: 'I01', sub: '對話', preset: 'U', file: 'ui_dialog_box', dir: 'ui/', desc: '對話框（九宮格）', subject: `horizontal dialogue box, aged parchment, ink-wash cloud corners, gold trim, empty center`, size: '1024x384', note: '需標註九宮格切點', wave: 0, pri: '★' },
  { id: 'I02', sub: '面板', preset: 'U', file: 'ui_panel', dir: 'ui/', desc: '選單面板（九宮格）', subject: `ornate vertical menu panel, dark wood and gold cloud pattern, empty center`, size: '1024x1024', note: '需標註九宮格切點', wave: 0, pri: '★' },
  { id: 'I03', sub: '按鈕', preset: 'U', file: 'ui_btn_normal', dir: 'ui/', desc: '按鈕・一般', subject: `small horizontal button, jade-inlaid gold frame, no text`, size: '512x160', note: '', wave: 0, pri: '★' },
  { id: 'I04', sub: '按鈕', preset: 'U', file: 'ui_btn_hover', dir: 'ui/', desc: '按鈕・懸停', subject: `small horizontal button, jade-inlaid gold frame, brighter glow, no text`, size: '512x160', note: '由 I03 改亮度', ref: 'I03', dn: 0.25, wave: 0, pri: '★' },
  { id: 'I05', sub: '按鈕', preset: 'U', file: 'ui_btn_active', dir: 'ui/', desc: '按鈕・按下', subject: `small horizontal button, jade-inlaid gold frame, pressed inset shadow, no text`, size: '512x160', note: '由 I03 改陰影', ref: 'I03', dn: 0.3, wave: 0, pri: '★' },
  { id: 'I06', sub: '狀態條', preset: 'U', file: 'ui_bar_hp_bg', dir: 'ui/', desc: '血條底', subject: `ornate horizontal gauge bar frame, empty center channel`, size: '512x64', note: '', wave: 0, pri: '★' },
  { id: 'I07', sub: '狀態條', preset: 'U', file: 'ui_bar_hp_fill', dir: 'ui/', desc: '血條填色', subject: `horizontal gradient fill, deep red to bright red`, size: '512x64', note: '可純色塊', wave: 0, pri: '★' },
  { id: 'I08', sub: '狀態條', preset: 'U', file: 'ui_bar_qi_bg', dir: 'ui/', desc: '真氣條底', subject: `ornate horizontal gauge bar frame, empty center channel`, size: '512x64', note: '', wave: 0, pri: '★' },
  { id: 'I09', sub: '狀態條', preset: 'U', file: 'ui_bar_qi_fill', dir: 'ui/', desc: '真氣條填色', subject: `horizontal gradient fill, deep blue to cyan`, size: '512x64', note: '可純色塊', wave: 0, pri: '★' },
  { id: 'I10', sub: '狀態條', preset: 'U', file: 'ui_bar_exp_fill', dir: 'ui/', desc: '經驗條填色', subject: `horizontal gradient fill, gold`, size: '512x48', note: '可純色塊', wave: 0, pri: '★' },
  { id: 'I11', sub: '五行', preset: 'U', file: 'ui_elem_metal', dir: 'ui/', desc: '五行・金', subject: `element symbol of metal, sword motif inside an ink circle seal`, size: '256x256', note: '', wave: 0, pri: '★' },
  { id: 'I12', sub: '五行', preset: 'U', file: 'ui_elem_wood', dir: 'ui/', desc: '五行・木', subject: `element symbol of wood, leaf motif inside an ink circle seal`, size: '256x256', note: '', wave: 0, pri: '★' },
  { id: 'I13', sub: '五行', preset: 'U', file: 'ui_elem_water', dir: 'ui/', desc: '五行・水', subject: `element symbol of water, water drop motif inside an ink circle seal`, size: '256x256', note: '', wave: 0, pri: '★' },
  { id: 'I14', sub: '五行', preset: 'U', file: 'ui_elem_fire', dir: 'ui/', desc: '五行・火', subject: `element symbol of fire, flame motif inside an ink circle seal`, size: '256x256', note: '', wave: 0, pri: '★' },
  { id: 'I15', sub: '五行', preset: 'U', file: 'ui_elem_earth', dir: 'ui/', desc: '五行・土', subject: `element symbol of earth, mountain motif inside an ink circle seal`, size: '256x256', note: '', wave: 0, pri: '★' },
  { id: 'I16', sub: '狀態', preset: 'U', file: 'ui_st_poison', dir: 'ui/', desc: '狀態・中毒', subject: `status icon of poison, green droplet skull, round badge`, size: '128x128', note: '', wave: 0, pri: '★' },
  { id: 'I17', sub: '狀態', preset: 'U', file: 'ui_st_paralyze', dir: 'ui/', desc: '狀態・麻痺', subject: `status icon of paralysis, yellow lightning, round badge`, size: '128x128', note: '', wave: 0, pri: '★' },
  { id: 'I18', sub: '狀態', preset: 'U', file: 'ui_st_burn', dir: 'ui/', desc: '狀態・燃燒', subject: `status icon of burn, orange flame, round badge`, size: '128x128', note: '', wave: 0, pri: '★' },
  { id: 'I19', sub: '狀態', preset: 'U', file: 'ui_st_freeze', dir: 'ui/', desc: '狀態・冰凍', subject: `status icon of freeze, blue ice crystal, round badge`, size: '128x128', note: '', wave: 0, pri: '★' },
  { id: 'I20', sub: '狀態', preset: 'U', file: 'ui_st_seal', dir: 'ui/', desc: '狀態・封印', subject: `status icon of seal, purple talisman lock, round badge`, size: '128x128', note: '', wave: 0, pri: '★' },
  { id: 'I21', sub: '狀態', preset: 'U', file: 'ui_st_shield', dir: 'ui/', desc: '狀態・護盾', subject: `status icon of shield, golden hexagon barrier, round badge`, size: '128x128', note: '', wave: 0, pri: '★' },
  { id: 'I22', sub: '狀態', preset: 'U', file: 'ui_st_haste', dir: 'ui/', desc: '狀態・加速', subject: `status icon of haste, cyan wind swirl, round badge`, size: '128x128', note: '', wave: 0, pri: '★' },
  { id: 'I23', sub: '狀態', preset: 'U', file: 'ui_st_weak', dir: 'ui/', desc: '狀態・虛弱', subject: `status icon of weakness, cracked shield, round badge`, size: '128x128', note: '', wave: 0, pri: '★' },
  { id: 'I24', sub: '游標', preset: 'U', file: 'ui_cursor', dir: 'ui/', desc: '滑鼠游標', subject: `pointing hand cursor, ink brush style`, size: '128x128', note: '透明底', wave: 0, pri: '★' },
  { id: 'I25', sub: '游標', preset: 'U', file: 'ui_cursor_touch', dir: 'ui/', desc: '觸控指示', subject: `glowing fingertip indicator ring`, size: '128x128', note: '透明底', wave: 0, pri: '★' },
  { id: 'I26', sub: '戰鬥指令', preset: 'U', file: 'ui_cmd_attack', dir: 'ui/', desc: '指令・攻擊', subject: `combat command icon, crossed swords`, size: '192x192', note: '', wave: 0, pri: '★' },
  { id: 'I27', sub: '戰鬥指令', preset: 'U', file: 'ui_cmd_skill', dir: 'ui/', desc: '指令・技能', subject: `combat command icon, unrolled scroll with rune`, size: '192x192', note: '', wave: 0, pri: '★' },
  { id: 'I28', sub: '戰鬥指令', preset: 'U', file: 'ui_cmd_item', dir: 'ui/', desc: '指令・道具', subject: `combat command icon, gourd bottle`, size: '192x192', note: '', wave: 0, pri: '★' },
  { id: 'I29', sub: '戰鬥指令', preset: 'U', file: 'ui_cmd_defend', dir: 'ui/', desc: '指令・防禦', subject: `combat command icon, round shield`, size: '192x192', note: '', wave: 0, pri: '★' },
  { id: 'I30', sub: '戰鬥指令', preset: 'U', file: 'ui_cmd_flee', dir: 'ui/', desc: '指令・逃跑', subject: `combat command icon, running figure`, size: '192x192', note: '', wave: 0, pri: '★' },
  { id: 'I31', sub: '戰鬥指令', preset: 'U', file: 'ui_cmd_link', dir: 'ui/', desc: '指令・連攜', subject: `combat command icon, two interlocking rings with flame`, size: '192x192', note: '', wave: 0, pri: '★' },
  { id: 'I32', sub: '存檔', preset: 'U', file: 'ui_save_slot', dir: 'ui/', desc: '存檔格框', subject: `save slot frame with corner ornaments, empty center`, size: '640x360', note: '', wave: 0, pri: '★' },
  { id: 'I33', sub: '標題', preset: 'U', file: 'ui_logo', dir: 'ui/', desc: '遊戲 Logo', subject: `Chinese calligraphy seal, gold brush strokes on transparent, vertical red seal stamp`, size: '1600x600', note: '★ 文字請用真實書法字型排版，不要 AI 畫字', wave: 0, pri: '★' },
  { id: 'I34', sub: '章節字卡', preset: 'U', file: 'ui_chapter_01', dir: 'ui/', desc: '章節字卡 01', subject: `chapter title plaque, carved stone tablet with cloud relief, empty center`, size: '1024x256', note: '文字後製', wave: 0, pri: '★' },
  { id: 'I35', sub: '章節字卡', preset: 'U', file: 'ui_chapter_02', dir: 'ui/', desc: '章節字卡 02', subject: `chapter title plaque, carved stone tablet with water wave relief, empty center`, size: '1024x256', note: '文字後製', wave: 0, pri: '★' },
  { id: 'I36', sub: '章節字卡', preset: 'U', file: 'ui_chapter_03', dir: 'ui/', desc: '章節字卡 03', subject: `chapter title plaque, carved stone tablet with sword relief, empty center`, size: '1024x256', note: '文字後製', wave: 0, pri: '★' },
  { id: 'I37', sub: '章節字卡', preset: 'U', file: 'ui_chapter_04', dir: 'ui/', desc: '章節字卡 04', subject: `chapter title plaque, carved stone tablet with insect totem relief, empty center`, size: '1024x256', note: '文字後製', wave: 0, pri: '★' },
  { id: 'I38', sub: '章節字卡', preset: 'U', file: 'ui_chapter_05', dir: 'ui/', desc: '章節字卡 05', subject: `chapter title plaque, carved black stone with demon relief, empty center`, size: '1024x256', note: '文字後製', wave: 0, pri: '★' },
  { id: 'I39', sub: '小地圖', preset: 'U', file: 'ui_minimap_frame', dir: 'ui/', desc: '小地圖框', subject: `circular map frame, compass rose, ink wash`, size: '512x512', note: '', wave: 0, pri: '★' },
  { id: 'I40', sub: '對話', preset: 'U', file: 'ui_dialog_arrow', dir: 'ui/', desc: '對話續行箭頭', subject: `small triangle indicator, ink brush`, size: '64x64', note: '透明底', wave: 0, pri: '★' },
  { id: 'I41', sub: '好感度', preset: 'U', file: 'ui_heart_empty', dir: 'ui/', desc: '好感度・空', subject: `affection heart outline, ink brush`, size: '96x96', note: '透明底', wave: 0, pri: '★' },
  { id: 'I42', sub: '好感度', preset: 'U', file: 'ui_heart_full', dir: 'ui/', desc: '好感度・滿', subject: `filled red heart with gold outline`, size: '96x96', note: '透明底', wave: 0, pri: '★' },
  { id: 'I43', sub: '貨幣', preset: 'U', file: 'ui_coin', dir: 'ui/', desc: '銅錢', subject: `ancient Chinese coin with square hole, aged bronze`, size: '128x128', note: '', wave: 0, pri: '★' },
  { id: 'I44', sub: '裝飾', preset: 'U', file: 'ui_menu_ornament', dir: 'ui/', desc: '選單裝飾花紋', subject: `decorative corner flourish, cloud and sword motif, transparent background`, size: '512x512', note: '透明底', wave: 0, pri: '★' },
  { id: 'I45', sub: '結算', preset: 'U', file: 'ui_result_frame', dir: 'ui/', desc: '戰鬥結算框', subject: `battle result panel, victory banner, empty rows`, size: '1024x768', note: '', wave: 0, pri: '★' },
  { id: 'I46', sub: '商店', preset: 'U', file: 'ui_shop_shelf', dir: 'ui/', desc: '商店貨架框', subject: `shop display frame with wooden shelf, empty slots`, size: '1024x768', note: '', wave: 0, pri: '★' },
];

const J_FX = [
  { id: 'J01', sub: '斬擊', preset: 'X', file: 'fx_slash_a', dir: 'fx/', desc: '刀光 A', subject: `crescent sword slash, white-blue energy, thin sharp trail`, frames: 6, note: '黑底', wave: 0, pri: '★' },
  { id: 'J02', sub: '斬擊', preset: 'X', file: 'fx_slash_b', dir: 'fx/', desc: '刀光 B', subject: `wide horizontal blade arc, orange sparks`, frames: 6, note: '黑底', wave: 0, pri: '★' },
  { id: 'J03', sub: '斬擊', preset: 'X', file: 'fx_sword_qi', dir: 'fx/', desc: '劍氣', subject: `flying sword energy projectile, blue streak`, frames: 6, note: '黑底', wave: 0, pri: '★' },
  { id: 'J04', sub: '法陣', preset: 'X', file: 'fx_rune_metal', dir: 'fx/', desc: '法陣・金', subject: `golden circular formation with sword runes, rotating`, frames: 12, note: '黑底，需可無縫旋轉', wave: 0, pri: '★' },
  { id: 'J05', sub: '法陣', preset: 'X', file: 'fx_rune_wood', dir: 'fx/', desc: '法陣・木', subject: `green circular formation with vine runes`, frames: 12, note: '黑底', wave: 0, pri: '★' },
  { id: 'J06', sub: '法陣', preset: 'X', file: 'fx_rune_water', dir: 'fx/', desc: '法陣・水', subject: `blue circular formation with wave runes`, frames: 12, note: '黑底', wave: 0, pri: '★' },
  { id: 'J07', sub: '法陣', preset: 'X', file: 'fx_rune_fire', dir: 'fx/', desc: '法陣・火', subject: `red circular formation with flame runes`, frames: 12, note: '黑底', wave: 0, pri: '★' },
  { id: 'J08', sub: '法陣', preset: 'X', file: 'fx_rune_earth', dir: 'fx/', desc: '法陣・土', subject: `brown circular formation with mountain runes`, frames: 12, note: '黑底', wave: 0, pri: '★' },
  { id: 'J09', sub: '爆炸', preset: 'X', file: 'fx_explosion', dir: 'fx/', desc: '爆炸', subject: `orange fire explosion burst`, frames: 8, note: '黑底', wave: 0, pri: '★' },
  { id: 'J10', sub: '煙霧', preset: 'X', file: 'fx_smoke', dir: 'fx/', desc: '煙霧', subject: `soft grey smoke puff`, frames: 8, note: '黑底', wave: 0, pri: '★' },
  { id: 'J11', sub: '粒子', preset: 'X', file: 'fx_spark', dir: 'fx/', desc: '火花', subject: `scattered white-orange sparks`, frames: 6, note: '黑底', wave: 0, pri: '★' },
  { id: 'J12', sub: '環境', preset: 'X', file: 'fx_water_splash', dir: 'fx/', desc: '水花', subject: `water ripple and splash`, frames: 8, note: '黑底', wave: 0, pri: '☆' },
  { id: 'J13', sub: '環境', preset: 'X', file: 'fx_leaves', dir: 'fx/', desc: '落葉', subject: `swirling autumn leaves`, frames: 8, note: '黑底', wave: 0, pri: '☆' },
  { id: 'J14', sub: '環境', preset: 'X', file: 'fx_snow', dir: 'fx/', desc: '落雪', subject: `falling snowflakes cluster`, frames: 8, note: '黑底', wave: 0, pri: '☆' },
  { id: 'J15', sub: '治療', preset: 'X', file: 'fx_heal', dir: 'fx/', desc: '治療光', subject: `green-gold rising light particles`, frames: 10, note: '黑底', wave: 0, pri: '☆' },
  { id: 'J16', sub: '暗影', preset: 'X', file: 'fx_shadow', dir: 'fx/', desc: '暗影', subject: `dark purple smoke tendrils`, frames: 8, note: '黑底', wave: 0, pri: '☆' },
  { id: 'J17', sub: '雷電', preset: 'X', file: 'fx_lightning', dir: 'fx/', desc: '雷電', subject: `blue lightning strike`, frames: 6, note: '黑底', wave: 0, pri: '☆' },
  { id: 'J18', sub: '冰晶', preset: 'X', file: 'fx_ice', dir: 'fx/', desc: '冰晶', subject: `ice crystal shards forming`, frames: 8, note: '黑底', wave: 0, pri: '☆' },
];

/* ------------------------------------------------------------------ */
/* R. 定裝稿（三視圖）                                                  */
/* ------------------------------------------------------------------ */
/* 每個角色先做這張，定案後鎖 seed，其餘所有圖以它為參考。               */

const R_DESIGN = [
  { id: 'R01', sub: '楚雲澈', preset: 'R', file: 'design_chuyunche', dir: 'char/design/', desc: '定裝稿・楚雲澈', subject: `17-year-old Chinese boy swordsman, plain grey-blue hemp robe with cloth belt, short messy black hair, worn leather boots, simple iron sword at waist`, note: '★ 最優先。所有楚雲澈相關圖的參考來源', wave: 0, pri: '★' },
  { id: 'R02', sub: '蘇綰', preset: 'R', file: 'design_suwan', dir: 'char/design/', desc: '定裝稿・蘇綰', subject: `18-year-old Chinese girl healer, white and pale-green hanfu with embroidered herb patterns, long black hair half tied with jade pin, medicine basket`, note: '★ 所有蘇綰相關圖的參考來源', wave: 0, pri: '★' },
  { id: 'R03', sub: '鐵牛', preset: 'R', file: 'design_tieniu', dir: 'char/design/', desc: '定裝稿・鐵牛', subject: `towering muscular Chinese man, brown leather vest over bare chest, tiger-skin shoulder wrap, huge iron axe on back`, note: '', wave: 0, pri: '☆' },
  { id: 'R04', sub: '柳如煙', preset: 'R', file: 'design_liuruyan', dir: 'char/design/', desc: '定裝稿・柳如煙', subject: `22-year-old Chinese woman assassin, black and crimson robe, high ponytail with red ribbon, paired willow-leaf daggers`, note: '', wave: 0, pri: '☆' },
  { id: 'R05', sub: '玄真', preset: 'R', file: 'design_xuanzhen', dir: 'char/design/', desc: '定裝稿・玄真', subject: `old Chinese Daoist sword immortal, ragged grey robe, long white beard, wine gourd, long straight sword`, note: '', wave: 0, pri: '☆' },
  { id: 'R06', sub: '蒼梧', preset: 'R', file: 'design_cangwu', dir: 'char/design/', desc: '定裝稿・蒼梧', subject: `elegant demon lord, black and gold robe with long sleeves, long white hair, cracked porcelain mask, floating faintly`, note: '★ C19 與 F45／F46 共用此參考', wave: 0, pri: '☆' },
];

/* ------------------------------------------------------------------ */
/* 組裝                                                                */
/* ------------------------------------------------------------------ */

const PRESET_MAP = Object.fromEntries(PRESETS.map((p) => [p.code, p]));

function build(list, cat, ext) {
  return list.map((it) => {
    const p = PRESET_MAP[it.preset];
    return {
      ...it,
      cat,
      ext: it.ext || ext,
      ratio: it.ratio || p.ratio,
      size: it.size || p.size,
      frames: it.frames || 1,
      prefix: p.prefix,
      bgRule: p.bg,
      path: `public/assets/${it.dir}${it.file}.${it.ext || ext}`,
    };
  });
}

export const ASSETS = [
  ...build(R_DESIGN, 'R. 定裝稿', 'webp'),
  ...build(A_SCENE, 'A. 場景背景', 'webp'),
  ...build(B_CG, 'B. CG 插畫', 'webp'),
  ...build(C_PORTRAIT, 'C. 角色立繪', 'webp'),
  ...build(D_NPC, 'D. NPC 立繪', 'webp'),
  ...build(E_WALK, 'E. 行走圖', 'webp'),
  ...build(F_BATTLE, 'F. 戰鬥 Sprite', 'webp'),
  ...build(G_ITEM, 'G. 道具圖示', 'webp'),
  ...build(H_SKILL, 'H. 技能圖示', 'webp'),
  ...build(I_UI, 'I. UI 素材', 'webp'),
  ...build(J_FX, 'J. 特效', 'webp'),
];

/* ================================================================== */
/* 外觀綁定（Appearance Binding）                                      */
/* ================================================================== */
/* 戰鬥與行走圖不能只寫動作，必須把角色外貌一起寫進 prompt，            */
/* 否則同一角色每張圖長得都不一樣。                                     */

export const LOOK = {
  楚雲澈: {
    refId: 'R01',
    seed: 'SG_CHUYUNCHE',
    text: `17-year-old Chinese boy swordsman, plain grey-blue hemp robe with cloth belt, short messy black hair, worn leather boots, simple iron sword`,
  },
  蘇綰: {
    refId: 'R02',
    seed: 'SG_SUWAN',
    text: `18-year-old Chinese girl healer, white and pale-green hanfu with embroidered herb patterns, long black hair half tied with jade pin, medicine basket`,
  },
  鐵牛: {
    refId: 'R03',
    seed: 'SG_TIENIU',
    text: `towering muscular Chinese man, brown leather vest over bare chest, tiger-skin shoulder wrap, huge iron axe`,
  },
  柳如煙: {
    refId: 'R04',
    seed: 'SG_LIURUYAN',
    text: `22-year-old Chinese woman assassin, black and crimson robe, high ponytail with red ribbon, paired willow-leaf daggers`,
  },
  玄真: {
    refId: 'R05',
    seed: 'SG_XUANZHEN',
    text: `old Chinese Daoist sword immortal, ragged grey robe, long white beard, wine gourd, long straight sword`,
  },
  蒼梧: {
    refId: 'R06',
    seed: 'SG_CANGWU',
    text: `elegant demon lord, black and gold robe with long sleeves, long white hair, cracked porcelain mask`,
  },
};

const WALK_REF = {
  walk_chuyunche: 'R01',
  walk_suwan: 'R02',
  walk_tieniu: 'R03',
  walk_liuruyan: 'R04',
  walk_xuanzhen: 'R05',
  walk_chief: 'D01',
  walk_herbalist: 'D02',
  walk_innkeeper: 'D03',
  walk_sectmaster: 'D04',
  walk_elder: 'D05',
  walk_miao_chief: 'D06',
  walk_miao_girl: 'D07',
  walk_drunk: 'D08',
  walk_merchant: 'D09',
  walk_spy: 'D10',
};

/* ================================================================== */
/* 逐幀分鏡（Motion Breakdown）                                        */
/* ================================================================== */

export const MOTION = {
  idle: [
    'F1 基準站姿，雙腳與肩同寬，重心平均',
    'F2 吸氣，胸口微抬 1~2px',
    'F3 肩線回落，手指微鬆',
    'F4 呼氣，衣襬與髮絲微動',
    'F5 重心微移，武器輕晃',
    'F6 回到 F1 姿勢（可無縫循環）',
  ],
  attack: [
    'F1 預備：重心後移，武器收至腰側',
    'F2 屈膝蓄力，眼神鎖定',
    'F3 前衝起步，前腳蹬地',
    'F4 加速，身體壓低',
    'F5 揮擊最高速（加殘影），武器畫出完整弧線',
    'F6 命中定格（配合 hit-stop 60~100ms）',
    'F7 收勢，武器順勢落下',
    'F8 回待機姿勢',
  ],
  hurt: [
    'F1 受擊瞬間：上半身快速後仰',
    'F2 退半步，手臂護胸',
    'F3 穩住重心，咬牙',
  ],
  cast: [
    'F1 起手：抬手結印／舉起武器',
    'F2 真氣聚集，衣袍鼓起',
    'F3 光點環繞',
    'F4 光球／法陣成形',
    'F5 上舉至最高點',
    'F6 釋放，強光爆散',
    'F7 餘光殘留',
    'F8 回待機',
  ],
  victory: [
    'F1 收勢，武器尖端下垂',
    'F2 甩武器（甩掉血跡）',
    'F3 武器歸鞘',
    'F4 挺立，抬頭',
    'F5 風吹衣襬',
    'F6 定格',
  ],
};

export const ENEMY_MOTION = {
  idle: [
    'F1 警戒站姿，重心壓低',
    'F2 呼吸起伏，頭部微擺',
    'F3 爪子／觸鬚抽動',
    'F4 回到 F1（可無縫循環）',
  ],
  attack: [
    'F1 後縮蓄力',
    'F2 身體緊繃',
    'F3 撲出起步',
    'F4 加速逼近',
    'F5 攻擊命中（加殘影）',
    'F6 收勢退回',
  ],
  hurt: [
    'F1 受擊後仰',
    'F2 踉蹌',
    'F3 穩住',
  ],
};

export const BOSS_MOTION = {
  idle: [
    'F1 威壓站姿',
    'F2 胸口起伏',
    'F3 周圍氣流擾動',
    'F4 眼睛發光脈動',
    'F5 衣袍／鱗片微動',
    'F6 回到 F1（可無縫循環）',
  ],
  attack: [
    'F1 抬臂預備',
    'F2 蓄力，地面震動',
    'F3 前傾',
    'F4 揮出',
    'F5 命中',
    'F6 餘波',
    'F7 收勢',
    'F8 回待機',
  ],
  hurt: [
    'F1 受擊，護甲碎裂',
    'F2 單膝微屈',
    'F3 重新站起，憤怒',
  ],
  special: [
    'F1 蓄力：身體下沉',
    'F2 能量凝聚於胸口',
    'F3 光環擴散',
    'F4 抬首咆哮',
    'F5 雙臂張開',
    'F6 能量球成形',
    'F7 前傾',
    'F8 釋放',
    'F9 餘波擴散',
    'F10 回待機',
  ],
};

export const WALK_MOTION = {
  down: [
    'F1 正面，左腳前踏觸地',
    'F2 重心前移，身體微降',
    'F3 正面，右腳前踏觸地',
    'F4 重心前移，身體回升（可循環）',
  ],
  left: [
    'F1 側面朝左，左腳前踏',
    'F2 手臂前後擺動至最大',
    'F3 側面朝左，右腳前踏',
    'F4 手臂回到中線（可循環）',
  ],
  right: [
    'F1 側面朝右，右腳前踏',
    'F2 手臂前後擺動至最大',
    'F3 側面朝右，左腳前踏',
    'F4 手臂回到中線（可循環）',
  ],
  up: [
    'F1 背面，左腳前踏，後腳跟抬起',
    'F2 重心前移',
    'F3 背面，右腳前踏',
    'F4 重心前移（可循環）',
  ],
};

export const FX_MOTION = {
  slash: [
    'F1 光刃初現，細線',
    'F2 光刃拉長',
    'F3 最亮、最粗',
    'F4 邊緣擴散',
    'F5 殘影變淡',
    'F6 完全消散',
  ],
  rune: [
    'F1 法陣淡影浮現（約 10% 亮度）',
    'F2 亮度上升至 30%',
    'F3 內圈符文出現',
    'F4 中圈符文出現',
    'F5 外圈符文出現',
    'F6 全部符文到位，亮度 80%',
    'F7 順時針旋轉 30 度',
    'F8 旋轉 60 度',
    'F9 旋轉 90 度（回到起始角度）',
    'F10 亮度脈動上升',
    'F11 亮度峰值',
    'F12 回落到起始亮度（可無縫接回 F1）',
  ],
  explosion: [
    'F1 核心白點',
    'F2 火球成形',
    'F3 向外擴張',
    'F4 最亮、最大',
    'F5 碎裂成塊',
    'F6 煙霧上升',
    'F7 餘燼飄散',
    'F8 消散',
  ],
  smoke: [
    'F1 中心出現小煙團',
    'F2 膨脹至 1.5 倍',
    'F3 邊緣開始擴散',
    'F4 擴散至 2.5 倍，濃度下降',
    'F5 開始變淡',
    'F6 明顯變淡',
    'F7 只剩輪廓',
    'F8 完全消失',
  ],
  spark: [
    'F1 火花集中於中心',
    'F2 四散噴出',
    'F3 擴散至最遠',
    'F4 受重力落下',
    'F5 變暗',
    'F6 熄滅',
  ],
  splash: [
    'F1 水面凹陷',
    'F2 水柱升起',
    'F3 水花張開',
    'F4 最高點',
    'F5 落下',
    'F6 漣漪擴散',
    'F7 漣漪變淡',
    'F8 平靜',
  ],
  leaves: [
    'F1 葉片從地面捲起',
    'F2 盤旋上升',
    'F3 形成小渦流',
    'F4 渦流擴大',
    'F5 渦流最大',
    'F6 開始散開',
    'F7 葉片四散落下',
    'F8 消失',
  ],
  snow: [
    'F1 雪片出現在畫面上方',
    'F2 下降 15%，輕微左飄',
    'F3 下降 30%，右飄',
    'F4 下降 45%，左飄',
    'F5 下降 60%',
    'F6 下降 75%，開始模糊',
    'F7 下降 90%',
    'F8 消失於畫面底部',
  ],
  heal: [
    'F1 地面浮現淡光',
    'F2 光點開始上升',
    'F3 光柱成形',
    'F4 光柱最亮',
    'F5 花瓣飄出',
    'F6 光點環繞',
    'F7 亮度峰值',
    'F8 開始消退',
    'F9 餘光',
    'F10 消失',
  ],
  shadow: [
    'F1 底部滲出黑霧',
    'F2 霧氣向上蔓延',
    'F3 觸手狀伸出',
    'F4 觸手拉長',
    'F5 纏繞收緊',
    'F6 開始潰散',
    'F7 碎片化',
    'F8 消散',
  ],
  lightning: [
    'F1 雲層閃光',
    'F2 主雷擊落下',
    'F3 分叉',
    'F4 最亮',
    'F5 殘光',
    'F6 消失',
  ],
  ice: [
    'F1 地面結霜',
    'F2 冰晶長出',
    'F3 快速生長',
    'F4 成形',
    'F5 反光',
    'F6 邊緣霧化',
    'F7 開始融化',
    'F8 消失',
  ],
};

/* ---- 英文對照（供腳本直接拼進 prompt）---- */

export const MOTION_EN = {
  idle: [
    'base standing pose, feet shoulder-width, weight centered',
    'inhale, chest lifts slightly',
    'shoulders settle, fingers relax',
    'exhale, hem and hair sway slightly',
    'weight shifts, weapon sways gently',
    'return to frame 1 pose (seamless loop)',
  ],
  attack: [
    'wind-up: weight shifts back, weapon drawn to waist',
    'knees bend, charging, eyes locked on target',
    'launch forward, front foot pushes off',
    'accelerating, body low',
    'peak swing speed, motion blur, full arc trail',
    'impact freeze (hit-stop 60-100ms)',
    'follow-through, weapon drops',
    'return to idle pose',
  ],
  hurt: [
    'hit reaction: upper body snaps back',
    'stagger half step, arm guards chest',
    'regain balance, gritted teeth',
  ],
  cast: [
    'cast start: hand seal or weapon raised',
    'qi gathers, robe billows',
    'light motes orbit the body',
    'orb or rune circle forms',
    'raised to highest point',
    'release, light bursts outward',
    'afterglow lingers',
    'return to idle pose',
  ],
  victory: [
    'settle, weapon tip lowered',
    'flick weapon to shake off blood',
    'sheathe weapon',
    'stand tall, chin up',
    'wind lifts the hem',
    'hold final pose',
  ],
};

export const ENEMY_MOTION_EN = {
  idle: [
    'alert stance, low center of gravity',
    'breathing, head sways slowly',
    'claws or tendrils twitch',
    'return to frame 1 (seamless loop)',
  ],
  attack: [
    'coil back, charging',
    'body tenses',
    'lunge start',
    'accelerate toward target',
    'strike connects, motion blur',
    'recover and retreat',
  ],
  hurt: [
    'knocked back by the hit',
    'staggering',
    'regain footing',
  ],
};

export const BOSS_MOTION_EN = {
  idle: [
    'imposing stance, overwhelming presence',
    'chest rises and falls',
    'air currents swirl around the body',
    'eyes pulse with light',
    'robe or scales shift',
    'return to frame 1 (seamless loop)',
  ],
  attack: [
    'raise arm',
    'charge up, ground trembles',
    'lean forward',
    'swing',
    'impact',
    'shockwave',
    'follow-through',
    'return to idle',
  ],
  hurt: [
    'hit, armor cracks',
    'one knee buckles',
    'rises again, enraged',
  ],
  special: [
    'charge: body sinks',
    'energy condenses at the chest',
    'halo expands outward',
    'head raised, roars',
    'arms spread wide',
    'energy orb forms',
    'leans forward',
    'release',
    'shockwave spreads',
    'return to idle',
  ],
};

export const WALK_MOTION_EN = {
  down: [
    'front view, left foot steps forward and lands',
    'weight shifts forward, body dips',
    'front view, right foot steps forward and lands',
    'weight shifts forward, body rises (loop)',
  ],
  left: [
    'side view facing left, left foot steps forward',
    'arms swing to maximum',
    'side view facing left, right foot steps forward',
    'arms return to centerline (loop)',
  ],
  right: [
    'side view facing right, right foot steps forward',
    'arms swing to maximum',
    'side view facing right, left foot steps forward',
    'arms return to centerline (loop)',
  ],
  up: [
    'back view, left foot forward, rear heel lifts',
    'weight shifts forward',
    'back view, right foot forward',
    'weight shifts forward (loop)',
  ],
};

export const FX_MOTION_EN = {
  slash: [
    'thin blade of light appears',
    'the blade stretches longer',
    'brightest and thickest',
    'edges begin to diffuse',
    'afterimage fades',
    'fully dispersed',
  ],
  rune: [
    'faint rune circle appears at 10% brightness',
    'brightness rises to 30%',
    'inner ring runes appear',
    'middle ring runes appear',
    'outer ring runes appear',
    'all runes present at 80% brightness',
    'rotates 30 degrees clockwise',
    'rotates 60 degrees',
    'rotates 90 degrees, back to start angle',
    'brightness pulses upward',
    'peak brightness',
    'falls back to start brightness (seamless loop)',
  ],
  explosion: [
    'white core point',
    'fireball forms',
    'expands outward',
    'brightest and largest',
    'breaks into fragments',
    'smoke rises',
    'embers drift',
    'disperses',
  ],
  smoke: [
    'small smoke puff at center',
    'expands to 1.5x',
    'edges begin to spread',
    'spreads to 2.5x, density drops',
    'starts to fade',
    'noticeably fainter',
    'only the outline remains',
    'fully gone',
  ],
  spark: [
    'sparks gathered at center',
    'burst outward',
    'spread to maximum distance',
    'fall under gravity',
    'dim',
    'extinguished',
  ],
  splash: [
    'water surface dips',
    'column of water rises',
    'splash opens outward',
    'highest point',
    'falls back',
    'ripples expand',
    'ripples fade',
    'still water',
  ],
  leaves: [
    'leaves lift off the ground',
    'spiral upward',
    'form a small vortex',
    'vortex widens',
    'vortex at maximum',
    'begins to scatter',
    'leaves fall outward',
    'gone',
  ],
  snow: [
    'snowflakes appear at the top',
    'falls 15 percent, drifting left',
    'falls 30 percent, drifting right',
    'falls 45 percent, drifting left',
    'falls 60 percent',
    'falls 75 percent, starting to blur',
    'falls 90 percent',
    'disappears at the bottom',
  ],
  heal: [
    'faint glow appears on the ground',
    'light motes begin to rise',
    'a column of light forms',
    'column at peak brightness',
    'petals drift outward',
    'motes orbit',
    'brightness peaks',
    'begins to fade',
    'afterglow',
    'gone',
  ],
  shadow: [
    'black mist seeps from the ground',
    'mist creeps upward',
    'tendrils reach out',
    'tendrils lengthen',
    'wrap and tighten',
    'begins to collapse',
    'fragments',
    'disperses',
  ],
  lightning: [
    'clouds flash',
    'main bolt strikes down',
    'branches split',
    'brightest',
    'afterglow',
    'gone',
  ],
  ice: [
    'frost spreads on the ground',
    'ice crystals sprout',
    'rapid growth',
    'fully formed',
    'light reflects across the surface',
    'edges mist over',
    'begins to melt',
    'gone',
  ],
};

const FX_KEY = {
  fx_slash_a: 'slash',
  fx_slash_b: 'slash',
  fx_sword_qi: 'slash',
  fx_rune_metal: 'rune',
  fx_rune_wood: 'rune',
  fx_rune_water: 'rune',
  fx_rune_fire: 'rune',
  fx_rune_earth: 'rune',
  fx_explosion: 'explosion',
  fx_smoke: 'smoke',
  fx_spark: 'spark',
  fx_water_splash: 'splash',
  fx_leaves: 'leaves',
  fx_snow: 'snow',
  fx_heal: 'heal',
  fx_shadow: 'shadow',
  fx_lightning: 'lightning',
  fx_ice: 'ice',
};

/* ================================================================== */
/* 排版規格（Layout & Pivot）                                          */
/* ================================================================== */

const LAYOUT = {
  S: { genMode: 'single', pivot: [0.5, 0.5] }, // 場景
  C: { genMode: 'single', pivot: [0.5, 0.5] }, // CG
  P: { genMode: 'single', pivot: [0.5, 1.0] }, // 立繪
  R: { genMode: 'single', pivot: [0.5, 0.5] }, // 定裝稿
  W: { genMode: 'per-frame', pivot: [0.5, 0.92], sheet: { rows: 4, cols: 4, cellW: 128, cellH: 192 } },
  B: { genMode: 'per-frame', pivot: [0.5, 0.92] }, // 戰鬥 Sprite
  E: { genMode: 'per-frame', pivot: [0.5, 0.92] }, // 敵人／Boss
  I: { genMode: 'single', pivot: [0.5, 0.5] }, // 圖示
  X: { genMode: 'strip', pivot: [0.5, 0.5] }, // 特效
  U: { genMode: 'single', pivot: [0.5, 0.5] }, // UI
};

/* ================================================================== */
/* 補充欄位                                                            */
/* ================================================================== */

const slug = (s) => String(s).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').toUpperCase();

for (const a of ASSETS) {
  const lay = LAYOUT[a.preset] || LAYOUT.I;
  a.genMode = lay.genMode;
  a.pivot = lay.pivot;
  a.sheet = lay.sheet || null;
  a.denoise = 1.0;
  a.refId = '';
  a.seedGroup = `SG_${slug(a.cat)}`;
  a.motions = null;
  a.motionsEn = null;

  /* ---- 定裝稿 ---- */
  if (a.preset === 'R') {
    const k = LOOK[a.sub];
    if (k) a.seedGroup = k.seed;
  }

  /* ---- 立繪：表情差分掛回定裝稿 ---- */
  if (a.cat === 'C. 角色立繪') {
    const k = LOOK[a.sub];
    if (k) {
      a.refId = k.refId;
      a.seedGroup = k.seed;
      // 基準稿從定裝稿延伸（0.55）；表情差分從上一張立繪延伸（0.35）
      const isBase = /_(normal|drunk|ritual|saint)$/.test(a.file);
      a.denoise = isBase ? 0.55 : 0.35;
    }
  }

  /* ---- 行走圖 ---- */
  if (a.cat === 'E. 行走圖') {
    a.refId = WALK_REF[a.file] || '';
    a.denoise = 0.6;
    a.seedGroup = `SG_WALK_${slug(a.file.replace(/^walk_/, ''))}`;
    a.motions = WALK_MOTION;
    a.motionsEn = WALK_MOTION_EN;
    a.sheet = lay.sheet;
  }

  /* ---- 戰鬥 Sprite ---- */
  if (a.cat === 'F. 戰鬥 Sprite') {
    a.denoise = 0.5;
    if (LOOK[a.sub]) {
      const k = LOOK[a.sub];
      a.refId = k.refId;
      a.seedGroup = k.seed;
      a.denoise = 0.55;
      // 把外貌寫進 prompt，避免每張圖長得不一樣
      a.subject = `${k.text}, ${a.subject}`;
      const m = a.file.match(/^bat_(.+)_(\w+)$/);
      const anim = m ? m[2] : 'idle';
      a.motions = { [anim]: MOTION[anim] || MOTION.idle };
      a.motionsEn = { [anim]: MOTION_EN[anim] || MOTION_EN.idle };
      a.sheet = { rows: 1, cols: a.frames, cellW: 1024, cellH: 1365 };
    } else if (a.sub === '敵人') {
      a.refId = `${a.id}#idle`;
      a.seedGroup = `SG_${slug(a.file)}`;
      a.motions = ENEMY_MOTION;
      a.motionsEn = ENEMY_MOTION_EN;
      a.sheet = { rows: 1, cols: a.frames, cellW: 1024, cellH: 1024 };
    } else if (a.sub === 'Boss') {
      // Boss 預設以自身 idle 為參考；若指定 lookKey（如蒼梧）則改用定裝稿
      const lk = a.lookKey ? LOOK[a.lookKey] : null;
      a.refId = lk ? lk.refId : `${a.id}#idle`;
      a.seedGroup = lk ? lk.seed : `SG_${slug(a.file)}`;
      a.motions = BOSS_MOTION;
      a.motionsEn = BOSS_MOTION_EN;
      a.sheet = { rows: 1, cols: a.frames, cellW: 512, cellH: 512 };
      a.size = '1024x1024';
      a.ratio = '1:1';
    }
  }

  /* ---- 特效 ---- */
  if (a.cat === 'J. 特效') {
    a.seedGroup = 'SG_FX';
    a.denoise = 1.0;
    const key = FX_KEY[a.file];
    a.motions = key ? { [key]: FX_MOTION[key] } : null;
    a.motionsEn = key ? { [key]: FX_MOTION_EN[key] } : null;
    a.sheet = { rows: 1, cols: a.frames, cellW: 512, cellH: 512 };
  }

  /* ---- 明確覆寫（優先於自動推導）---- */
  if (a.ref) a.refId = a.ref;
  if (a.dn != null) a.denoise = a.dn;
}

/* ---- 若 seed 仍是分類預設值，繼承參考圖的 seed 群組 ---- */
{
  const ID_MAP = new Map(ASSETS.map((a) => [a.id, a]));
  for (const a of ASSETS) {
    if (!a.refId) continue;
    const base = a.refId.split('#')[0];
    if (base === a.id) continue;
    if (a.seedGroup !== `SG_${slug(a.cat)}`) continue;
    const t = ID_MAP.get(base);
    if (t) a.seedGroup = t.seedGroup;
  }
}

/* ---- 分鏡中英對照驗證（長度必須一致）---- */
for (const a of ASSETS) {
  if (!a.motions) continue;
  if (!a.motionsEn) throw new Error(`${a.id} 缺少英文分鏡`);
  for (const [k, arr] of Object.entries(a.motions)) {
    const en = a.motionsEn[k];
    if (!en) throw new Error(`${a.id} 的 ${k} 缺少英文分鏡`);
    if (en.length !== arr.length) {
      throw new Error(`${a.id} ${k} 中英幀數不符：中文 ${arr.length} 幀 / 英文 ${en.length} 幀`);
    }
  }
}

/* ================================================================== */
/* 輔助函式                                                            */
/* ================================================================== */

export function sheetLabel(a) {
  if (!a.sheet) return '單張';
  const { rows, cols, cellW, cellH } = a.sheet;
  return `${rows} 列 x ${cols} 欄（每格 ${cellW}x${cellH}）`;
}

export function frameCount(a) {
  if (!a.motions) return a.frames;
  if (a.motions.down) return 16;
  return Object.values(a.motions).reduce((s, arr) => s + arr.length, 0);
}


export const WAVES = [
  { n: 0, name: 'Wave 0 系統與 UI', desc: 'UI 元件、圖示、基礎特效。沒有這批遊戲無法呈現。' },
  { n: 1, name: 'Wave 1 序章・青石村', desc: '村莊場景、楚雲澈、妖狼王、基礎道具。' },
  { n: 2, name: 'Wave 2 雲夢澤', desc: '水鄉、蘇綰、鐵牛、蛟龍。' },
  { n: 3, name: 'Wave 3 蜀山劍冢', desc: '山門、劍冢、玄真、守護者。' },
  { n: 4, name: 'Wave 4 苗疆蠱毒', desc: '苗寨、柳如煙、蠱母。' },
  { n: 5, name: 'Wave 5 幽冥地宮', desc: '地宮、蒼梧、三結局。' },
];

export const STATUS_OPTIONS = ['未開始', '排程中', '生成中', '待修', '完成', '已採用', '不採用'];
