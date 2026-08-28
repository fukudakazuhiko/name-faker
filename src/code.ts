// ── 名前データ ────────────────────────────────────────────────

const surnames: string[] = [
  // 2文字姓
  '佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '山本', '中村', '小林', '加藤',
  '吉田', '山田', '山口', '松本', '井上', '木村', '斎藤', '清水', '山崎', '阿部',
  '池田', '橋本', '石川', '前田', '藤田', '小川', '岡田', '近藤', '石井', '後藤',
  '松田', '坂本', '遠藤', '青木', '藤井', '西村', '福田', '太田', '三浦', '岡本',
  '中野', '原田', '酒井', '柴田', '竹内', '内田', '小野', '田村', '菊地', '藤本',
  '上田', '丸山', '菅原', '大野', '平野', '和田', '中川', '西田', '中山', '野口',
  // 1文字姓
  '林', '森', '浜',
  // 3文字姓
  '佐々木', '長谷川',
];

const givenNamesByLength: Record<number, string[]> = {
  1: ['愛', '碧', '葵', '蒼', '翼', '薫', '遥', '凛', '彩', '咲', '桜', '蓮', '樹', '幹', '凪'],
  2: [
    '太郎', '花子', '一郎', '健太', '直人', '大輔', '裕子', '美咲', '七海', '陽菜',
    '優斗', '颯太', '奈々', '真由', '愛子', '明美', '和子', '洋子', '純子', '典子',
    '友美', '恵子', '美穂', '恵美', '千恵', '由美', '麻衣', '沙織', '香織', '由紀',
    '菜摘', '優子', '真琴', '里奈', '光希', '美月', '桜子', '結衣', '春香', '夏帆',
    '陸人', '蒼士', '湊斗', '律希', '朱里', '寧々', '芽衣', '莉子', '彩乃', '萌花',
  ],
  3: [
    '美由紀', '明日香', '由美子', '沙由里', '真由美', '恵美子',
    '純一郎', '健太郎', '亜由美', '真奈美',
  ],
  4: ['美沙子', '花菜子', '由美香子', '真由美子', '恵美理子', '明日香里'],
  5: ['真由美恵子', '明日香里子', '恵美理沙子', '沙由里美子', '美紀恵理子'],
  6: ['真由美恵理子', '明日香里美子', '沙由里恵美子', '美紀恵理沙子'],
  7: ['真由美恵理沙子', '明日香里美恵子', '沙由里恵美理子'],
  8: ['真由美恵理沙里子', '明日香里美恵理子'],
  9: ['真由美恵理沙里美子', '明日香里美恵理沙子'],
};

// ── ユーティリティ ───────────────────────────────────────────

function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function collectTextNodes(nodes: readonly SceneNode[]): TextNode[] {
  const result: TextNode[] = [];
  for (const node of nodes) {
    if (node.type === 'TEXT') {
      result.push(node);
    } else if ('children' in node) {
      result.push(...collectTextNodes((node as ChildrenMixin).children));
    }
  }
  return result;
}

async function loadFontsForNode(node: TextNode): Promise<void> {
  if (node.characters.length === 0) {
    await figma.loadFontAsync(node.fontName as FontName);
    return;
  }
  const segments = node.getStyledTextSegments(['fontName']);
  const seen = new Set<string>();
  const loads: Promise<void>[] = [];
  for (const seg of segments) {
    const key = JSON.stringify(seg.fontName);
    if (!seen.has(key)) {
      seen.add(key);
      loads.push(figma.loadFontAsync(seg.fontName as FontName));
    }
  }
  await Promise.all(loads);
}

// ── 名前生成 ─────────────────────────────────────────────────

