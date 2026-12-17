# 《劍影仙蹤》新美術素材 PNG 生成 Prompt 清單

> 用途：補齊本輪新增的斷劍／重鑄劍／龍鱗護符、關鍵劇情 CG、情緒立繪與場景背景。
> 風格與既有素材一致，生成後可接進 `public/assets/` 與 `scripts/assets-data.mjs`。

---

## 0. 共同規則（所有生圖 AI 都先讀）

### 0.1 正向風格核心（STYLE_CORE）

```text
hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

### 0.2 負向 Prompt（NEGATIVE）

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

### 0.3 輸出規格與命名

| 類型 | 輸出尺寸 | 比例 | 背景 | 存放位置（PNG） |
|---|---|---|---|---|
| CG 插畫 | 2560×1440 | 16:9 | 完整場景，不需去背 | `public/assets/cg/<file>.png` |
| 場景背景 | 2560×1440 | 16:9 | 完整場景，不需去背 | `public/assets/bg/ch01/<file>.png` |
| 角色立繪 | 2048×3072 | 2:3 | **純白底**，之後由 `npm run alpha` 去背 | `public/assets/char/portrait/<file>.png` |
| 道具／飾品圖示 | 512×512 | 1:1 | **純白底**，之後由 `npm run alpha` 去背 | `public/assets/item/<file>.png` |

- 圖示四周保留約 8% 邊距，單一柔和落地陰影，45 度等角視角。
- 立繪人物佔畫面 85%，全身、正面、腳底對齊底部，不可裁切。
- 所有圖片**不可有文字、簽名、浮水印、UI 框線**。
- CG 可先用 16:9 生成構圖，再放大到 2560×1440；背景可用 img2img 延伸邊緣。

### 0.4 角色外觀鎖定（與既有定裝稿一致）

- **楚雲澈**：17 歲中國少年劍客，灰藍粗布衣、布腰帶、黑色短亂髮、舊皮靴，背／持斷劍（後期重鑄）。
- **蘇綰**：18 歲中國少女藥師，白與淡綠漢服、藥草刺繡、長黑髮半束玉簪、藥箱；祭服版為白底金繡祭袍、長髮披散、銀線狐紋。
- **鐵牛**：魁梧大漢，獸皮披肩、褐色皮背心、巨型鐵斧。
- **柳如煙**：22 歲女刺客，黑紅衣袍、高馬尾紅緞帶、雙柳葉匕。
- **玄真**：白鬚老道士，襤褸灰道袍、酒葫蘆、長劍。
- **蒼梧**：黑金長袍、白長髮、裂紋瓷面具的妖尊。
- 若生圖工具支援參考圖：楚雲澈用 `design_chuyunche`，蘇綰用 `design_suwan`（祭服用 `por_suwan_ritual`），鐵牛用 `design_tieniu`，柳如煙用 `design_liuruyan`，玄真用 `design_xuanzhen`，蒼梧用 `design_cangwu`。

---

## 1. 第一優先：新道具專屬圖示（3 張）

目前新道具暫用舊圖示，這三張最值得先補。

### 1.1 `ico_wp_broken_sword` ─ 斷劍

- **用途**：主角開場取得的斷劍（目前暫用 `ico_wp_iron_sword`）。
- **PNG 路徑**：`public/assets/item/ico_wp_broken_sword.png`
- **尺寸**：512×512，白底，45° 等角圖示。

**Positive Prompt**

```text
game item icon, 45-degree isometric view, centered, single soft drop shadow, clean edges, plain white background, a short broken ancient Chinese jian sword, only half of the blade remains, jagged snapped edge, worn rusty iron with faint cold blue spiritual glow along the fracture, faded grey cloth wrapped around the hilt, tiny hint of ancient sword aura, hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

**Negative Prompt**

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

---

### 1.2 `ico_wp_reforged_sword` ─ 斷劍・重鑄

