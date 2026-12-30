/** アリアンロッド2E のチャットパレットの作り方 */
import { buffExampleLinesOf, markedName, pathReferenceTo } from '@axe/domain/character/import/axe-notation';
import { isIntegerNumber } from '@axe/domain/character/import/decimal-number';
import type { NamedGroup } from '@axe/domain/character/import/grouped-by-name';
import { headingsPerTargetOf, type PaletteHeading } from '@axe/domain/character/import/palette-headings';
import { filledTextOf } from '@axe/domain/character/import/sheet-import-filled-text';
import {
  AR2E_ABILITIES,
  AR2E_SPECIAL_CHECKS,
  type Ar2eCharacter,
  type Ar2eSkill,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import {
  type AttackLine,
  type AttackLineKind,
  attackLinesOf,
} from '@axe/domain/character/import/system-profiles/ar2e/attack-lines';

/** 能動判定の行の種類ごとの、読む項目の名前と、武器の名前の後ろに書く手 */
const ATTACK_LINE_KINDS: Readonly<Record<AttackLineKind, { accuracy: string; damage: string; hand: string }>> = {
  右手: { accuracy: '右手命中', damage: '右手攻撃力', hand: '(右手)' },
  左手: { accuracy: '左手命中', damage: '左手攻撃力', hand: '(左手)' },
  合計: { accuracy: '命中', damage: '攻撃力', hand: '' },
};

/** ダイスを振るスキルの判定と、振る判定の項目の名前。命中判定は別に扱う */
const ROLLED_CHECKS: ReadonlyMap<string, string> = new Map([
  ['魔術判定', '魔術判定'],
  ['錬金術判定', '錬金術判定'],
  ['呪歌判定', '呪歌判定'],
  ...AR2E_ABILITIES.map((ability): [string, string] => [ability, `${ability}判定`]),
  ['回避判定', '回避'],
]);

const RESOURCE_LINES = [
  ':フェイト-1LZ フェイト使用',
  // 名前だけの参照 `{HP^}` は、同じ名前のバフがあると空になり、HP が 0 になる
  ':HP={リソース/基本/HP^}LZ HP全回復',
  ':MP={リソース/基本/MP^}LZ MP全回復',
  ':HP+2D6LZ HPポーション',
  ':MP+2D6LZ MPポーション',
];

const BUFF_LINES = [
  ...buffExampleLinesOf(['&*デバフ- バッドステータスをすべて外す', '&*- バフとバッドステータスをすべて外す']),
  '',
  '&放心//1/ラウンド終了/デバフ 放心（クリンナップで回復）',
  '&逆上//1/ラウンド終了/デバフ 逆上（クリンナップで回復）',
  '&ノックバック//1/ラウンド終了/デバフ ノックバック（クリンナップで回復）',
  '&スタン//1/手番開始/デバフ スタン（行動の権利を得たときに回復）',
  '&恐怖//1/手番終了/デバフ 恐怖（メインプロセス終了時に回復）',
  '&縛鎖//none/デバフ 縛鎖',
  '&スリップ//none/デバフ スリップ',
  '&威圧//none/デバフ 威圧',
  '&狂戦士化//none/デバフ 狂戦士化',
  '&!毒/:HP/+/0~-(n*5)/none/発生:ラウンド終了/デバフ 毒(n)（クリンナップ時にHPロス）',
  '&!衰弱/:HP/+/0~-(n*5)/none/発生:手番終了/デバフ 衰弱(n)（メジャーの行為判定終了時にHPロス）',
  '',
  '&縛鎖- 縛鎖の回復（セットアップ終了時）',
  '&スリップ- スリップの回復（ムーブを使ったとき）',
  '&威圧- 威圧の回復（マイナーを使ったとき）',
  '&狂戦士化- 狂戦士化の回復（マイナーを使ったとき）',
  '&毒- 毒の回復',
  '&衰弱- 衰弱の回復',
];

/**
 * アリアンロッド2E のパレットの見出しを作る。
 * @param character 手に持つものと、右手と左手の合計の仕方
 * @param skillsByTiming タイミングの見出しの名前ごとに分けたスキル
 * @returns 並べる順の見出し
 */
export function ar2ePaletteHeadingsOf(
  { hands, handedness }: Pick<Ar2eCharacter, 'hands' | 'handedness'>,
  skillsByTiming: readonly NamedGroup<Ar2eSkill>[]
): PaletteHeading[] {
  const { accuracy, damage } = attackLinesOf(hands, handedness);
  const skillList: PaletteHeading = {
    name: 'スキル一覧',
    lines: [],
    subheadings: skillsByTiming.map(({ name, items }) => ({
      name: `【${name}】`,
      lines: items.flatMap((skill) => [pathReferenceTo('スキル', name, skill.name), ...useLinesOf(skill, accuracy)]),
    })),
  };
  return [
    ...headingsPerTargetOf('判定', (compared) => [
      ...AR2E_ABILITIES.map((ability) => `${rollOf(`${ability}判定`)}>=${compared} 【${ability}】判定`),
      ...AR2E_SPECIAL_CHECKS.map(
        (check) => `${rollOf(check)}>=${compared} ${check.endsWith('判定') ? check : `${check}判定`}`
      ),
    ]),
    ...headingsPerTargetOf('受動判定', (compared, amount) => [
      `${rollOf('回避')}>=${compared} 回避判定`,
      `:HP-(${amount}-({物理防御力}))LZ 物理ダメージ適用`,
      `:HP-(${amount}-({魔法防御力}))LZ 魔法ダメージ適用`,
      `:HP-${amount}LZ 貫通ダメージ適用`,
    ]),
    {
      name: '能動判定',
      lines: [
        ...accuracy.map((line) => `${accuracyRollOf(line)} 命中判定${weaponsTextOf(line)}`),
        ...damage.map(
          (line) => `{攻撃ダイス}D6+{${ATTACK_LINE_KINDS[line.kind].damage}} ダメージ${weaponsTextOf(line)}`
        ),
      ],
    },
    ...(skillsByTiming.length > 0 ? [skillList] : []),
    { name: 'リソース操作', lines: RESOURCE_LINES },
    { name: 'バフ操作', lines: BUFF_LINES },
  ];
}

/**
 * 判定のダイス数と固定値の項目を読んで、ダイスを振る式を作る。
 * @param check 判定の固定値の項目の名前
 * @returns ダイスを振る式
 */
function rollOf(check: string): string {
  return `{${check}ダイス}D6+{${check}}`;
}

/**
 * 能動判定の行の種類から、命中判定のダイスを振る式を作る。
 * @param line 能動判定の行
 * @returns 目標値を使う人が書く、ダイスを振る式
 */
function accuracyRollOf({ kind }: AttackLine): string {
  return `{命中ダイス}D6+{${ATTACK_LINE_KINDS[kind].accuracy}}>?`;
}

/**
 * 行の武器の名前を並べて、後ろに手を書く。
 * @param line 能動判定の行
 * @returns 武器の名前と手の文
 */
function weaponsTextOf({ kind, weapons }: AttackLine): string {
  return weapons.map(markedName).join('') + ATTACK_LINE_KINDS[kind].hand;
}

/**
 * スキルを使う行を作る。命中判定のスキルは、能動判定の命中判定の行ごとに作る。
 * @param skill スキル
 * @param accuracy 能動判定の命中判定の行
 * @returns スキルを使う行。振る判定も MP のコストもないスキルでは空の配列
 */
function useLinesOf(skill: Ar2eSkill, accuracy: readonly AttackLine[]): string[] {
  const cost = isIntegerNumber(skill.cost) && Number(skill.cost) >= 1 ? `:MP-${skill.cost}LZ` : '';
  const lineOf = (roll: string, hand: string) => filledTextOf([roll, markedName(skill.name) + hand, cost], ' ');
  if (skill.check === '命中判定') {
    return accuracy.map((line) => lineOf(accuracyRollOf(line), ATTACK_LINE_KINDS[line.kind].hand));
  }
  const rolled = ROLLED_CHECKS.get(skill.check);
  if (rolled !== undefined) return [lineOf(`${rollOf(rolled)}>=?`, '')];
  return cost === '' ? [] : [lineOf('', '')];
}
