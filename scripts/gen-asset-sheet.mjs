/**
 * 產生《劍影仙蹤》素材工作單
 *   - export/劍影仙蹤_素材工作單.xlsx
 *   - export/csv/asset-list.csv
 *   - export/csv/<分類>.csv / Wave<N>.csv
 *
 * 用法：npm run sheet
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import ExcelJS from 'exceljs';

import {
  PROJECT,
  STYLE_CORE,
  NEGATIVE,
  PRESETS,
  WORKFLOW,
  PITFALLS,
  ASSETS,
  WAVES,
  STATUS_OPTIONS,
  LOOK,
  sheetLabel,
} from './assets-data.mjs';

const OUT_DIR = path.resolve('export');
const CSV_DIR = path.join(OUT_DIR, 'csv');

/* ------------------------------------------------------------------ */
/* 驗證                                                                */
/* ------------------------------------------------------------------ */

const seen = new Set();
for (const a of ASSETS) {
  if (seen.has(a.id)) throw new Error(`重複編號：${a.id}`);
  seen.add(a.id);
  if (!a.file) throw new Error(`${a.id} 缺少檔名`);
  if (!a.subject) throw new Error(`${a.id} 缺少主體 prompt`);
  if (a.refId && !ASSETS.some((x) => x.id === a.refId.split('#')[0])) {
    throw new Error(`${a.id} 的參考圖 ${a.refId} 不存在`);
  }
}
const framesTotal = ASSETS.reduce((s, a) => s + a.frames, 0);

/* ------------------------------------------------------------------ */
/* 索引                                                                */
/* ------------------------------------------------------------------ */

const BY_ID = new Map(ASSETS.map((a) => [a.id, a]));
const refPath = (a) => {
  if (!a.refId) return '';
  const base = a.refId.split('#')[0];
  const target = BY_ID.get(base);
  return target ? target.path : '';
};

/* ------------------------------------------------------------------ */
/* 欄位                                                                */
/* ------------------------------------------------------------------ */

const COLUMNS = [
  { header: '編號', key: 'id', width: 7 },
  { header: '分類', key: 'cat', width: 15 },
  { header: '子分類', key: 'sub', width: 11 },
  { header: '預設', key: 'preset', width: 6 },
  { header: '檔名', key: 'fileName', width: 30 },
  { header: '存放路徑', key: 'path', width: 40 },
  { header: '中文說明', key: 'desc', width: 20 },
  { header: '主體 Prompt 片段', key: 'subject', width: 72 },
  { header: '比例', key: 'ratio', width: 7 },
  { header: '輸出尺寸', key: 'size', width: 11 },
  { header: '幀數', key: 'frames', width: 6 },
  { header: '生成模式', key: 'genMode', width: 10 },
  { header: '參考圖', key: 'refId', width: 10 },
  { header: '參考圖路徑', key: 'refPath', width: 36 },
  { header: 'denoise', key: 'denoise', width: 9 },
  { header: 'Seed 群組', key: 'seedGroup', width: 18 },
  { header: '排版（atlas）', key: 'layout', width: 24 },
  { header: '錨點', key: 'pivot', width: 11 },
  { header: '波次', key: 'wave', width: 6 },
  { header: '優先', key: 'pri', width: 6 },
  { header: '去背規則', key: 'bgRule', width: 12 },
  { header: '備註', key: 'note', width: 26 },
  { header: '狀態', key: 'status', width: 10 },
  { header: '負責人', key: 'owner', width: 10 },
  { header: '完成日', key: 'due', width: 12 },
];

const STATUS_COL = 'W';

const WAVE_NAME = Object.fromEntries(WAVES.map((w) => [w.n, w.name]));

