/** アリアンロッド2E のゲームデータの作り方 */
import { isDecimalNumber } from '@axe/domain/character/import/decimal-number';
import type { NamedGroup } from '@axe/domain/character/import/grouped-by-name';
import { enclosed, filledTextOf, labeled } from '@axe/domain/character/import/sheet-import-filled-text';
import {
  basicSectionOf,
  type PieceFieldSettings,
  type PieceSection,
  type PieceValueField,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  noteField,
  numberField,
  resourceField,
  textField,
} from '@axe/domain/character/import/sheet-import-piece-field';
import {
  AR2E_ABILITIES,
  AR2E_SPECIAL_CHECKS,
  type Ar2eAbility,
  type Ar2eCharacter,
  type Ar2eCheckScore,
  type Ar2eSkill,
  type Ar2eSpecialCheck,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';

/** 特殊な判定の、元の能力値 */
const SPECIAL_CHECK_ABILITIES: Readonly<Record<Ar2eSpecialCheck, Ar2eAbility>> = {
  トラップ探知: '感知',
  トラップ解除: '器用',
  危険感知: '感知',
  エネミー識別: '知力',
  アイテム鑑定: '知力',
  魔術判定: '知力',
  呪歌判定: '精神',
  錬金術判定: '器用',
};

/**
 * アリアンロッド2E のゲームデータを作る。
 * @param character アリアンロッド2E のキャラクター
 * @param skillsByTiming タイミングの見出しの名前ごとに分けたスキル
 * @returns 並べる順のセクション
 */
export function ar2eGameDataOf(
  character: Ar2eCharacter,
  skillsByTiming: readonly NamedGroup<Ar2eSkill>[]
): PieceSection[] {
  const { resources, abilities, abilityChecks, specialChecks, battle, clValues, belongings, profile } = character;
  const { accuracy, attack, evasion } = battle;
  return [
    basicSectionOf(
      'リソース',
      [
        resourceField('HP', resources.hp, resources.hp, { minBase: 0, changeEffect: true }),
        resourceField('MP', resources.mp, resources.mp, { minBase: 0, changeEffect: true }),
        resourceField('フェイト', resources.fate, resources.fate, { minBase: 0 }),
        textField('フェイト使用上限', resources.fateLimit, '{幸運}'),
        numberField('行動値', battle.initiative),
        numberField('移動力', battle.movement, { unit: 'm', min: 0 }),
        clJoinedField('物理防御力', battle.physicalDefense, clValues.物理防御力, { min: 0 }),
        clJoinedField('魔法防御力', battle.magicalDefense, clValues.魔法防御力, { min: 0 }),
      ],
      true
    ),
    basicSectionOf(
      '能力値',
      AR2E_ABILITIES.flatMap((ability) => [
        numberField(`${ability}基本値`, abilities[ability].base),
        numberField(ability, abilities[ability].bonus),
      ])
    ),
    {
      name: '判定',
      groups: [
        {
          name: '能力値判定',
          fields: AR2E_ABILITIES.flatMap((ability) => checkFieldsOf(`${ability}判定`, abilityChecks[ability], ability)),
        },
        {
          name: '特殊な判定',
          fields: AR2E_SPECIAL_CHECKS.flatMap((check) =>
            checkFieldsOf(check, specialChecks[check], SPECIAL_CHECK_ABILITIES[check])
          ),
        },
      ],
    },
    basicSectionOf('戦闘', [
      diceField('命中ダイス', accuracy.dice),
      numberField('命中', accuracy.total),
      diceField('攻撃ダイス', attack.dice),
      clJoinedField('攻撃力', attack.total, clValues.攻撃力),
      diceField('回避ダイス', evasion.dice),
      numberField('回避', evasion.modifier),
      numberField('右手命中', accuracy.right),
      clJoinedField('右手攻撃力', attack.right, clValues.右手攻撃力),
      numberField('左手命中', accuracy.left),
      clJoinedField('左手攻撃力', attack.left, clValues.左手攻撃力),
    ]),
    {
      name: 'スキル',
      groups: skillsByTiming.map(({ name, items }) => ({
        name,
        fields: items.map((skill) => noteField(skill.name, skillDescriptionOf(skill))),
      })),
    },
    basicSectionOf('携行品・所持品', [
      numberField('所持金', belongings.money, { unit: 'G' }),
      noteField('携行品・所持品の内容', belongingsTextOf(belongings)),
    ]),
    {
      name: '誓約',
      groups: character.geises.filter(hasValue).map(({ name, growth, note }) => ({
        name,
        fields: [numberField('成長点', growth), noteField('恩恵・束縛など', note)],
      })),
    },
    {
      name: 'コネクション',
      groups: character.connections.filter(hasValue).map(({ name, relation, note }) => ({
        name,
        fields: [textField('関係', relation), textField('備考', note)],
      })),
    },
    basicSectionOf('プロフィール', [
      textField('PL', profile.player),
      numberField('CL', profile.level, { min: 1 }),
      textField('種族', profile.race),
      textField('性別', profile.gender),
      textField('年齢', profile.age),
      textField('メインクラス', profile.mainClass),
      textField('サポートクラス', profile.supportClass),
      textField('称号クラス', profile.titleClass),
      textField('所属ギルド', profile.guild),
      noteField('容姿・経歴・その他メモ', profile.note),
      noteField('参照元', character.sheetUrl),
    ]),
  ];
}

/**
 * ダイス数の項目を作る。
 * @param name 項目の名前
 * @param dice ダイス数
 * @returns 数値の項目
 */
function diceField(name: string, dice: string): PieceValueField {
  return numberField(name, dice, { unit: 'D' }, '2');
}

/**
 * 判定のダイス数と固定値の項目を作る。
 * @param name 判定の名前
 * @param score 判定のダイス数と固定値
 * @param ability 固定値が空の時に参照する能力値
 * @returns ダイス数の項目と、固定値の項目
 */
function checkFieldsOf(name: string, { dice, modifier }: Ar2eCheckScore, ability: Ar2eAbility): PieceValueField[] {
  return [diceField(`${name}ダイス`, dice), textField(name, modifier, `{${ability}}`)];
}

/**
 * 合計の後ろに、装備の「CL」を含む値をつないだ項目を作る。
 * @param name 項目の名前
 * @param total 合計
 * @param clValues つなぐ順の、装備の「CL」を含む値
 * @param settings 数値の項目にする時の設定
 * @returns つないだテキストの項目。合計が数でないか、つなぐ値がなければ、合計の数値の項目
 */
function clJoinedField(
  name: string,
  total: string,
  clValues: readonly string[],
  settings?: PieceFieldSettings
): PieceValueField {
  if (!isDecimalNumber(total) || clValues.length === 0) return numberField(name, total, settings);
  const formulas = clValues.map((value) =>
    value
      .replace(/\{CL\}|CL/g, '{CL}')
      .replaceAll('÷', '/')
      .replaceAll('×', '*')
  );
  return textField(name, [total, ...formulas].join('+'));
}

/**
 * スキルの説明を作る。
 * @param skill スキル
 * @returns 空の値を省いた説明の文
 */
function skillDescriptionOf(skill: Ar2eSkill): string {
  const cost = ['', '0'].includes(skill.cost) ? '―' : skill.cost;
  return filledTextOf(
    [
      `≪${skill.name}≫${labeled('取得元', skill.source)}${labeled('分類', skill.category)}`,
      labeled('SL', skill.level) + labeled('タイミング', skill.timing) + labeled('判定', skill.check),
      labeled('対象', skill.target) + labeled('射程', skill.range),
      labeled('コスト', cost) + labeled('使用条件', skill.requirement),
      enclosed('[効果]:', skill.effect),
    ],
    '\n'
  );
}

/**
 * 携行品・所持品の書かれた内容と、所持品の表の行を、改行でつなぐ。
 * @param belongings 携行品・所持品
 * @returns つないだ文
 */
function belongingsTextOf({ content, items }: Ar2eCharacter['belongings']): string {
  const itemTexts = items.map(
    ({ name, weight, price, notes }) =>
      name + labeled('重量', weight) + labeled('価格', price) + labeled('効果・備考など', notes)
  );
  return filledTextOf([content, ...itemTexts], '\n');
}

/**
 * 表の行に空でない値があるかを見る。
 * @param row 表の行
 * @returns 空でない値が 1 つでもあれば true
 */
function hasValue(row: Readonly<Record<string, string>>): boolean {
  return Object.values(row).some((value) => value !== '');
}