- **用途**：天裂前以碎片重鑄的完整斷劍（目前暫用 `ico_wp_chixiao`）。
- **PNG 路徑**：`public/assets/item/ico_wp_reforged_sword.png`
- **尺寸**：512×512，白底，45° 等角圖示。

**Positive Prompt**

```text
game item icon, 45-degree isometric view, centered, single soft drop shadow, clean edges, plain white background, a fully restored ancient Chinese jian sword, seamless glowing golden-white seam where the broken blade was reforged, cold steel blade with warm golden spiritual light, faded grey cloth still wrapped around the hilt, small floating sword-light motes, noble and sacred atmosphere, hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

**Negative Prompt**

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

---

### 1.3 `ico_ac_dragon_ward` ─ 龍鱗護符

- **用途**：以龍鱗與護身符煉成的飾品（目前暫用 `ico_mt_dragon_scale`）。
- **PNG 路徑**：`public/assets/item/ico_ac_dragon_ward.png`
- **尺寸**：512×512，白底，45° 等角圖示。

**Positive Prompt**

```text
game item icon, 45-degree isometric view, centered, single soft drop shadow, clean edges, plain white background, an ornate Chinese protective talisman amulet, a luminous blue-green dragon scale set in aged bronze, folded yellow talisman paper strips with red cinnabar brush marks, braided crimson and gold cord, subtle water-vapor glow, hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

**Negative Prompt**

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

---

## 2. 第一優先：新增劇情 CG（5 張）

### 2.1 `cg_ch01_well_sword` ─ 古井拾劍

- **用途**：第一章開場夢境醒來後，在村口古井取得會說話的斷劍。
- **PNG 路徑**：`public/assets/cg/cg_ch01_well_sword.png`
- **尺寸**：2560×1440。

**Positive Prompt**

```text
key visual illustration, dramatic cinematic composition, two characters max, pre-dawn misty Chinese mountain village, a mossy ancient stone well, a 17-year-old Chinese boy swordsman in plain grey-blue hemp robe kneeling beside the well and pulling out a half-broken ancient jian sword wrapped with faded grey cloth, cold blue spiritual light glowing faintly from the broken blade and reflecting in the well water, thin morning fog, stone houses and bamboo silhouettes in the distance, quiet moment of destiny, hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

**Negative Prompt**

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

---

### 2.2 `cg_ch02_inn_night` ─ 客棧夜談

- **用途**：ch02 `ch02_inn_talk` 客棧客房夜談（鐵牛問蘇綰為何當藥師、帶出山賊過去）。
- **PNG 路徑**：`public/assets/cg/cg_ch02_inn_night.png`
- **尺寸**：2560×1440。

**Positive Prompt**

```text
key visual illustration, dramatic cinematic composition, warm oil lamp on a wooden table inside a riverside Chinese inn room at night, a towering muscular man in brown leather vest sitting with a cloth bundle as pillow laughing softly, a gentle 18-year-old Chinese girl healer in white and pale-green hanfu arranging medicine bottles under the lamp, the 17-year-old swordsman in grey-blue hemp robe seen from behind in the foreground with his broken sword leaning nearby, open window showing misty water town rooftops and moonlight, intimate warm atmosphere, hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

**Negative Prompt**

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

---

### 2.3 `cg_ch04_ritual_fox` ─ 祭壇白狐虛影

- **用途**：ch04 祭壇蘇綰被綁在陣眼、雪白獸影一閃而逝（可與既有 `cg_ch04_altar` 並用或替換段落）。
- **PNG 路徑**：`public/assets/cg/cg_ch04_ritual_fox.png`
- **尺寸**：2560×1440。

**Positive Prompt**