function generateName(targetLength?: number): string {
  if (targetLength !== undefined) {
    // 姓＋名の合計文字数が targetLength になる組み合わせだけ抽出
    type Pair = { surname: string; given: string };
    const pairs: Pair[] = [];
    for (const surname of surnames) {
      const givenLen = targetLength - surname.length;
      if (givenLen >= 1 && givenLen <= 9) {
        const pool = givenNamesByLength[givenLen];
        if (pool) {
          for (const given of pool) pairs.push({ surname, given });
        }
      }
    }
    if (pairs.length > 0) {
      const pick = randomPick(pairs);
      return pick.surname + ' ' + pick.given;
    }
    // 指定文字数に合う組み合わせがなければランダムにフォールバック
  }

  // ランダム（3〜6文字）
  const surname = randomPick(surnames);
  const sLen = surname.length;
  const minGiven = Math.max(1, 3 - sLen);
  const maxGiven = Math.min(4, 6 - sLen);

  let candidates: string[] = [];
  for (let l = minGiven; l <= maxGiven; l++) {
    const pool = givenNamesByLength[l];
    if (pool) candidates = candidates.concat(pool);
  }

  return surname + ' ' + randomPick(candidates);
}

// ── 日付生成 ─────────────────────────────────────────────────

function generateDate(yearFrom: number, yearTo: number): string {
  const fullYear = yearFrom + Math.floor(Math.random() * (yearTo - yearFrom + 1));
  const month = 1 + Math.floor(Math.random() * 12);
  const daysInMonth = new Date(fullYear, month, 0).getDate();
  const day = 1 + Math.floor(Math.random() * daysInMonth);
  return (
    String(fullYear) + '/' +
    String(month).padStart(2, '0') + '/' +
    String(day).padStart(2, '0')
  );
}

// ── 数値生成 ─────────────────────────────────────────────────