function toRow(a) {
  return {
    id: a.id,
    cat: a.cat,
    sub: a.sub,
    preset: a.preset,
    fileName: `${a.file}.${a.ext}`,
    path: a.path,
    desc: a.desc,
    subject: a.subject,
    ratio: a.ratio,
    size: a.size,
    frames: a.frames,
    genMode: a.genMode,
    refId: a.refId,
    refPath: refPath(a),
    denoise: a.denoise,
    seedGroup: a.seedGroup,
    layout: sheetLabel(a),
    pivot: a.pivot.join(', '),
    wave: a.wave,
    pri: a.pri,
    bgRule: a.bgRule,
    note: a.note,
    status: '',
    owner: '',
    due: '',
  };
}

/* ------------------------------------------------------------------ */
/* 樣式                                                                */
/* ------------------------------------------------------------------ */

const THEME = {
  ink: 'FF1F2A24',
  jade: 'FF2F5D50',
  gold: 'FFC8A24A',
  paper: 'FFF6F1E4',
  white: 'FFFFFFFF',
  purple: 'FF6A5ACD',
  rust: 'FFA0522D',
  green: 'FF4A7C59',
};

function styleHeader(row, fill = THEME.jade) {
  row.height = 34;
  row.eachCell((cell) => {
    cell.font = { bold: true, size: 10, color: { argb: THEME.white } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: THEME.gold } },
      left: { style: 'thin', color: { argb: THEME.gold } },
      bottom: { style: 'thin', color: { argb: THEME.gold } },
      right: { style: 'thin', color: { argb: THEME.gold } },
    };
  });
}

const CENTER_COLS = [1, 4, 9, 10, 11, 12, 13, 15, 18, 19, 20, 23, 24, 25];

function styleBody(ws, rowCount) {
  for (let r = 2; r <= rowCount; r++) {
    const row = ws.getRow(r);
    row.height = 62;
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      cell.alignment = {
        vertical: 'top',
        wrapText: true,
        horizontal: CENTER_COLS.includes(col) ? 'center' : 'left',
      };
      cell.font = { size: 9.5, color: { argb: 'FF222222' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: r % 2 === 0 ? THEME.paper : THEME.white },
      };
      cell.border = { bottom: { style: 'hair', color: { argb: 'FFDDD5C0' } } };
    });
    const pri = row.getCell(20);
    if (pri.value === '★') pri.font = { bold: true, size: 11, color: { argb: 'FFB8860B' } };
    if (pri.value === '☆') pri.font = { size: 11, color: { argb: 'FF999999' } };
  }
}

