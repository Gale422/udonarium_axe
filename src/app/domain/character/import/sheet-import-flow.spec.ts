// シートの取り込みの流れの単体テスト。
// サイトの記録をゲームの読み手と組み立てと出し方に順に通して取り込みの中間の形にする処理を、架空のゲームで確かめる。
import { ImportedCharacter } from '@axe/domain/character/import/imported-character';
import { importedCharacterThroughFlow } from '@axe/domain/character/import/sheet-import-flow';
import { FICTIONAL_SITE_GAME, fictionalSheet } from '@axe/testing/sheet-import/fictional-sheet-import';
import { SheetData, withValues } from '@axe/testing/sheet-import/sheet-changes';

/**
 * 架空のゲームのシートを、取ってきたアドレスなしで流れに通して取り込みの中間の形にする。
 *
 * @param sheet 架空のゲームのシートのデータ
 * @returns 取り込みの中間の形
 */
const importedOf = (sheet: SheetData): ImportedCharacter =>
  importedCharacterThroughFlow(
    FICTIONAL_SITE_GAME.sourceFormat,
    FICTIONAL_SITE_GAME.recordOf(sheet, undefined),
    FICTIONAL_SITE_GAME.read,
    FICTIONAL_SITE_GAME.build
  );

/**
 * 中間の形のセクション「能力」のグループ「基本」から項目の値を読む。
 *
 * @param imported 取り込みの中間の形
 * @param label 項目の名前
 * @returns 項目の値。項目がなければ undefined
 */
const abilityValueOf = (imported: ImportedCharacter, label: string) => {
  const ability = imported.sections.find((section) => section.label === '能力');
  return ability?.groups[0].fields.find((field) => field.label === label)?.value;
};

/**
 * 架空のゲームのシートの 1 つの項目の値を置き換えて流れに通す。
 * 中間の形のセクション「能力」のグループ「基本」からその項目の値を読む。
 *
 * @param label 項目の名前
 * @param sheetValue 項目のシートの値
 * @returns 中間の形の項目の値。項目がなければ undefined
 */
const abilityValueThroughFlowOf = (label: string, sheetValue: string) =>
  abilityValueOf(importedOf(fictionalSheet(withValues({ [label]: sheetValue }))), label);

describe('シートの取り込みの流れ（共通の仕様書「シートの取り込みの仕様書」）', () => {
  it.each<{ expected: string; params: [string, string] }>([
    { expected: 'Az', params: ['メモ', 'Ａｚ'] },
    { expected: '12', params: ['メモ', '１２'] },
  ])('項目とシートの値 $params を流れに通すと値は $expected（代表的な値）', ({ expected, params }) => {
    const actual = abilityValueThroughFlowOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: string; params: [string, string] }>([
    // アックスが半角に読み替える全角の文字の最初の文字
    { expected: '!', params: ['メモ', '！'] },
    // アックスが半角に読み替える全角の文字の最後の文字
    { expected: '~', params: ['メモ', '～'] },
  ])('項目とシートの値 $params を流れに通すと値は $expected（境界値）', ({ expected, params }) => {
    const actual = abilityValueThroughFlowOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: string; params: [string, string] }>([
    // 全角の数字だけの値は半角にしてから数かを見るので数になる
    { expected: '12', params: ['体力', '１２'] },
  ])('項目とシートの値 $params を流れに通すと値は $expected（間違えやすいケース）', ({ expected, params }) => {
    const actual = abilityValueThroughFlowOf(...params);
    expect(actual).toBe(expected);
  });

  it.each<{ expected: string; params: [string, string] }>([
    // 「アックスが半角に読み替える全角の文字」を全角の空白で破る
    { expected: '　', params: ['メモ', '　'] },
    // 「アックスが半角に読み替える全角の文字」を最後の文字「～」のすぐ後ろの文字で破る
    { expected: '｟', params: ['メモ', '｟'] },
    // 「アックスが半角に読み替える全角の文字」を全角のかなで破る
    { expected: 'ア', params: ['メモ', 'ア'] },
    // 「数値の項目の値は 10 進の数」を半角にしても残る数字でない字で破る
    { expected: '10', params: ['体力', '１２点'] },
  ])('定義の外の項目とシートの値 $params を流れに通すと値は $expected（エラーケース）', ({ expected, params }) => {
    const actual = abilityValueThroughFlowOf(...params);
    expect(actual).toBe(expected);
  });

  it('パレットの見出しと行に入るシートの名前も全角の文字を半角にした値で作る', () => {
    const sheet = fictionalSheet(withValues({ 技1: 'Ａ突き', 技1タイミング: '開始１' }));
    const lines = importedOf(sheet).commands.split('\n');
    expect(lines).toContain('//--- 【開始1】');
    expect(lines).toContain('2D6+{体力} ≪A突き≫');
  });

  it('組み立ての結果を出し方に通す（ダイスボットとセクションの名前とパレットの文）', () => {
    const imported = importedOf(fictionalSheet());
    expect([imported.sourceFormat, imported.dicebot]).toEqual(['appspot', 'DiceBot']);
    expect(imported.sections.map((section) => section.label)).toEqual(['能力', 'プロフィール']);
    expect(imported.commands).toBe(
      [
        '//--- 判定',
        '2D6+{体力}',
        '',
        '//--- 技',
        '//--- 【開始】',
        '2D6+{体力} ≪試しの構え≫',
        '',
        '//--- 【終了】',
        '2D6+{体力} ≪試しの突き≫',
        '',
        '//--- 変数',
        '//体力=10',
      ].join('\n')
    );
  });
});

describe('取り込む値にしない基本の項目（共通の仕様書「取り込んだコマの基本の項目」）', () => {
  it('名前と発言の色は半角にせずにシートの値のまま渡す', () => {
    const imported = importedOf(fictionalSheet(withValues({ 名前: ' Ｔａｒｏ ', 色: '＃１２３' })));
    expect([imported.name, imported.color]).toEqual([' Ｔａｒｏ ', '＃１２３']);
  });
});