function addCommas(raw: string): string {
  return raw.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function generateDecimalPart(places: number): string {
  if (places <= 0) return '';
  const max = Math.pow(10, places);
  return '.' + String(Math.floor(Math.random() * max)).padStart(places, '0');
}

function generateNumber(minDigits: number, maxDigits: number): string {
  const digits = minDigits + Math.floor(Math.random() * (maxDigits - minDigits + 1));
  if (digits === 1) {
    return String(Math.floor(Math.random() * 10));
  }
  const min = Math.pow(10, digits - 1);
  const max = Math.pow(10, digits) - 1;
  return String(Math.floor(min + Math.random() * (max - min + 1)));
}

// ── 置き換え処理 ─────────────────────────────────────────────

async function replaceWithNames(nameLength?: number): Promise<void> {
  const selection = figma.currentPage.selection;
  if (selection.length === 0) {
    figma.notify('テキストを選択してください');
    return;
  }

  const textNodes = collectTextNodes(selection);
  if (textNodes.length === 0) {
    figma.notify('選択範囲にテキストが見つかりませんでした');
    return;
  }

  await Promise.all(textNodes.map(loadFontsForNode));

  for (const node of textNodes) {
    node.characters = generateName(nameLength);
  }

  figma.notify(`${textNodes.length}件のテキストを名前に置き換えました`);
}

async function replaceWithDate(yearFrom: number, yearTo: number, order: string): Promise<void> {
  const selection = figma.currentPage.selection;
  if (selection.length === 0) {
    figma.notify('テキストを選択してください');
    return;
  }

  const textNodes = collectTextNodes(selection);
  if (textNodes.length === 0) {
    figma.notify('選択範囲にテキストが見つかりませんでした');
    return;
  }

  await Promise.all(textNodes.map(loadFontsForNode));

  const dates = textNodes.map(() => generateDate(yearFrom, yearTo));

  if (order === 'asc') {
    // ノードを上→下、左→右の視覚順にソートし、日付も昇順で割り当てる
    const indexed = textNodes.map((node, i) => ({ node, date: dates[i] }));
    indexed.sort((a, b) => {
      const ay = a.node.absoluteBoundingBox?.y ?? 0;
      const by = b.node.absoluteBoundingBox?.y ?? 0;
      if (ay !== by) return ay - by;
      return (a.node.absoluteBoundingBox?.x ?? 0) - (b.node.absoluteBoundingBox?.x ?? 0);
    });
    const sortedDates = indexed.map(item => item.date).sort();
    for (let i = 0; i < indexed.length; i++) {
      indexed[i].node.characters = sortedDates[i];
    }
  } else if (order === 'desc') {
    // ノードを上→下、左→右の視覚順にソートし、日付は降順で割り当てる
    const indexed = textNodes.map((node, i) => ({ node, date: dates[i] }));
    indexed.sort((a, b) => {
      const ay = a.node.absoluteBoundingBox?.y ?? 0;
      const by = b.node.absoluteBoundingBox?.y ?? 0;
      if (ay !== by) return ay - by;
      return (a.node.absoluteBoundingBox?.x ?? 0) - (b.node.absoluteBoundingBox?.x ?? 0);
    });
    const sortedDates = indexed.map(item => item.date).sort().reverse();
    for (let i = 0; i < indexed.length; i++) {
      indexed[i].node.characters = sortedDates[i];
    }
  } else {
    for (let i = 0; i < textNodes.length; i++) {
      textNodes[i].characters = dates[i];
    }
  }

  figma.notify(`${textNodes.length}件のテキストを日付に置き換えました`);
}

async function replaceWithSequential(
  seqStart: number,
  seqStep: number,
  seqDigits: number,
  seqOrder: string,
  decimalPlaces: number,
  prefix: string,
  suffix: string
): Promise<void> {
  const selection = figma.currentPage.selection;
  if (selection.length === 0) {
    figma.notify('テキストを選択してください');
    return;
  }

  const textNodes = collectTextNodes(selection);
  if (textNodes.length === 0) {
    figma.notify('選択範囲にテキストが見つかりませんでした');
    return;
  }

  await Promise.all(textNodes.map(loadFontsForNode));

  // キャンバス上の視覚順（上→下・左→右）にソート
  textNodes.sort((a, b) => {
    const ay = a.absoluteBoundingBox?.y ?? 0;
    const by = b.absoluteBoundingBox?.y ?? 0;
    if (ay !== by) return ay - by;
    return (a.absoluteBoundingBox?.x ?? 0) - (b.absoluteBoundingBox?.x ?? 0);
  });

  // 連番値を生成
  const values = textNodes.map((_, i) => seqStart + i * seqStep);
  if (seqOrder === 'desc') values.reverse();

  for (let i = 0; i < textNodes.length; i++) {
    const raw = String(values[i]).padStart(seqDigits, '0');
    textNodes[i].characters = prefix + raw + generateDecimalPart(decimalPlaces) + suffix;
  }

  figma.notify(`${textNodes.length}件のテキストを連番に置き換えました`);
}

async function replaceWithFixed(value: string, useComma: boolean, decimalPlaces: number, prefix: string, suffix: string): Promise<void> {
  const selection = figma.currentPage.selection;
  if (selection.length === 0) {
    figma.notify('テキストを選択してください');
    return;
  }

  const textNodes = collectTextNodes(selection);
  if (textNodes.length === 0) {
    figma.notify('選択範囲にテキストが見つかりませんでした');
    return;
  }

  await Promise.all(textNodes.map(loadFontsForNode));

  // カンマ有の場合: 既存カンマを除去して数値と判定できれば再フォーマット
  const stripped = value.replace(/,/g, '');
  const intPart = useComma && /^\d+$/.test(stripped) ? addCommas(stripped) : value;
  const formatted = prefix + intPart + generateDecimalPart(decimalPlaces) + suffix;

  for (const node of textNodes) {
    node.characters = formatted;
  }

  figma.notify(`${textNodes.length}件のテキストを「${formatted}」に置き換えました`);
}

async function replaceWithNumbers(minDigits: number, maxDigits: number, useComma: boolean, decimalPlaces: number, prefix: string, suffix: string): Promise<void> {
  const selection = figma.currentPage.selection;
  if (selection.length === 0) {
    figma.notify('テキストを選択してください');
    return;
  }

  const textNodes = collectTextNodes(selection);
  if (textNodes.length === 0) {
    figma.notify('選択範囲にテキストが見つかりませんでした');
    return;
  }

  await Promise.all(textNodes.map(loadFontsForNode));

  for (const node of textNodes) {
    const raw = generateNumber(minDigits, maxDigits);
    node.characters = prefix + (useComma ? addCommas(raw) : raw) + generateDecimalPart(decimalPlaces) + suffix;
  }

  figma.notify(`${textNodes.length}件のテキストを数値に置き換えました`);
}

// ── CSV リスト置き換え ─────────────────────────────────────────

interface HistoryEntry {
  label: string;
  items: string[];
}

function nowLabel(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function saveHistory(items: string[]): Promise<void> {
  const prev = (await figma.clientStorage.getAsync('csv-history') as HistoryEntry[] | undefined) ?? [];
  const next = [{ label: nowLabel(), items }, ...prev].slice(0, 5);
  await figma.clientStorage.setAsync('csv-history', next);
  figma.ui.postMessage({ type: 'history-updated', history: next });
}

async function replaceWithList(items: string[]): Promise<void> {
  const selection = figma.currentPage.selection;
  if (selection.length === 0) {
    figma.notify('テキストを選択してください');
    return;
  }

  const textNodes = collectTextNodes(selection);
  if (textNodes.length === 0) {
    figma.notify('選択範囲にテキストが見つかりませんでした');
    return;
  }

  await Promise.all(textNodes.map(loadFontsForNode));

  // キャンバス上の視覚順（上→下・左→右）にソート
  textNodes.sort((a, b) => {
    const ay = a.absoluteBoundingBox?.y ?? 0;
    const by = b.absoluteBoundingBox?.y ?? 0;
    if (ay !== by) return ay - by;
    return (a.absoluteBoundingBox?.x ?? 0) - (b.absoluteBoundingBox?.x ?? 0);
  });

  for (let i = 0; i < textNodes.length; i++) {
    textNodes[i].characters = items[i % items.length];
  }

  figma.notify(`${textNodes.length}件のテキストを置き換えました`);
  await saveHistory(items);
}

async function deleteHistory(index: number): Promise<void> {
  const history = (await figma.clientStorage.getAsync('csv-history') as HistoryEntry[] | undefined) ?? [];
  history.splice(index, 1);
  await figma.clientStorage.setAsync('csv-history', history);
  figma.ui.postMessage({ type: 'history-updated', history });
}

// ── エントリーポイント ────────────────────────────────────────

figma.showUI(__html__, { width: 380, height: 360 });

// 起動時に履歴を読み込んで UI へ送信
figma.clientStorage.getAsync('csv-history').then((history) => {
  figma.ui.postMessage({ type: 'history-loaded', history: (history as HistoryEntry[] | undefined) ?? [] });
});

figma.ui.onmessage = async (msg: {
  type: string;
  nameLength?: number;
  minDigits?: number;
  maxDigits?: number;
  value?: string;
  useComma?: boolean;
  decimalPlaces?: number;
  prefix?: string;
  suffix?: string;
  yearFrom?: number;
  yearTo?: number;
  order?: string;
  seqStart?: number;
  seqStep?: number;
  seqDigits?: number;
  seqOrder?: string;
  items?: string[];
  index?: number;
}) => {
  if (msg.type === 'replace-list' && msg.items) {
    await replaceWithList(msg.items);
  } else if (msg.type === 'delete-history' && msg.index !== undefined) {
    await deleteHistory(msg.index);
  } else if (msg.type === 'replace-names') {
    await replaceWithNames(msg.nameLength);
  } else if (msg.type === 'replace-date' && msg.yearFrom !== undefined && msg.yearTo !== undefined) {
    await replaceWithDate(msg.yearFrom, msg.yearTo, msg.order ?? 'random');
  } else if (msg.type === 'replace-sequential') {
    await replaceWithSequential(
      msg.seqStart ?? 1,
      msg.seqStep ?? 1,
      msg.seqDigits ?? 1,
      msg.seqOrder ?? 'asc',
      msg.decimalPlaces ?? 0,
      msg.prefix ?? '',
      msg.suffix ?? ''
    );
  } else if (msg.type === 'replace-fixed' && msg.value !== undefined) {
    await replaceWithFixed(msg.value, msg.useComma ?? false, msg.decimalPlaces ?? 0, msg.prefix ?? '', msg.suffix ?? '');
  } else if (msg.type === 'replace-numbers' && msg.minDigits !== undefined && msg.maxDigits !== undefined) {
    await replaceWithNumbers(msg.minDigits, msg.maxDigits, msg.useComma ?? false, msg.decimalPlaces ?? 0, msg.prefix ?? '', msg.suffix ?? '');
  }
};