```text
key visual illustration, dramatic cinematic composition, dark Miao altar inside a cavern lit by torches, an 18-year-old Chinese girl in white ritual robe with gold embroidery bound at the center of a huge glowing crimson-purple insect talisman array, long hair loose, eyes closed in pain, a vast translucent snow-white fox spirit silhouette rising behind her like a ghostly guardian, faint red glowing array lines crawling across the stone floor, in the foreground a black-and-crimson clad female assassin with paired daggers and a young swordsman in grey-blue hemp robe tense and ready, dark ritual atmosphere, hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

**Negative Prompt**

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

---

### 2.4 `cg_ch05_fox_awaken` ─ 白狐血脈覺醒

- **用途**：ch05 入口蘇綰換上祭服、明說白狐血脈，祭服銀紋發光並習得淨世梵音。
- **PNG 路徑**：`public/assets/cg/cg_ch05_fox_awaken.png`
- **尺寸**：2560×1440。

**Positive Prompt**

```text
key visual illustration, dramatic cinematic composition, entrance of a vast cold underground palace with ancient stone stairs descending into darkness, an 18-year-old Chinese girl healer transformed in a white ritual robe with gold embroidery and glowing silver fox patterns, long hair loose, eyes closed in serene resolve, a majestic translucent white fox spirit aura curling around her and flowing toward a broken sword on the right, soft white sacred light illuminating the cold stone, a towering muscular man and a young swordsman in grey-blue robe standing behind her in respectful silhouette, hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

**Negative Prompt**

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

---

### 2.5 `cg_ch05_reforge` ─ 天裂前斷劍重鑄

- **用途**：ch05 最終戰前，碎片貼合斷劍、重新長出完整劍鋒。
- **PNG 路徑**：`public/assets/cg/cg_ch05_reforge.png`
- **尺寸**：2560×1440。

**Positive Prompt**

```text
key visual illustration, dramatic cinematic composition, a surreal void filled with countless floating broken swords like a frozen rain of blades, a 17-year-old Chinese swordsman in grey-blue hemp robe holding the hilt of his ancient jian as a glowing sword shard fuses back into the broken blade, a radiant burst of warm golden and cold white sword light exploding from the seam, the restored blade growing whole in his hands, a white ritual-robed girl with silver fox embroidery watching with hope in the background, shattered metal fragments and light particles swirling upward, epic and sacred moment, hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

**Negative Prompt**

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

---

### 2.6 `cg_ch03_xuanzhen_memory` ─ 玄真酒後吐真言（加分項）

- **用途**：ch03 劍冢守護者戰後，玄真說出百年前無名劍客走進天裂的往事。
- **PNG 路徑**：`public/assets/cg/cg_ch03_xuanzhen_memory.png`
- **尺寸**：2560×1440。

**Positive Prompt**

```text
key visual illustration, dramatic cinematic composition, an old Chinese Daoist sword immortal with ragged grey robe, long white beard and wine gourd sitting on stone steps in a sword tomb, holding his gourd forgotten in his hand, his eyes clear and sorrowful, behind him a ghostly memory vision in pale blue-gold light showing a nameless swordsman in worn robes walking alone into a rift in the sky with a broken sword, countless ancient swords planted in the earth around them, drifting incense-like mist, guilt and remembrance, hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

**Negative Prompt**

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

---

## 3. 第二優先：情緒立繪與場景（加分項）

> 立繪都是白底、全身、正面、2048×3072；生成後先 `npm run alpha -- --only=<file>` 去白底，再 `npm run webp`。

### 3.1 `por_tieniu_sad` ─ 鐵牛・落寞

- **用途**：客棧夜談說起山賊過去、以及同伴感傷場面。
- **PNG 路徑**：`public/assets/char/portrait/por_tieniu_sad.png`

**Positive Prompt**

```text
character portrait, full body standing, front view, neutral pose, plain white background, soft studio rim light, towering muscular Chinese man, brown leather vest over bare chest, tiger-skin shoulder wrap, huge iron axe strapped on his back, usually cheerful face now lowered eyes and a quiet lonely expression, hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

**Negative Prompt**

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

---

### 3.2 `por_liuruyan_soft` ─ 柳如煙・釋然

- **用途**：ch04 舊帳、ch05 送行與後日談等少見的柔軟時刻。
- **PNG 路徑**：`public/assets/char/portrait/por_liuruyan_soft.png`

**Positive Prompt**

```text
character portrait, full body standing, front view, neutral pose, plain white background, soft studio rim light, 22-year-old Chinese woman assassin, black and crimson robe, high ponytail with red ribbon, paired willow-leaf daggers at her belt, sharp guarded eyes softened with a faint relieved half-smile, relaxed shoulders, hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

