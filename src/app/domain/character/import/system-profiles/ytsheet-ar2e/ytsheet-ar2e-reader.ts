/** ゆとシートのデータからの、アリアンロッド2E のキャラクターの読み取り */
import { isDecimalNumber } from '@axe/domain/character/import/decimal-number';
import { recordByKeys } from '@axe/domain/character/import/record-by-keys';
import {
  AR2E_ABILITIES,
  AR2E_SPECIAL_CHECKS,
  type Ar2eAbility,
  type Ar2eCharacter,
  type Ar2eHandedness,
  type Ar2eSpecialCheck,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import type { YtsheetRecord } from '@axe/domain/character/import/ytsheet-record';

/** 能力値の、項目の名前に入る記号 */
const ABILITY_SYMBOLS: Readonly<Record<Ar2eAbility, string>> = {
  筋力: 'Str',
  器用: 'Dex',
  敏捷: 'Agi',
  知力: 'Int',
  感知: 'Sen',
  精神: 'Mnd',
  幸運: 'Luk',
};

/** 特殊な判定の、項目の名前に入る記号 */
const SPECIAL_CHECK_SYMBOLS: Readonly<Record<Ar2eSpecialCheck, string>> = {
  トラップ探知: 'TrapDetect',
  トラップ解除: 'TrapRelease',
  危険感知: 'DangerDetect',
  エネミー識別: 'EnemyLore',
  アイテム鑑定: 'Appraisal',
  魔術判定: 'Magic',
  呪歌判定: 'Song',
  錬金術判定: 'Alchemy',
};

/** 合計の仕方の番号と言葉 */
const HANDEDNESSES: ReadonlyMap<string, Ar2eHandedness> = new Map([
  ['1', '合計しない'],
  ['2', '両手を合計'],
  ['3', '命中のみ合計'],
  ['4', '全部表示'],
]);

/** スキルの取得元の記号と、作成画面の選択肢の言葉 */
const SKILL_SOURCES: ReadonlyMap<string, string> = new Map([
  ['general', '一般'],
  ['race', '種族'],
  ['style', '流派'],
  ['faith', '天恵'],
  ['geis', '誓約'],
  ['add', '他スキル'],
  ['power', 'パワー(共通)'],
  ['another', '異才'],
]);

/**
 * ゆとシートのデータから、アリアンロッド2E のキャラクターを読み取る。
 * @param record ゆとシートのデータ
 * @returns アリアンロッド2E のキャラクター
 */
export function readYtsheetAr2eCharacter(record: YtsheetRecord): Ar2eCharacter {
  const text = (item: string) => record.text(item);
  const checkOf = (symbol: string) => ({ dice: text(`roll${symbol}Dice`), modifier: text(`roll${symbol}`) });
  const handOf = (symbol: string) => ({
    name: text(`armament${symbol}Name`),
    type: text(`armament${symbol}Type`),
    attack: text(`armament${symbol}Atk`),
  });
  return {
    resources: { hp: text('hpTotal'), mp: text('mpTotal'), fate: text('fateTotal'), fateLimit: text('fateLimit') },
    abilities: recordByKeys(AR2E_ABILITIES, (ability) => ({
      base: text(`stt${ABILITY_SYMBOLS[ability]}Base`),
      bonus: text(`stt${ABILITY_SYMBOLS[ability]}Total`),
    })),
    abilityChecks: recordByKeys(AR2E_ABILITIES, (ability) => checkOf(ABILITY_SYMBOLS[ability])),
    specialChecks: recordByKeys(AR2E_SPECIAL_CHECKS, (check) => checkOf(SPECIAL_CHECK_SYMBOLS[check])),
    battle: {
      accuracy: {
        dice: text('battleDiceAcc'),
        total: text('battleTotalAcc'),
        right: text('battleTotalAccR'),
        left: text('battleTotalAccL'),
      },
      attack: {
        dice: text('battleDiceAtk'),
        total: text('battleTotalAtk'),
        right: text('battleTotalAtkR'),
        left: text('battleTotalAtkL'),
      },
      evasion: { dice: text('battleDiceEva'), modifier: text('battleTotalEva') },
      physicalDefense: text('battleTotalDef'),
      magicalDefense: text('battleTotalMDef'),
      initiative: text('battleTotalIni'),
      movement: text('battleTotalMove'),
    },
    hands: { 右手: handOf('HandR'), 左手: handOf('HandL') },
    handedness: handednessOf(record),
    clValues: { 攻撃力: [], 右手攻撃力: [], 左手攻撃力: [], 物理防御力: [], 魔法防御力: [] },
    // 古いシートは、表の行の数を 2 つ目の名前の項目に持つ
    skills: record.rows('skill', ['skillNum', 'skillsNum']).map((row) => ({
      name: row.text('Name'),
      source: SKILL_SOURCES.get(row.text('Type')) ?? row.text('Type'),
      category: row.text('Category'),
      level: row.text('Lv'),
      timing: row.text('Timing'),
      check: row.text('Roll'),
      target: row.text('Target'),
      range: row.text('Range'),
      cost: row.text('Cost'),
      requirement: row.text('Reqd'),
      effect: row.text('Note'),
    })),
    belongings: { money: text('moneyTotal'), content: text('items'), items: [] },
    geises: record
      .rows('geis', ['geisNum', 'geisesNum'])
      .map((row) => ({ name: row.text('Name'), growth: row.text('Cost'), note: row.text('Note') })),
    connections: record
      .rows('connection', ['connectionNum', 'connectionsNum'])
      .map((row) => ({ name: row.text('Name'), relation: row.text('Relation'), note: row.text('Note') })),
    profile: {
      player: text('playerName'),
      level: text('level'),
      // `free` は、種族を自由に書く時の選択肢の値
      race: text('race') === 'free' ? text('raceFree') : text('race'),
      gender: text('gender'),
      age: text('age'),
      mainClass: text('classMain'),
      supportClass: text('classSupport'),
      titleClass: text('classTitle'),
      guild: text('guildName'),
      note: text('freeNote'),
    },
    sheetUrl: record.sheetUrl(),
  };
}

/**
 * 右手と左手の合計の仕方を決める。
 * @param record ゆとシートのデータ
 * @returns 右手と左手の合計の仕方
 */
function handednessOf(record: YtsheetRecord): Ar2eHandedness {
  if (!isDecimalNumber(record.text('battleTotalAccR'))) return '両手を合計';
  return HANDEDNESSES.get(record.text('handedness')) ?? '合計しない';
}
