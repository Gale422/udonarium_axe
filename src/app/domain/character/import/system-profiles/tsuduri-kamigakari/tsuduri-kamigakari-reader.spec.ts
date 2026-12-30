import type { KamigakariCharacter } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import { readTsuduriKamigakariCharacter } from '@axe/domain/character/import/system-profiles/tsuduri-kamigakari/tsuduri-kamigakari-reader';
import { TsuduriRecord } from '@axe/domain/character/import/tsuduri-record';
import {
  type NumberedRow,
  type SheetChange,
  withNumberedRows,
  withValues,
} from '@axe/testing/sheet-import/sheet-changes';
import { TSUDURI_SHEET_URL, tsuduriKamigakariSheet } from '@axe/testing/tsuduri-kamigakari/tsuduri-kamigakari-fixtures';

/**
 * 架空のシートを変えて読み取る。
 * @param changes シートのデータを変える関数
 * @returns 神我狩のキャラクター
 */
const read = (...changes: SheetChange[]): KamigakariCharacter =>
  readTsuduriKamigakariCharacter(new TsuduriRecord(tsuduriKamigakariSheet(...changes)));

/**
 * 武器と盾の表を、渡した行だけにして読み取る。
 * @param rows 武器と盾の表の行
 * @returns 神我狩のキャラクター
 */
const readWithArms = (...rows: NumberedRow[]): KamigakariCharacter => read(withNumberedRows('handItems', rows));

describe('つづりの神我狩のシートの読み取り（神我狩の仕様書「キャラクターシートのゲームデータ」）', () => {
  it('シートの値を全部読む。感情の表の行だけを感情に数え、タレントは枠の順に並べ、表は名前の空の行も読む', () => {
    const blankTalent = { timing: '', range: '', target: '', cost: '', limit: '', effect: '', source: '' };
    expect(read()).toEqual({
      life: '59',
      initiative: '58',
      movement: '72',
      fullMovement: '73',
      armor: '60',
      barrier: '61',
      abilities: {
        体力: { base: '11', dice: '2', value: '21' },
        敏捷: { base: '12', dice: '3', value: '22' },
        知性: { base: '13', dice: '4', value: '-4' },
        精神: { base: '14', dice: '5', value: '24' },
        幸運: { base: '15', dice: '6', value: '25' },
      },
      battleChecks: {
        命中: { dice: '7', value: '31' },
        回避: { dice: '8', value: '52' },
        発動: { dice: '9', value: '33' },
        抵抗: { dice: '10', value: '54' },
        看破: { dice: '1', value: '55' },
      },
      physicalDamage: '36',
      magicalDamage: '37',
      dualAttack: { accuracy: '', damage: '' },
      weapons: [
        {
          name: '試しの剣',
          equipped: true,
          grip: '両手',
          category: '肉弾/剣',
          range: '近接',
          target: '単体',
          resist: '',
          accuracy: '81',
          damage: '82',
          notes: '剣の備考 追加の一 効果の一 追加の二',
        },
        {
          name: '',
          equipped: false,
          grip: '片手',
          category: '盾',
          range: '',
          target: '',
          resist: '',
          accuracy: '',
          damage: '',
          notes: '',
        },
      ],
      talents: [
        {
          name: '試しの技',
          timing: '開始',
          range: '使用者',
          target: '1体',
          cost: '偶 → 奇 → 1 代替 ゾロ目 代替 6 消費済み 2個 消費済み 3個',
          limit: '1/T',
          effect: '技の効果',
          source: '種族',
        },
        { name: '試しの構え', ...blankTalent },
        { name: '試しの奥義', ...blankTalent },
      ],
      items: [{ name: '試しの薬', count: '3', notes: '薬の効果' }],
      connections: [
        { name: '試しの相手', relation: '友情', countsAsEmotion: true },
        { name: '', relation: '', countsAsEmotion: true },
        { name: '試しの友', relation: '同居人', countsAsEmotion: false },
      ],
      profile: {
        level: '2',
        species: '試しの種族',
        speciesType: '戦士',
        mainTitle: '試しのメイン称号',
        mainTitleType: 'A',
        subTitle: '試しのサブ称号',
        subTitleType: 'B',
        surfaceJob: '試しの職業',
        organization: '試しの組織',
        sex: '不明',
        age: '17',
        origin: '試しの経緯',
        markPosition: '右手',
        markShape: '炎',
        purpose: '試しの目的',
        money: '5000',
        memo: '試しのメモ',
        sheetUrl: TSUDURI_SHEET_URL,
      },
    });
  });

  it('所持金を自動で計算しないシートは、書かれた所持金を読む', () => {
    expect(read(withValues({ moneyAuto: undefined })).profile.money).toBe('1234');
  });
});

describe('総計に使う武器と両手攻撃の値（神我狩の仕様書「戦闘能力値のセクション」）', () => {
  it.each([
    [['肉弾武器', '肉弾武器'], '51', '56'],
    [['射撃武器', '射撃武器', '射撃武器'], '51', '56'],
    [['魔法武器', '魔法武器'], '53', '57'],
    [['肉弾武器'], '', ''],
    [['肉弾武器', '魔法武器'], '', ''],
  ])('総計に使う武器の種別が %j なら、命中値は「%s」、ダメージ値は「%s」', (kinds, accuracy, damage) => {
    const used = kinds.map((Kind) => ({ Kind, UsedInTotals: '1' }));
    expect(readWithArms({ Kind: '魔法武器' }, ...used).dualAttack).toEqual({ accuracy, damage });
  });
});

describe('武器の種別と用法（神我狩の仕様書「武器のセクション」）', () => {
  it.each([
    [{ Kind: '肉弾武器', Shape: '剣' }, '肉弾/剣'],
    [{ Kind: '肉弾武器', Shape: '槍' }, '肉弾/槍'],
    [{ Kind: '肉弾武器', Shape: '斧' }, '肉弾/斧'],
    [{ Kind: '肉弾武器', Shape: '鎚' }, '肉弾/槌'],
    [{ Kind: '肉弾武器', Shape: '爪', Marked: '1' }, '肉弾'],
    [{ Kind: '射撃武器', Shape: '剣' }, '射撃'],
    [{ Kind: '射撃武器', Marked: '1' }, '射撃/※'],
    [{ Kind: '魔法武器', Shape: '剣', Marked: '1' }, '魔法'],
    [{ Kind: '盾' }, '盾'],
    [{}, ''],
  ])('%j の武器のカテゴリは「%s」', (row, category) => {
    expect(readWithArms(row).weapons[0].category).toBe(category);
  });

  it.each([
    ['肉弾武器', ['近接', '1体', '', '両手']],
    ['射撃武器', ['近接', '1体', '', '両手']],
    ['魔法武器', ['近接', '1体', '半減', '両手']],
    ['盾', ['', '', '', '片手']],
  ])('全部の欄に値が残った両片手の%sは、今の種別の欄だけを読んで %j', (Kind, values) => {
    const row = { Kind, Usage: '両片手', Range: '近接', Target: '1体', Resist: '半減', HeldInBothHands: '1' };
    const { range, target, resist, grip } = readWithArms(row).weapons[0];
    expect([range, target, resist, grip]).toEqual(values);
  });

  it.each([
    [{ Usage: '両片手' }, '片手'],
    [{ Usage: '片手', HeldInBothHands: '1' }, '片手'],
  ])('%j の肉弾武器の用法は「%s」', (row, grip) => {
    expect(readWithArms({ Kind: '肉弾武器', ...row }).weapons[0].grip).toBe(grip);
  });
});