**Negative Prompt**

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

---

### 3.3 `por_xuanzhen_sad` ─ 玄真・愧疚

- **用途**：ch03 酒後吐真言、ch05 回憶無名劍客。
- **PNG 路徑**：`public/assets/char/portrait/por_xuanzhen_sad.png`

**Positive Prompt**

```text
character portrait, full body standing, front view, neutral pose, plain white background, soft studio rim light, old Chinese Daoist sword immortal, ragged grey robe, long white beard, wine gourd hanging at his waist, long straight sword held loosely, eyes filled with old guilt and grief, shoulders slightly bowed, no longer drunk, hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

**Negative Prompt**

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

---

### 3.4 `por_suwan_ritual_smile` ─ 蘇綰・祭服・堅定微笑

- **用途**：ch05 換上祭服後的溫柔堅定表情（目前祭服段落全用同一張 `por_suwan_ritual`）。
- **PNG 路徑**：`public/assets/char/portrait/por_suwan_ritual_smile.png`

**Positive Prompt**

```text
character portrait, full body standing, front view, neutral pose, plain white background, soft studio rim light, 18-year-old Chinese girl healer in a white ritual robe with gold embroidery and subtle silver fox patterns, long black hair loose, gentle determined smile, calm clear eyes, faint white spiritual light around her sleeves, hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

**Negative Prompt**

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

---

### 3.5 `bg_ch01_home` ─ 楚雲澈的家・內景（加分項）

- **用途**：第一章開場醒來、背竹簍出門的室內場景（目前開場醒來後直接接村莊白天）。
- **PNG 路徑**：`public/assets/bg/ch01/bg_ch01_home.png`
- **尺寸**：2560×1440。

**Positive Prompt**

```text
game background, 45-degree top-down isometric-ish view, wide establishing shot, no characters, simple rustic interior of a poor herb gatherer's wooden house in a Chinese mountain village at dawn, woven bamboo herb basket and drying herbs by the wall, simple wooden bed with rough blanket, small clay stove, worn cloth belt hanging on a wooden peg, pale blue dawn mist visible through the open window, quiet lonely atmosphere, hand-painted 2D wuxia xianxia game art, Chinese ink-wash brushwork blended with digital painting, soft feathered edges, visible brush texture, cinematic lighting, muted jade-green and ink-black palette with warm gold accents, atmospheric haze, elegant and melancholic mood, high detail, masterpiece quality
```

**Negative Prompt**

```text
text, watermark, signature, logo, ui, frame, border, letterbox, photorealistic, 3d render, octane, unreal engine, plastic skin, anime, manga, chibi, cute, kawaii, modern clothing, modern objects, guns, neon, blurry, lowres, jpeg artifacts, oversaturated, harsh flash, deformed hands, extra fingers, extra limbs, bad anatomy, cropped, duplicate, cluttered composition
```

---

## 4. 生成後的接入流程

1. 把 PNG 依上表路徑放入 `public/assets/...`，檔名需完全一致。
2. 在 `scripts/assets-data.mjs` 加入對應素材條目（或把圖交給我，我來補齊 manifest 與遊戲資料引用）。
3. 執行：
   ```bash
   npm run manifest
   ```
4. 白底圖示／立繪先做去背：
   ```bash
   npm run alpha -- --only=<file>
   ```
5. 全部 PNG 轉 WebP：
   ```bash
   npm run webp -- --only=<file>
   ```
6. 最後執行驗證：
   ```bash
   npx tsc --noEmit
   npm run validate
   npm run build
   ```

> 新 CG 若尚未接進劇情，先放好圖也不會壞；接進 `story/*.json` 的 `cg` 指令時，只需把 `id` 改成上表檔名即可。
