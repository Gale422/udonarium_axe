import type { Ar2eCharacter } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { readYtsheetAr2eCharacter } from '@axe/domain/character/import/system-profiles/ytsheet-ar2e/ytsheet-ar2e-reader';
import { YtsheetRecord } from '@axe/domain/character/import/ytsheet-record';
import { ar2eSkill } from '@axe/testing/ar2e/ar2e-character-fixtures';
import { type SheetChange, sheetFrom, withNumberedRows, withValues } from '@axe/testing/sheet-import/sheet-changes';
import { baseSheet } from '@axe/testing/ytsheet-ar2e/ytsheet-ar2e-fixtures';

/**
 * 架空のシートの一部を変えて読み取る。
 * @param changes シートのデータを変える関数
 * @returns アリアンロッド2E のキャラクター
 */
function characterWith(...changes: SheetChange[]): Ar2eCharacter {
  return readYtsheetAr2eCharacter(new YtsheetRecord(sheetFrom(baseSheet(), ...changes)));
}

describe('ゆとシートの読み取り（アリアンロッド2E の仕様書「取り込むシート」「キャラクターシートのゲームデータ」）', () => {
  it('シートの項目を、キャラクターの値に読む', () => {
    expect(characterWith()).toEqual({
      resources: { hp: '60', mp: '40', fate: '4', fateLimit: '3' },
      abilities: {
        筋力: { base: '11', bonus: '1' },
        器用: { base: '12', bonus: '2' },
        敏捷: { base: '13', bonus: '3' },
        知力: { base: '14', bonus: '4' },
        感知: { base: '15', bonus: '5' },
        精神: { base: '16', bonus: '6' },
        幸運: { base: '17', bonus: '7' },
      },
      abilityChecks: {
        筋力: { dice: '2', modifier: '21' },
        器用: { dice: '3', modifier: '22' },
        敏捷: { dice: '4', modifier: '23' },
        知力: { dice: '5', modifier: '24' },
        感知: { dice: '6', modifier: '25' },
        精神: { dice: '7', modifier: '26' },
        幸運: { dice: '8', modifier: '27' },
      },
      specialChecks: {
        トラップ探知: { dice: '2', modifier: '31' },
        トラップ解除: { dice: '3', modifier: '32' },
        危険感知: { dice: '4', modifier: '33' },
        エネミー識別: { dice: '5', modifier: '34' },
        アイテム鑑定: { dice: '6', modifier: '35' },
        魔術判定: { dice: '7', modifier: '36' },
        呪歌判定: { dice: '8', modifier: '37' },
        錬金術判定: { dice: '9', modifier: '38' },
      },
      battle: {
        accuracy: { dice: '2', total: '51', right: '52', left: '53' },
        attack: { dice: '3', total: '54', right: '55', left: '56' },
        evasion: { dice: '4', modifier: '57' },
        physicalDefense: '58',
        magicalDefense: '59',
        initiative: '61',
        movement: '62',
      },
      hands: {
        右手: { name: '試しの剣', type: '片手剣', attack: '9' },
        左手: { name: '試しの短剣', type: '短剣', attack: '8' },
      },
      handedness: '命中のみ合計',
      clValues: { 攻撃力: [], 右手攻撃力: [], 左手攻撃力: [], 物理防御力: [], 魔法防御力: [] },
      skills: [
        {
          name: '試しの術',
          source: '一般',
          category: '魔術',
          level: '1',
          timing: 'メジャー',
          check: '魔術判定',
          target: '単体',
          range: '20m',
          cost: '4',
          requirement: 'シーン1回',
          effect: '試しの魔法ダメージ',
        },
        ar2eSkill({ effect: '名前のない行' }),
      ],
      belongings: { money: '1000', content: '試しの薬草\n試しのロープ', items: [] },
      geises: [
        { name: '試しの誓い', growth: '6', note: '試しの束縛' },
        { name: '', growth: '', note: '名前のない行' },
      ],
      connections: [
        { name: '試しの友', relation: '友人', note: '試しの備考' },
        { name: '', relation: '', note: '名前のない行' },
      ],
      profile: {
        player: '架空のPL',
        level: '5',
        race: 'ヒューリン',
        gender: '女',
        age: '18',
        mainClass: 'ウォーリア',
        supportClass: 'アコライト',
        titleClass: '試しの称号',
        guild: '試しのギルド',
        note: '試しの容姿\n試しの経歴',
      },
      sheetUrl: 'https://yutorize.work/ytsheet/ar2e/?id=testsheet',
    });
  });

  it('古いシートの、行の数の項目の名前でも表を読む', () => {
    const { skills, geises, connections } = characterWith(
      withValues({ skillNum: undefined, geisNum: undefined, connectionNum: undefined }),
      withValues({ skillsNum: '1', geisesNum: '1', connectionsNum: '1' })
    );
    expect([skills, geises, connections].map((rows) => rows.map((row) => row.name))).toEqual([
      ['試しの術'],
      ['試しの誓い'],
      ['試しの友'],
    ]);
  });

  it('自由に書いた種族を読む（アリアンロッド2E の仕様書「プロフィールのセクション」）', () => {
    expect(characterWith(withValues({ race: 'free', raceFree: '試しの種族' })).profile.race).toBe('試しの種族');
  });
});

describe('スキルの取得元（アリアンロッド2E の仕様書「スキルのセクション」）', () => {
  it.each([
    ['general', '一般'],
    ['race', '種族'],
    ['style', '流派'],
    ['faith', '天恵'],
    ['geis', '誓約'],
    ['add', '他スキル'],
    ['power', 'パワー(共通)'],
    ['another', '異才'],
    ['ウォーリア', 'ウォーリア'],
  ])('取得元の「%s」は「%s」', (type, source) => {
    expect(characterWith(withNumberedRows('skill', [{ Type: type }])).skills[0].source).toBe(source);
  });
});

describe('合計の仕方（アリアンロッド2E の仕様書「合計の仕方」）', () => {
  it.each([
    ['1', '5', '合計しない'],
    ['2', '5', '両手を合計'],
    ['3', '5', '命中のみ合計'],
    ['4', '5', '全部表示'],
    ['', '5', '合計しない'],
    ['5', '5', '合計しない'],
    ['4', '0', '全部表示'],
    ['4', '', '両手を合計'],
  ])('設定が「%s」で右手の命中が「%s」なら「%s」', (handedness, battleTotalAccR, expected) => {
    expect(characterWith(withValues({ handedness, battleTotalAccR })).handedness).toBe(expected);
  });
});
