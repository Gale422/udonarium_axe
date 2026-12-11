/**
 * アックスの書き方。
 *
 * アックスが読む書き方。参照、リソース操作とバフの操作、パレットの見出しと小見出しと変数の行、計算の欄の式の形と、
 * バフの書き方の例の行を作る。ゲームのルールは持たない。
 */
import { paletteWords } from '@axe/domain/character/import/imported-character';
import { TARGET_NUMBER_REFERENCE } from '@axe/domain/chat/target-number';

/**
 * 名前だけの参照 `{名前}` を作る。
 *
 * @param name 参照で読める名前
 * @returns 参照の文字
 */
export function referenceTo(name: string): string {
  return `{${name}}`;
}

/**
 * 見出しをたどる参照 `{見出し/中の見出し/項目}` を作る。名前の中の `\` は `\\`、`/` は `\/` にする。
 *
 * @param names 参照で読める名前の並び（外側の見出しから順に）
 * @returns 参照の文字
 */
export function pathReferenceTo(names: readonly string[]): string {
  return referenceTo(pathOf(names));
}

/**
 * 見出しをたどる、リソースの最大値の参照 `{見出し/中の見出し/項目^}` を作る。
 *
 * @param names 参照で読める名前の並び（外側の見出しから順に）
 * @returns 参照の文字
 */
export function maxPathReferenceTo(names: readonly string[]): string {
  return referenceTo(`${pathOf(names)}^`);
}

/**
 * 見出しをたどる参照の中身を作る。名前の中の `\` と `/` を逃がして、`/` でつなぐ。
 *
 * @param names 参照で読める名前の並び（外側の見出しから順に）
 * @returns 参照の中身（`{}` の中の文字）
 */