function addStatusValidation(ws, rowCount) {
  const list = `"${STATUS_OPTIONS.join(',')}"`;
  for (let r = 2; r <= rowCount; r++) {
    ws.getCell(`${STATUS_COL}${r}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [list],
      showErrorMessage: true,
      errorTitle: '狀態無效',
      error: `請選擇：${STATUS_OPTIONS.join(' / ')}`,
    };
  }
}

function fillSheet(ws, list) {
  ws.columns = COLUMNS;
  for (const a of list) ws.addRow(toRow(a));
  styleHeader(ws.getRow(1));
  styleBody(ws, list.length + 1);
  ws.views = [{ state: 'frozen', xSplit: 5, ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLUMNS.length } };
  addStatusValidation(ws, list.length + 1);
  return ws;
}

/* ------------------------------------------------------------------ */
/* Excel                                                               */
/* ------------------------------------------------------------------ */

const wb = new ExcelJS.Workbook();
wb.creator = 'OpenCode';
wb.title = `${PROJECT.title} 素材工作單`;
wb.description = PROJECT.subtitle;

/* --- 封面 --- */
{
  const ws = wb.addWorksheet('封面', {
    properties: { tabColor: { argb: THEME.gold } },
    views: [{ showGridLines: false }],
  });
  ws.columns = [{ width: 4 }, { width: 22 }, { width: 96 }];

  const titleRow = ws.addRow([]);
  ws.mergeCells('B2:C3');
  const t = ws.getCell('B2');
  t.value = `《${PROJECT.title}》\nAI 美術素材工作單`;
  t.font = { size: 30, bold: true, color: { argb: THEME.ink }, name: 'Microsoft JhengHei' };
  t.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: THEME.paper } };
  ws.getRow(2).height = 40;
  ws.getRow(3).height = 40;
  titleRow.height = 40;

  ws.addRow([]);

  const info = [
    ['版本', PROJECT.version],
    ['產出日期', PROJECT.generated],
    ['素材總筆數', `${ASSETS.length} 筆`],
    ['序列幀總數', `${framesTotal} 幀`],
    ['交付波次', `${WAVES.length} 波（Wave 0 ~ Wave 5）`],
    ['★ 第一波必需', `${ASSETS.filter((a) => a.pri === '★').length} 筆`],
    ['☆ 後續補齊', `${ASSETS.filter((a) => a.pri === '☆').length} 筆`],
    ['動畫分鏡', `${ASSETS.filter((a) => a.motions).length} 組，見「分鏡腳本」頁`],
  ];
  for (const [k, v] of info) {
    const r = ws.addRow(['', k, v]);
    r.getCell(2).font = { bold: true, size: 11, color: { argb: THEME.jade } };
    r.getCell(3).font = { size: 11, color: { argb: 'FF333333' } };
    r.height = 22;
  }

  ws.addRow([]);
  const noteR = ws.addRow([
    '',
    '建議流程',
    '① 先做 R 類定裝稿（5 張），定案後鎖 seed　② 用「生成指令」頁複製完整 prompt　③ 逐幀圖用「分鏡腳本」頁的描述　④ 按 W0→W5 推進　⑤ 狀態欄標記進度',
  ]);
  noteR.getCell(2).font = { bold: true, size: 11, color: { argb: THEME.jade } };
  noteR.getCell(3).font = { size: 10, color: { argb: 'FF444444' } };
  noteR.getCell(3).alignment = { wrapText: true, vertical: 'top' };
  noteR.height = 56;
}

/* --- 風格聖經 --- */
{
  const ws = wb.addWorksheet('風格聖經', {
    properties: { tabColor: { argb: THEME.jade } },
    views: [{ showGridLines: false }],
  });
  ws.columns = [{ width: 3 }, { width: 20 }, { width: 110 }];

  const h = (text) => {
    const r = ws.addRow(['', text]);
    ws.mergeCells(`B${r.number}:C${r.number}`);
    const c = ws.getCell(`B${r.number}`);
    c.font = { bold: true, size: 13, color: { argb: THEME.white } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: THEME.ink } };
    c.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    r.height = 26;
  };

  const kv = (k, v, kc = THEME.jade) => {
    const r = ws.addRow(['', k, v]);
    r.getCell(2).font = { bold: true, size: 10, color: { argb: kc } };
    r.getCell(3).font = { size: 10 };
    r.getCell(3).alignment = { wrapText: true, vertical: 'top' };
    r.height = Math.max(34, Math.ceil(String(v).length / 95) * 16 + 16);
  };

  h('一、核心風格（每張圖都要加）');
  kv('STYLE CORE', STYLE_CORE);

  ws.addRow([]);
  h('二、全域負面詞（Negative Prompt）');
  kv('NEGATIVE', NEGATIVE, 'FF8B2E2E');

  ws.addRow([]);
  h('三、十組子預設');
  const pHead = ws.addRow(['', '代號', '用途｜前綴｜比例｜尺寸｜去背｜要點']);
  styleHeader(pHead);
  for (const p of PRESETS) {
    const r = ws.addRow(['', p.code, `${p.name}｜${p.prefix}｜${p.ratio}｜${p.size}｜${p.bg}｜${p.tips}`]);
    r.getCell(2).font = { bold: true, size: 12, color: { argb: THEME.gold } };
    r.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
    r.getCell(3).font = { size: 10 };
    r.getCell(3).alignment = { wrapText: true, vertical: 'top' };
    r.height = 46;
  }

  ws.addRow([]);
  h('四、一致性工作流');
  for (const [k, v] of WORKFLOW) kv(k, v);

  ws.addRow([]);
  h('五、常見問題與解法');
  for (const [k, v] of PITFALLS) kv(k, v, 'FF8B2E2E');

  ws.addRow([]);
  h('六、精靈圖排版規則（必讀）');
  kv(
    '逐幀生成',
    '角色／敵人／Boss／行走圖一律「單幀獨立生成」，不要叫 AI 一次畫整條。逐幀生成後由 build-atlas 腳本合成，動作連貫度才可控。',
  );
  kv(
    '每格規格',
    '每幀畫布等寬等高，角色水平置中，腳底對齊畫布高度的 92%（錨點 0.5, 0.92），四周留 8% 透明安全區，任何部位不得超出畫布。',
  );
  kv(
    '一致性檢查',
    '同一動畫的 8 幀並排看：頭頂高度差 < 2%、腳底高度差 < 1%、武器長度差 < 3%。超出就要重跑該幀。',
  );
  kv(
    '特效例外',
    'J 類特效可以整條 strip 一次生成（抽象、無角色），但仍需等分格子、中心對齊。黑底 + screen 混合。',
  );
  kv(
    '逐幀 prompt 組法',
    '「生成指令」頁的完整 Prompt ＋ ", " ＋「分鏡腳本」頁該幀的英文動作。整段動畫的 seed、參考圖、denoise 全部固定，只換動作段落。',
  );
  kv(
    '角色參考鏈',
    'R01~R06 定裝稿 → 立繪（C）→ 表情差分（img2img 上一張立繪）→ 戰鬥 Sprite（參考定裝稿）→ 行走圖（參考立繪）。蒼梧的 C19 與 F45／F46 共用 R06。',
  );
}

/* --- 總表 --- */
fillSheet(wb.addWorksheet('總表', { properties: { tabColor: { argb: THEME.gold } } }), ASSETS);

/* --- 分類表 --- */
const CATEGORIES = [...new Set(ASSETS.map((a) => a.cat))];
for (const cat of CATEGORIES) {
  const list = ASSETS.filter((a) => a.cat === cat);
  const name = cat.replace(/^([A-Z])\.\s*/, '$1 ').slice(0, 31);
  fillSheet(wb.addWorksheet(name, { properties: { tabColor: { argb: 'FF7A8C7F' } } }), list);
}

/* --- 波次表 --- */
for (const w of WAVES) {
  const list = ASSETS.filter((a) => a.wave === w.n);
  if (!list.length) continue;
  fillSheet(wb.addWorksheet(`W${w.n}`, { properties: { tabColor: { argb: 'FFB08968' } } }), list);
}

/* --- 分鏡腳本 --- */
{
  const ws = wb.addWorksheet('分鏡腳本', {
    properties: { tabColor: { argb: THEME.purple } },
  });
  ws.columns = [
    { header: '編號', key: 'id', width: 8 },
    { header: '角色／素材', key: 'who', width: 16 },
    { header: '動作', key: 'anim', width: 12 },
    { header: '幀', key: 'frame', width: 6 },
    { header: '動作描述（中）', key: 'pose', width: 50 },
    { header: '英文動作（直接拼進 prompt）', key: 'en', width: 56 },
    { header: '檔名', key: 'file', width: 34 },
    { header: '參考圖', key: 'ref', width: 10 },
    { header: 'Seed', key: 'seed', width: 18 },
  ];

  const rows = [];
  for (const a of ASSETS) {
    if (!a.motions) continue;
    const isWalk = !!a.motions.down;
    const anims = Object.entries(a.motions);

    if (isWalk) {
      for (const [dir, arr] of anims) {
        const enArr = a.motionsEn?.[dir] || [];
        arr.forEach((pose, i) => {
          rows.push({
            id: a.id,
            who: a.desc,
            anim: `walk_${dir}`,
            frame: i + 1,
            pose,
            en: enArr[i] || '',
            file: `${a.file}_${dir}_${i + 1}`,
            ref: a.refId,
            seed: a.seedGroup,
          });
        });
      }
    } else {
      for (const [anim, arr] of anims) {
        const enArr = a.motionsEn?.[anim] || [];
        arr.forEach((pose, i) => {
          rows.push({
            id: a.id,
            who: a.desc,
            anim,
            frame: i + 1,
            pose,
            en: enArr[i] || '',
            file: `${a.file}_${anim}_${i + 1}`,
            ref: a.refId,
            seed: a.seedGroup,
          });
        });
      }
    }
  }

  for (const r of rows) ws.addRow(r);
  styleHeader(ws.getRow(1), THEME.purple);
  for (let r = 2; r <= rows.length + 1; r++) {
    const row = ws.getRow(r);
    row.height = 20;
    row.eachCell((cell, col) => {
      cell.font = { size: 10 };
      cell.alignment = {
        vertical: 'middle',
        horizontal: [1, 4, 8].includes(col) ? 'center' : 'left',
        wrapText: col === 5 || col === 6,
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: r % 2 === 0 ? THEME.paper : THEME.white },
      };
    });
  }
  ws.views = [{ state: 'frozen', ySplit: 1, xSplit: 4 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 9 } };
}

/* --- 生成指令 --- */
{
  const ws = wb.addWorksheet('生成指令', {
    properties: { tabColor: { argb: THEME.rust } },
    views: [{ showGridLines: false }],
  });
  ws.columns = [
    { header: '編號', key: 'id', width: 8 },
    { header: '檔名', key: 'file', width: 30 },
    { header: '模式', key: 'mode', width: 11 },
    { header: '參考圖', key: 'ref', width: 10 },
    { header: 'denoise', key: 'denoise', width: 9 },
    { header: 'Seed', key: 'seed', width: 18 },
    { header: '比例', key: 'ratio', width: 8 },
    { header: '尺寸', key: 'size', width: 11 },
    { header: '用法', key: 'usage', width: 30 },
    { header: '完整 Prompt（可直接複製）', key: 'prompt', width: 100 },
    { header: 'Negative', key: 'neg', width: 50 },
  ];

  const usage = (a) => {
    if (a.genMode === 'per-frame') return '逐幀：本 prompt + ", " + 分鏡腳本英文動作';
    if (a.genMode === 'strip') return `整條生成，等分 ${a.sheet?.cols ?? a.frames} 格`;
    return '單張';
  };

  const rows = ASSETS.map((a) => ({
    id: a.id,
    file: `${a.file}.${a.ext}`,
    mode: a.genMode,
    ref: a.refId,
    denoise: a.denoise,
    seed: a.seedGroup,
    ratio: a.ratio,
    size: a.size,
    usage: usage(a),
    prompt: `${STYLE_CORE}, ${a.prefix} ${a.subject}  --ar ${a.ratio}`,
    neg: NEGATIVE,
  }));

  for (const r of rows) ws.addRow(r);
  styleHeader(ws.getRow(1), THEME.rust);
  for (let r = 2; r <= rows.length + 1; r++) {
    const row = ws.getRow(r);
    row.height = 54;
    row.eachCell((cell, col) => {
      cell.font = { size: col >= 10 ? 8.5 : 10, name: col >= 10 ? 'Consolas' : 'Calibri' };
      cell.alignment = {
        vertical: 'top',
        wrapText: true,
        horizontal: [1, 3, 4, 5, 7, 8].includes(col) ? 'center' : 'left',
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: r % 2 === 0 ? THEME.paper : THEME.white },
      };
    });
  }
  ws.views = [{ state: 'frozen', ySplit: 1, xSplit: 2 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 11 } };
}

/* --- 動畫明細 --- */
{
  const ws = wb.addWorksheet('動畫明細', {
    properties: { tabColor: { argb: 'FF6A5ACD' } },
  });
  ws.columns = [
    { header: '編號', key: 'id', width: 8 },
    { header: '角色／敵人', key: 'who', width: 16 },
    { header: '動作', key: 'anim', width: 12 },
    { header: '幀數', key: 'frames', width: 8 },
    { header: '建議 FPS', key: 'fps', width: 10 },
    { header: '循環', key: 'loop', width: 8 },
    { header: 'atlas 排版', key: 'layout', width: 26 },
    { header: '錨點', key: 'pivot', width: 12 },
    { header: '檔名', key: 'file', width: 34 },
  ];

  const FPS = { idle: 8, attack: 14, hurt: 12, cast: 12, victory: 8, special: 10, walk: 10, rune: 12 };
  const LOOP = { idle: true, walk: true, rune: true };

  const rows = [];
  for (const a of ASSETS) {
    if (!a.motions) continue;
    const isWalk = !!a.motions.down;
    for (const [anim, arr] of Object.entries(a.motions)) {
      const key = isWalk ? 'walk' : anim;
      rows.push({
        id: a.id,
        who: a.desc,
        anim: isWalk ? `walk_${anim}` : anim,
        frames: arr.length,
        fps: FPS[key] || 12,
        loop: LOOP[key] ? '是' : '否',
        layout: sheetLabel(a),
        pivot: a.pivot.join(', '),
        file: `${a.file}_${anim}`,
      });
    }
  }

  for (const r of rows) ws.addRow(r);
  styleHeader(ws.getRow(1), 'FF6A5ACD');
  for (let r = 2; r <= rows.length + 1; r++) {
    const row = ws.getRow(r);
    row.height = 22;
    row.eachCell((cell, col) => {
      cell.font = { size: 10 };
      cell.alignment = {
        vertical: 'middle',
        horizontal: col <= 6 ? 'center' : 'left',
        wrapText: col >= 7,
      };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: r % 2 === 0 ? THEME.paper : THEME.white } };
    });
  }
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 9 } };
}

/* --- 統計 --- */
{
  const ws = wb.addWorksheet('統計', { properties: { tabColor: { argb: THEME.green } } });
  ws.columns = [{ width: 30 }, { width: 12 }, { width: 12 }, { width: 14 }];

  const h = (text) => {
    const r = ws.addRow([text]);
    ws.mergeCells(`A${r.number}:D${r.number}`);
    const c = ws.getCell(`A${r.number}`);
    c.font = { bold: true, size: 12, color: { argb: THEME.white } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: THEME.ink } };
    c.alignment = { vertical: 'middle', indent: 1 };
    r.height = 24;
  };

  h('依分類統計');
  styleHeader(ws.addRow(['分類', '筆數', '★ 必需', '幀數']));
  for (const cat of CATEGORIES) {
    const l = ASSETS.filter((a) => a.cat === cat);
    ws.addRow([cat, l.length, l.filter((a) => a.pri === '★').length, l.reduce((s, a) => s + a.frames, 0)]);
  }
  ws.addRow(['合計', ASSETS.length, ASSETS.filter((a) => a.pri === '★').length, framesTotal]).font = { bold: true };

  ws.addRow([]);
  h('依波次統計');
  styleHeader(ws.addRow(['波次', '筆數', '★ 必需', '幀數']));
  for (const w of WAVES) {
    const l = ASSETS.filter((a) => a.wave === w.n);
    ws.addRow([`W${w.n} ${w.name}`, l.length, l.filter((a) => a.pri === '★').length, l.reduce((s, a) => s + a.frames, 0)]);
  }

  ws.addRow([]);
  h('依生成模式統計');
  styleHeader(ws.addRow(['模式', '筆數', '—', '—']));
  for (const m of ['single', 'per-frame', 'strip']) {
    ws.addRow([m, ASSETS.filter((a) => a.genMode === m).length, '', '']);
  }

  ws.addRow([]);
  h('參考圖依賴');
  styleHeader(ws.addRow(['被引用素材', '被引用次數', '—', '—']));
  const refCount = {};
  for (const a of ASSETS) {
    if (!a.refId) continue;
    const base = a.refId.split('#')[0];
    refCount[base] = (refCount[base] || 0) + 1;
  }
  Object.entries(refCount)
    .sort((a, b) => b[1] - a[1])
    .forEach(([k, v]) => ws.addRow([k, v, '', '']));
}

/* --- Prompt 範例 --- */
{
  const ws = wb.addWorksheet('Prompt 範例', {
    properties: { tabColor: { argb: THEME.rust } },
    views: [{ showGridLines: false }],
  });
  ws.columns = [{ width: 3 }, { width: 18 }, { width: 118 }];

  const add = (label, text, height = 90) => {
    const r = ws.addRow(['', label, text]);
    r.getCell(2).font = { bold: true, size: 11, color: { argb: THEME.jade } };
    r.getCell(2).alignment = { vertical: 'top' };
    r.getCell(3).font = { size: 10, name: 'Consolas' };
    r.getCell(3).alignment = { wrapText: true, vertical: 'top' };
    r.height = height;
  };

  ws.addRow(['', '複製即用']).getCell(2).font = { bold: true, size: 14, color: { argb: THEME.ink } };

  add(
    '① 定裝稿',
    `${STYLE_CORE}, character design reference sheet, three views: front view, side view, back view, the same character repeated three times, T-pose neutral, full body, plain white background, consistent costume and weapon, 17-year-old Chinese boy swordsman, plain grey-blue hemp robe with cloth belt, short messy black hair, worn leather boots, simple iron sword at waist  --ar 3:1\n\nNegative: ${NEGATIVE}`,
    110,
  );

  add(
    '② 立繪基準',
    `${STYLE_CORE}, character portrait, full body standing, front view, neutral pose, plain white background, soft studio rim light, 17-year-old Chinese boy swordsman, plain grey-blue hemp robe with cloth belt, short messy black hair, worn leather boots, simple iron sword at waist, calm determined eyes  --ar 2:3\n\n參考圖：R01　denoise：1.0　seed：SG_CHUYUNCHE`,
    100,
  );

  add(
    '③ 表情差分',
    `與 ② 相同，只替換最後一段為：furious expression, gritted teeth, gripping sword hilt\n\n參考圖：por_chuyunche_normal.png　denoise：0.35　seed：SG_CHUYUNCHE（同 ②）`,
    80,
  );

  add(
    '④ 戰鬥單幀',
    `${STYLE_CORE}, battle sprite, dynamic full body, side view facing right, plain white background, 17-year-old Chinese boy swordsman, plain grey-blue hemp robe with cloth belt, short messy black hair, worn leather boots, simple iron sword, dashing forward, horizontal sword slash, motion blur  --ar 3:4\n\n參考圖：R01　denoise：0.55　seed：SG_CHUYUNCHE\n逐幀：本 prompt 固定，只把動作段落換成「分鏡腳本」該幀的描述`,
    110,
  );

  add(
    '⑤ 圖示',
    `${STYLE_CORE}, game item icon, 45-degree isometric view, centered, single soft drop shadow, clean edges, plain white background, elegant slender jian sword, pale green jade hilt, cloud engraving  --ar 1:1\n\nNegative: ${NEGATIVE}`,
    80,
  );

  add(
    '⑥ 特效 strip',
    `visual effect sprite, pure black background, additive glow, centered, no character, crescent sword slash, white-blue energy, thin sharp trail, motion blur, 6 equal frames in a horizontal strip  --ar 6:1\n\nNegative: ${NEGATIVE}`,
    70,
  );
}

/* ------------------------------------------------------------------ */
/* 輸出                                                                */
/* ------------------------------------------------------------------ */

await fs.mkdir(CSV_DIR, { recursive: true });

const xlsxPath = path.join(OUT_DIR, `${PROJECT.title}_素材工作單.xlsx`);
const tmpPath = path.join(OUT_DIR, `.tmp_${Date.now()}.xlsx`);
await wb.xlsx.writeFile(tmpPath);

let finalPath = xlsxPath;
try {
  await fs.rename(tmpPath, xlsxPath);
} catch (e) {
  if (e.code === 'EBUSY' || e.code === 'EPERM') {
    finalPath = path.join(OUT_DIR, `${PROJECT.title}_素材工作單_${new Date().toISOString().slice(0, 10)}.xlsx`);
    await fs.rename(tmpPath, finalPath);
    console.warn('');
    console.warn('⚠ 原本的 xlsx 正被 Excel 開啟，無法覆蓋。');
    console.warn(`   已改存為：${path.basename(finalPath)}`);
    console.warn('   關閉 Excel 後重新執行 npm run sheet 即可覆蓋原檔。');
  } else {
    throw e;
  }
}

const CSV_HEADERS = COLUMNS.map((c) => c.header);
const csvEscape = (v) => {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (list) => {
  const lines = [CSV_HEADERS.join(',')];
  for (const a of list) {
    const r = toRow(a);
    lines.push(COLUMNS.map((c) => csvEscape(r[c.key])).join(','));
  }
  return '\uFEFF' + lines.join('\r\n');
};

await fs.writeFile(path.join(CSV_DIR, 'asset-list.csv'), toCsv(ASSETS), 'utf8');

const SAFE = {
  'R. 定裝稿': 'R_定裝稿',
  'A. 場景背景': 'A_場景背景',
  'B. CG 插畫': 'B_CG插畫',
  'C. 角色立繪': 'C_角色立繪',
  'D. NPC 立繪': 'D_NPC立繪',
  'E. 行走圖': 'E_行走圖',
  'F. 戰鬥 Sprite': 'F_戰鬥Sprite',
  'G. 道具圖示': 'G_道具圖示',
  'H. 技能圖示': 'H_技能圖示',
  'I. UI 素材': 'I_UI素材',
  'J. 特效': 'J_特效',
};
for (const cat of CATEGORIES) {
  const name = SAFE[cat] || cat.replace(/[^\w\u4e00-\u9fa5]+/g, '_');
  await fs.writeFile(path.join(CSV_DIR, `${name}.csv`), toCsv(ASSETS.filter((a) => a.cat === cat)), 'utf8');
}

for (const w of WAVES) {
  const list = ASSETS.filter((a) => a.wave === w.n);
  if (!list.length) continue;
  await fs.writeFile(path.join(CSV_DIR, `Wave${w.n}.csv`), toCsv(list), 'utf8');
}

/* ------------------------------------------------------------------ */
/* 報告                                                                */
/* ------------------------------------------------------------------ */

console.log('');
console.log('✅ 產出完成');
console.log(`   XLSX : ${finalPath}`);
console.log(`   CSV  : ${path.join(CSV_DIR, 'asset-list.csv')}`);
console.log('');
console.log(`   素材筆數 : ${ASSETS.length}`);
console.log(`   序列幀數 : ${framesTotal}`);
console.log(`   動畫組數 : ${ASSETS.filter((a) => a.motions).length}`);
console.log(`   參考圖連結: ${ASSETS.filter((a) => a.refId).length}`);
console.log(`   ★ 必需   : ${ASSETS.filter((a) => a.pri === '★').length}`);
console.log('');
for (const cat of CATEGORIES) {
  const l = ASSETS.filter((a) => a.cat === cat);
  console.log(`   ${cat.padEnd(18, ' ')} ${String(l.length).padStart(3)} 筆`);
}
console.log('');
