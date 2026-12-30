/** アックスの記法。値で中身が変わる参照と、パレットの行に書く名前の形を作る */
import { paletteWords } from '@axe/domain/character/import/imported-character';
import { TARGET_NUMBER_REFERENCE } from '@axe/domain/chat/target-number';
import { DataElement } from '@axe/domain/data/data-element';

/** 送るときに、チャットから取った目標値に置き換わる参照 */
export const TARGET_NUMBER = `{${TARGET_NUMBER_REFERENCE}}`;

/**
 * パスで書く参照 `{セクション/グループ/項目}` を作る。
 * @param names 外側から順に並べた、セクションとグループと項目の名前
 * @returns 参照
 */
export function pathReferenceTo(...names: readonly string[]): string {
  return `{${DataElement.joinReferencePath(names)}}`;
}

/**
 * バフの書き方の例の行を作る。
 * @param removeAllLines 自分のバフをまとめて外す行
 * @returns パレットに並べる行
 */
export function buffExampleLinesOf(removeAllLines: readonly string[]): string[] {
  return [
    '&!バフ名/項目/+/量/R数 値を動かすバフ',
    '&バフ名/効果/R数 覚え書きのバフ',
    '&バフ名- バフを外す',
    ...removeAllLines,
    '',
    't&!バフ名/項目/+/量/R数 対象に値を動かすバフ',
    't&バフ名/効果/R数 対象に覚え書きのバフ',
    't&バフ名- 対象のバフを外す',
  ];
}

/**
 * 名前を、アックスの取り込みがパレットの行に書く形に直し、`≪≫` で囲む。
 * @param name 名前
 * @returns `≪名前≫`
 */
export function markedName(name: string): string {
  // 《》で囲むと同じ名前の演出がアックスで出るので、≪≫ を使う
  return `≪${paletteWords(name)}≫`;
}
