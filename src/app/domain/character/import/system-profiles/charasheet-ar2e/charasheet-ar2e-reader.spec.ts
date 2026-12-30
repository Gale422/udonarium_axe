import { CharasheetRecord } from '@axe/domain/character/import/charasheet-record';
import { recordByKeys } from '@axe/domain/character/import/record-by-keys';
import { AR2E_ABILITIES, type Ar2eCharacter } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { readCharasheetAr2eCharacter } from '@axe/domain/character/import/system-profiles/charasheet-ar2e/charasheet-ar2e-reader';
import { ar2eSkill } from '@axe/testing/ar2e/ar2e-character-fixtures';
import { baseCharasheet } from '@axe/testing/charasheet-ar2e/charasheet-ar2e-fixtures';
import { type SheetData } from '@axe/testing/sheet-import/sheet-changes';

/**
 * 架空のシートの値を置き換えて読み取る。
 * @param values 置き換える項目の値
 * @returns アリアンロッド2E のキャラクター
 */
function characterWith(values: SheetData = {}): Ar2eCharacter {
  return readCharasheetAr2eCharacter(new CharasheetRecord({ ...baseCharasheet(), ...values }));
}

describe('キャラクター保管所の読み取り（アリアンロッド2E の仕様書「取り込むシート」「キャラクターシートのゲームデータ」）', () => {
  it('シートの項目を、キャラクターの値に読む', () => {
    expect(characterWith()).toEqual({
      resources: { hp: '60', mp: '40', fate: '4', fateLimit: '' },
      abilities: {
        筋力: { base: '11', bonus: '1' },
        器用: { base: '12', bonus: '2' },
        敏捷: { base: '13', bonus: '3' },
        知力: { base: '14', bonus: '4' },
        感知: { base: '15', bonus: '5' },
        精神: { base: '16', bonus: '6' },
        幸運: { base: '17', bonus: '7' },
      },
      abilityChecks: recordByKeys(AR2E_ABILITIES, () => ({ dice: '', modifier: '' })),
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
        右手: { name: '試しの剣', type: '片手剣', attack: '71' },
        左手: { name: '試しの短剣', type: '短剣', attack: '74' },
      },
      handedness: '全部表示',
      clValues: { 攻撃力: [], 右手攻撃力: [], 左手攻撃力: [], 物理防御力: [], 魔法防御力: [] },
      skills: [
        ar2eSkill({ name: '試しの種族スキル' }),
        ar2eSkill({ name: '試しのクラススキル', level: '3' }),
        {
          name: '試しの術',
          source: 'アコライト',
          category: '',
          level: '1',
          timing: 'メジャー',
          check: '魔術判定',
          target: '単体',
          range: '20m',
          cost: '4',
          requirement: 'シーン1回',
          effect: '試しの魔法ダメージ',
        },
        ar2eSkill({}),
        ar2eSkill({ name: '試しの一般スキル', level: '2' }),
      ],
      belongings: {
        money: '1000',
        content: '',
        items: [
          { name: '試しの薬草', weight: '6', price: '10', notes: '試しの効果' },
          { name: '', weight: '', price: '', notes: '' },
        ],
      },
      geises: [],
      connections: [
        { name: '試しの友', relation: '友人', note: '' },
        { name: '', relation: '', note: '' },
      ],
      profile: {
        player: '',
        level: '5',
        race: 'エルダナーン',
        gender: '女',
        age: '18',
        mainClass: 'ウォーリア',
        supportClass: 'アコライト',
        titleClass: '',
        guild: '',
        note: '試しの容姿\r\n試しの経歴',
      },
      sheetUrl: 'https://charasheet.vampire-blood.net/1234567',
    });
  });
});

describe('装備の値（アリアンロッド2E の仕様書「キャラクター保管所の「CL」を含む装備の値」）', () => {
  it('「CL」を含む値だけを、つなぐ項目ごとに、右手、左手、頭、胴、補助、装身具、スキル、他の順に読む', () => {
    const rows = ['BIR', 'BIL', 'BIH', 'BIB', 'BIS', 'BIA', 'BSK', 'BOT'];
    const cells = rows.flatMap((row) => ['2', '4', '5'].map((column) => `${row}${column}`));
    const sheet = { ...Object.fromEntries(cells.map((cell) => [cell, `CL+${cell}`])), BIB2: 'cl×2', BIB4: '4' };
    expect(characterWith(sheet).clValues).toEqual({
      攻撃力: ['CL+BIR2', 'CL+BIL2', 'CL+BIH2', 'CL+BIS2', 'CL+BIA2', 'CL+BSK2', 'CL+BOT2'],
      右手攻撃力: ['CL+BIR2', 'CL+BIH2', 'CL+BIS2', 'CL+BIA2', 'CL+BSK2', 'CL+BOT2'],
      左手攻撃力: ['CL+BIL2', 'CL+BIH2', 'CL+BIS2', 'CL+BIA2', 'CL+BSK2', 'CL+BOT2'],
      物理防御力: ['CL+BIR4', 'CL+BIL4', 'CL+BIH4', 'CL+BIS4', 'CL+BIA4', 'CL+BSK4', 'CL+BOT4'],
      魔法防御力: ['CL+BIR5', 'CL+BIL5', 'CL+BIH5', 'CL+BIB5', 'CL+BIS5', 'CL+BIA5', 'CL+BSK5', 'CL+BOT5'],
    });
  });
});

describe('種族（アリアンロッド2E の仕様書「プロフィールのセクション」）', () => {
  it.each([
    ['0', ''],
    ['1', 'ヒューリン'],
    ['2', 'エルダナーン'],
    ['3', 'ネヴァーフ'],
    ['4', 'フィルボル'],
    ['5', 'ヴァーナ'],
    ['6', 'ドゥアン'],
    ['7', 'エクスマキナ'],
    ['8', 'ドラゴネット'],
    ['9', 'アーシアン'],
    ['10', ''],
  ])('選択の番号が「%s」なら「%s」', (SL_shuzoku, race) => {
    expect(characterWith({ SL_shuzoku, manual_shuzoku: '試しの種族' }).profile.race).toBe(race);
  });

  it('手書き入力のチェックがあれば、手で書いた種族', () => {
    const values = { shuzoku_manual_input: '1', manual_shuzoku: '試しの種族' };
    expect(characterWith(values).profile.race).toBe('試しの種族');
  });
});

describe('合計の仕方（アリアンロッド2E の仕様書「合計の仕方」）', () => {
  it.each([
    ['7', '全部表示'],
    ['0', '全部表示'],
    ['', '合計しない'],
  ])('命中の合計が「%s」なら「%s」', (BSUM1T, handedness) => {
    expect(characterWith({ BSUM1T }).handedness).toBe(handedness);
  });
});
