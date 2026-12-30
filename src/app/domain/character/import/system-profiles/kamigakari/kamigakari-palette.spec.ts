import { paletteTextOf } from '@axe/domain/character/import/palette-headings';
import type {
  KamigakariCharacter,
  KamigakariWeapon,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';
import { kamigakariGameDataOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-game-data';
import { kamigakariPaletteHeadingsOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-palette';
import {
  kamigakariCharacter,
  kamigakariTalent,
  kamigakariWeapon,
} from '@axe/testing/kamigakari/kamigakari-character-fixtures';

/**
 * 架空のキャラクターを変えて、パレットの見出しを作る。
 * @param changes 上書きする値
 * @returns パレットの見出し
 */
const headingsOf = (changes: Partial<KamigakariCharacter> = {}) => {
  const character = kamigakariCharacter(changes);
  return kamigakariPaletteHeadingsOf(character.talents, kamigakariGameDataOf(character));
};

/**
 * 架空のキャラクターを変えて、能動判定の見出しの行のうち、武器の名前のある行を取り出す。
 * @param changes 上書きする値
 * @returns 武器の名前のある行
 */
const attackLinesOf = (changes: Partial<KamigakariCharacter>) =>
  headingsOf(changes)
    .find((heading) => heading.name === '能動判定')!
    .lines.filter((line) => line.includes('≪'));

describe('神我狩の仕様書「チャットパレット」「判定の見出し」「受動判定の見出し」「能動判定の見出し」「リソース操作の見出し」「表の見出し」「バフ操作の見出し」', () => {
  it('見出しと行を、仕様書の順に作る', () => {
    expect(paletteTextOf(headingsOf())).toBe(`◆判定
{体力ダイス}D6+{体力}>=? 【体力】判定
{敏捷ダイス}D6+{敏捷}>=? 【敏捷】判定
{知性ダイス}D6+{知性}>=? 【知性】判定
{精神ダイス}D6+{精神}>=? 【精神】判定
{幸運ダイス}D6+{幸運}>=? 【幸運】判定

◆判定（目標値）
{体力ダイス}D6+{体力}>={目標値} 【体力】判定
{敏捷ダイス}D6+{敏捷}>={目標値} 【敏捷】判定
{知性ダイス}D6+{知性}>={目標値} 【知性】判定
{精神ダイス}D6+{精神}>={目標値} 【精神】判定
{幸運ダイス}D6+{幸運}>={目標値} 【幸運】判定

◆受動判定
{回避ダイス}D6+{回避}>? 【回避】判定
{抵抗ダイス}D6+{抵抗}>? 【抵抗】判定
{看破ダイス}D6+{看破}>? 【看破】判定
:生命力-(-{装甲})LZ 物理ダメージ適用
:生命力-(-{装甲})/2CLZ 物理ダメージ適用（半減1回）
:生命力-(-{結界})LZ 魔法ダメージ適用
:生命力-(-{結界})/2CLZ 魔法ダメージ適用（半減1回）
:生命力-(-{結界})/4CLZ 魔法ダメージ適用（半減2回）
:生命力-(-{結界})/8CLZ 魔法ダメージ適用（半減3回）

◆受動判定（目標値）
{回避ダイス}D6+{回避}>{目標値} 【回避】判定
{抵抗ダイス}D6+{抵抗}>{目標値} 【抵抗】判定
{看破ダイス}D6+{看破}>{目標値} 【看破】判定
:生命力-({目標値}-{装甲})LZ 物理ダメージ適用
:生命力-({目標値}-{装甲})/2CLZ 物理ダメージ適用（半減1回）
:生命力-({目標値}-{結界})LZ 魔法ダメージ適用
:生命力-({目標値}-{結界})/2CLZ 魔法ダメージ適用（半減1回）
:生命力-({目標値}-{結界})/4CLZ 魔法ダメージ適用（半減2回）
:生命力-({目標値}-{結界})/8CLZ 魔法ダメージ適用（半減3回）

◆能動判定
{命中ダイス}D6+{命中}>=? 【命中】判定
{発動ダイス}D6+{発動}>=? 【発動】判定
{命中ダイス}D6+{武器/試しの刀\\/改/命中値}>=? 命中判定≪試しの刀/改≫
{発動ダイス}D6+{武器/試しの杖/命中値}>=? 発動判定≪試しの杖≫
{命中ダイス}D6+{両手攻撃の命中値}>=? 命中判定≪試しの刀/改≫≪試しの杖≫
C(*+{物D}) 物理ダメージ
C(*+{魔D}) 魔法ダメージ
C(*+{武器/試しの刀\\/改/ダメージ値}) 物理ダメージ≪試しの刀/改≫
C(*+{武器/試しの杖/ダメージ値}) 魔法ダメージ≪試しの杖≫
C(*+{両手攻撃のダメージ値}) 物理ダメージ≪試しの刀/改≫≪試しの杖≫

◆リソース操作
4D6 dice: 霊力回復
:霊紋-D6 物理超越のコスト（上限3D）
:霊紋-2D6 :生命力={戦闘能力値/基本/生命燃焼時の生命力}LZ 生命燃焼
:霊紋-2D6 概念破壊のコスト
1D6 概念破壊の上昇ランク

◆特性とタレント
■【攻撃】
{特性とタレント/基本/試しの一撃}

■【常時】
{特性とタレント/基本/試しの守り\\/改}

◆表
ET 感情表
RT 霊紋消費の代償表

◆バフ操作
&!バフ名/項目/+/量/R数 値を動かすバフ
&バフ名/効果/R数 覚え書きのバフ
&バフ名- バフを外す
&*- バフをすべて外す

t&!バフ名/項目/+/量/R数 対象に値を動かすバフ
t&バフ名/効果/R数 対象に覚え書きのバフ
t&バフ名- 対象のバフを外す`);
  });
});

describe('神我狩の仕様書「攻撃に使う武器ごとの行」「武器と所持品の名前の番号」', () => {
  it.each(['肉弾', '肉弾/剣', '肉弾/槍', '肉弾/斧', '肉弾/槌', '射撃', '射撃/※'])(
    'カテゴリが%sの武器の行は、命中判定と物理ダメージ',
    (category) => {
      expect(attackLinesOf({ weapons: [kamigakariWeapon({ category })] })).toEqual([
        '{命中ダイス}D6+{武器/試しの刀/命中値}>=? 命中判定≪試しの刀≫',
        'C(*+{武器/試しの刀/ダメージ値}) 物理ダメージ≪試しの刀≫',
      ]);
    }
  );

  it.each<[Partial<KamigakariWeapon>, string[]]>([
    [{ equipped: false }, []],
    [{ category: '' }, []],
    [{ category: '盾' }, []],
    [{ accuracy: '' }, ['C(*+{武器/試しの刀/ダメージ値}) 物理ダメージ≪試しの刀≫']],
    [{ damage: '' }, ['{命中ダイス}D6+{武器/試しの刀/命中値}>=? 命中判定≪試しの刀≫']],
  ])('%j の武器の行は %j', (weapon, lines) => {
    expect(attackLinesOf({ weapons: [kamigakariWeapon(weapon)] })).toEqual(lines);
  });

  it('同じ名前の武器の行は、番号を付けた名前で作る', () => {
    const weapons = [kamigakariWeapon(), kamigakariWeapon()];
    expect(attackLinesOf({ weapons, dualAttack: { accuracy: '', damage: '' } })).toEqual([
      '{命中ダイス}D6+{武器/試しの刀/命中値}>=? 命中判定≪試しの刀≫',
      '{命中ダイス}D6+{武器/試しの刀(2)/命中値}>=? 命中判定≪試しの刀(2)≫',
      'C(*+{武器/試しの刀/ダメージ値}) 物理ダメージ≪試しの刀≫',
      'C(*+{武器/試しの刀(2)/ダメージ値}) 物理ダメージ≪試しの刀(2)≫',
    ]);
  });
});

describe('神我狩の仕様書「両手攻撃の行」', () => {
  const shield = kamigakariWeapon({ name: '盾', category: '盾' });
  const staff = kamigakariWeapon({ name: '杖', category: '魔法' });
  const accuracyLine = '{発動ダイス}D6+{両手攻撃の命中値}>=? 発動判定≪杖≫≪刀≫';
  const damageLine = 'C(*+{両手攻撃のダメージ値}) 魔法ダメージ≪杖≫≪刀≫';

  it.each([
    ['22', '23', [accuracyLine, damageLine]],
    ['', '23', [damageLine]],
    ['22', '', [accuracyLine]],
  ])(
    '最初と最後の攻撃に使う武器の名前を並べ、最初の武器のカテゴリで決める（命中値「%s」、ダメージ値「%s」）',
    (accuracy, damage, lines) => {
      const weapons = [shield, staff, kamigakariWeapon({ name: '槍' }), kamigakariWeapon({ name: '刀' }), shield];
      const attackLines = attackLinesOf({ weapons, dualAttack: { accuracy, damage } });
      expect(attackLines.filter((line) => line.includes('{両手攻撃'))).toEqual(lines);
    }
  );

  it('攻撃に使う武器が 1 つなら作らない', () => {
    expect(attackLinesOf({ weapons: [staff, shield] }).filter((line) => line.includes('{両手攻撃'))).toEqual([]);
  });
});

describe('神我狩の仕様書「特性とタレントの見出し」', () => {
  it('タイミングの小見出しを仕様書の順に並べ、どれとも同じでないタイミングは「その他」に入れる', () => {
    const timings = ['', '常時', '特殊', '終了', '防御', '判定直前', '攻撃', '準備', '開始', '開始'];
    const talents = timings.map((timing, index) => kamigakariTalent({ name: `技${index}`, timing }));
    expect(headingsOf({ talents }).find((heading) => heading.name === '特性とタレント')?.subheadings).toEqual([
      { name: '【開始】', lines: ['{特性とタレント/基本/技8}', '{特性とタレント/基本/技9}'] },
      { name: '【準備】', lines: ['{特性とタレント/基本/技7}'] },
      { name: '【攻撃】', lines: ['{特性とタレント/基本/技6}'] },
      { name: '【防御】', lines: ['{特性とタレント/基本/技4}'] },
      { name: '【終了】', lines: ['{特性とタレント/基本/技3}'] },
      { name: '【特殊】', lines: ['{特性とタレント/基本/技2}'] },
      { name: '【常時】', lines: ['{特性とタレント/基本/技1}'] },
      { name: '【その他】', lines: ['{特性とタレント/基本/技0}', '{特性とタレント/基本/技5}'] },
    ]);
  });

  it('特性とタレントがなければ、見出しを作らない', () => {
    expect(headingsOf({ talents: [] }).map((heading) => heading.name)).not.toContain('特性とタレント');
  });
});