function pathOf(names: readonly string[]): string {
  return names.map((name) => name.replace(/\\/g, '\\\\').replace(/\//g, '\\/')).join('/');
}

/**
 * パレットの変数の行 `//名前=値` を作る。
 *
 * @param name 変数の名前。空白、`=`、`{` `}` を含まない名前
 * @param value 変数の値。参照を含んでよい
 * @returns パレットの変数の行
 */
export function paletteVariableLine(name: string, value: string): string {
  return `//${name}=${value}`;
}

/**
 * 計算の欄の式で、名前の欄の値が境以下なら 1、境を超えれば 0 を出す式 `min(1,max(0,境+1-名前))` を作る。
 * 欄の値が整数のときに、この 2 つの値になる。
 *
 * @param name 欄の名前。英数字・かな・漢字・全角の字だけの名前（計算の欄の式で、角括弧なしで読める名前）
 * @param limit 境の整数
 * @returns 計算の欄の式
 */
export function atOrBelowFormula(name: string, limit: number): string {
  // 計算の欄の式には比べる式がないので、境の 1 つ上から引いた差を、0 と 1 の間に収めて表す
  return `min(1,max(0,${limit + 1}-${name}))`;
}

/** 送るときに、チャットから取った目標値に置き換わる参照 `{目標値}` */
export const TARGET_NUMBER = referenceTo(TARGET_NUMBER_REFERENCE);

/**
 * パレットの見出しの行 `//--- 見出し` を作る。
 *
 * @param title 見出し
 * @returns 見出しの行
 */
export function paletteHeadingLine(title: string): string {
  return `//--- ${title}`;
}

/**
 * パレットの小見出しの行 `■小見出し` を作る。
 *
 * @param title 小見出し。`■` と空白のほかの字を含む名前
 * @returns 小見出しの行
 */
export function paletteSubheadingLine(title: string): string {
  return `■${title}`;
}

/**
 * 印を付けないリソース操作 `:名前変化` を作る。値は項目の下限と最大値の設定のとおりに止まる。
 *
 * @param name 操作するリソースの、参照で読める名前
 * @param change 変化の式（例: `-4`、`+2D6`、`={HP^}`）
 * @returns リソース操作
 */
export function resourceCommand(name: string, change: string): string {
  return `:${name}${change}`;
}

/**
 * 0 と最大値の範囲に収め、演算と逆向きには動かさないリソース操作 `:名前変化LZ` を作る。
 * 値は項目の下限の設定がなくても 0 で止まる。
 *
 * @param name 操作するリソースの、参照で読める名前
 * @param change 変化の式（例: `-4`、`+2D6`、`={HP^}`）
 * @returns リソース操作
 */
export function clampedResourceCommand(name: string, change: string): string {
  // `L` は 0 と最大値の範囲に収め、`Z` は演算と逆向きの変化を止める（ダメージより防御が大きいときに回復させない）
  return `${resourceCommand(name, change)}LZ`;
}

/**
 * 名前を、アックスの取り込みがパレットの行に書く名前の形にして、`≪名前≫` で囲む。
 *
 * @param name 名前
 * @returns パレットの 1 行に書ける、囲んだ名前
 */
export function markedName(name: string): string {
  // 《》で囲むと、同じ名前の演出がアックスで出るので、演出の印とぶつからない ≪≫ を使う
  return `≪${paletteWords(name)}≫`;
}

/** アックスのバフの、残りが減って消えるタイミング */
export type AxeBuffTiming = 'ラウンド終了' | '手番開始' | '手番終了';

/**
 * アックスのバフの、消えるタイミングと残りの数。`lasting` は消えないこと（行には `none` と書く）。
 */
export type AxeBuffEnding = { readonly rounds: number; readonly timing: AxeBuffTiming } | 'lasting';

/**
 * 効果を空にした、デバフの区分のバフを付ける行 `&名前//残り/タイミング/デバフ` を作る。
 *
 * @param name バフの名前
 * @param ending 消えるタイミングと残りの数
 * @returns バフを付ける行
 */
export function debuffCommand(name: string, ending: AxeBuffEnding): string {
  const rest = ending === 'lasting' ? 'none' : `${ending.rounds}/${ending.timing}`;
  // デバフの区分を書くのは、`&*デバフ-` で外せるようにするため
  return `&${name}//${rest}/デバフ`;
}

/**
 * 指定したタイミングごとにリソースを動かす、消えないデバフを付ける行
 * `&!名前/:リソース/+/0~量/none/発生:タイミング/デバフ` を作る。
 *
 * @param name バフの名前
 * @param resource 動かすリソースの、参照で読める名前
 * @param amount タイミングごとに動かす量の式（例: `-(n*5)`）
 * @param tick 量を動かすタイミング
 * @returns バフを付ける行
 */
export function damageOverTimeDebuffCommand(
  name: string,
  resource: string,
  amount: string,
  tick: AxeBuffTiming
): string {
  // `:` を付けたリソースは、バフが外れても戻さない。`0~量` は、付けたときは動かさず、タイミングごとに量だけ動かす
  return `&!${name}/:${resource}/+/0~${amount}/none/発生:${tick}/デバフ`;
}

/**
 * バフを外す行 `&名前-` を作る。
 *
 * @param name バフの名前
 * @returns バフを外す行
 */
export function removeBuffCommand(name: string): string {
  return `&${name}-`;
}

/**
 * アックスのバフの書き方の例の行を作る。自分にバフを付けて外す例の行、指定したまとめて外す行、空の行、
 * 対象にバフを付けて外す例の行を、この順に並べる。
 *
 * @param removeAllLines まとめて外す行の並び（説明を付けた行）
 * @returns バフの書き方の例の行
 */
export function buffExampleLinesWith(removeAllLines: readonly string[]): string[] {
  return [
    '&!バフ名/項目/+/量/R数 値を動かすバフ',
    '&バフ名/効果/R数 覚え書きのバフ',
    `${removeBuffCommand('バフ名')} バフを外す`,
    ...removeAllLines,
    '',
    't&!バフ名/項目/+/量/R数 対象に値を動かすバフ',
    't&バフ名/効果/R数 対象に覚え書きのバフ',
    `t${removeBuffCommand('バフ名')} 対象のバフを外す`,
  ];
}

/** バフをすべて外す行 `&*-` をまとめて外す行にした、アックスのバフの書き方の例の行 */
export const BUFF_EXAMPLE_LINES: readonly string[] = buffExampleLinesWith([
  `${removeBuffCommand('*')} バフをすべて外す`,
]);
