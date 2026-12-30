/** サタスペのチャットパレットの作り方 */
import { markedName, pathReferenceTo } from '@axe/domain/character/import/axe-notation';
import type { PaletteHeading } from '@axe/domain/character/import/palette-headings';
import { enclosed, filledTextOf } from '@axe/domain/character/import/sheet-import-filled-text';
import {
  fieldValueOf,
  groupsOfSection,
  type PieceGroup,
  type PieceSection,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import { singleLineOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-belongings';

/**
 * サタスペのパレットの見出しを作る。武器の行は、ゲームデータの武器のセクションから作る。
 * @param gameData サタスペのゲームデータ
 * @returns 並べる順の見出し
 */
export function satasupePaletteHeadingsOf(gameData: readonly PieceSection[]): PaletteHeading[] {
  return [
    {
      name: '判定',
      lines: [
        '({犯罪}{重傷}+0)R>=5[,{ファンブル率},13] 犯罪判定',
        '({生活}{重傷}+0)R>=5[,{ファンブル率},13] 生活判定',
        '({恋愛}{重傷}+0)R>=5[,{ファンブル率},13] 恋愛判定',
        '({教養}{重傷}+0)R>=5[,{ファンブル率},13] 教養判定',
        '({戦闘}{重傷}+0)R>=5[,{ファンブル率},13] 戦闘判定',
        '({肉体}{重傷}+0)R>=5[,{ファンブル率},13] 肉体判定',
        '({精神}{重傷}+0)R>=5[,{ファンブル率},13] 精神判定',
        '(0{重傷}+0)R>=5[,{ファンブル率},13] 判定',
        'SR{性業値} 性業値判定',
      ],
    },
    {
      name: 'リソース操作',
      lines: [
        ':肉体点-LZ 肉体点を減らす',
        ':精神点-LZ 精神点を減らす',
        ':サイフ-1LZ 買い物（値段{サイフ}以下）',
        ':精神点+({快適度}-0)LZ:肉体点+(1-{肉体重傷})LZ 睡眠（2ターン）',
        ':精神点+1LZ 食事',
        ':精神点-1D6LZ ファンブルからの逆転',
        '({肉体}{重傷}+0)R>=7[1,{ファンブル率},13] 肉体判定（お酒のバッドトリップ）',
        'NPCT :精神点+1LZ お酒（好みの変化も行う）',
      ],
    },
    {
      name: '攻撃',
      lines: [
        ...groupsOfSection(gameData, '武器').flatMap(weaponLinesOf),
        '({攻撃力}{重傷}+0)R>=5[,{ファンブル率},13] 命中判定',
        'C(+0) ダメージ',
      ],
    },
    { name: '計画フェイズ：情報判定', lines: ['TAGT タグ決定表'] },
    {
      name: '計画フェイズ：イベント表',
      lines: ['CrimeIET 犯罪表', 'LifeIET 生活表', 'LoveIET 恋愛表', 'CultureIET 教養表', 'CombatIET 戦闘表'],
    },
    {
      name: '計画フェイズ：ハプニング表',
      lines: ['CrimeIHT 犯罪表', 'LifeIHT 生活表', 'LoveIHT 恋愛表', 'CultureIHT 教養表', 'CombatIHT 戦闘表'],
    },
    { name: '計画フェイズ：ロマンス', lines: ['RomanceFT ロマンスファンブル表'] },
    { name: '実行フェイズ：血戦', lines: ['FumbleT 命中判定ファンブル表', 'FatalT 致命傷表'] },
    { name: '実行フェイズ：ケチャップ', lines: ['AccidentT アクシデント表', 'GeneralAT 汎用アクシデント表'] },
    { name: '宝物表', lines: ['GetgT ガラクタ', 'GetzT 実用品', 'GetnT 値打ち物', 'GetkT 奇天烈'] },
    { name: 'アフタープレイ', lines: ['AfterT その後表'] },
    {
      name: 'その他',
      lines: [
        'KusaiMT 臭い飯表',
        'EnterT 登場表',
        'BudTT バッドトリップ表',
        'GETSST 「サタスペ」のベースとアクセサリ',
        'NPCT NPCの年齢と好み',
      ],
    },
    { name: '変数', lines: ['//重傷=-{肉体重傷}-{精神重傷}'] },
  ];
}

/**
 * 武器のグループから、命中判定の行とダメージの行を作る。
 * @param group 武器のグループ
 * @returns 武器の行。命中かダメージが空なら、その行は入らない
 */
function weaponLinesOf(group: PieceGroup): string[] {
  const referenceTo = (fieldName: string) => pathReferenceTo('武器', group.name, fieldName);
  const name = markedName(group.name);
  const notes = [fieldValueOf(group, '射程'), fieldValueOf(group, '特殊機能')].map(singleLineOf);
  const hitLineWith = (critical: string) =>
    `({攻撃力}{重傷}+0)R>=${referenceTo('命中')}[,{ファンブル率},${critical}] ` +
    `${name}命中判定${enclosed('（', filledTextOf(notes, '・'), '）')}`;
  const hitLines =
    fieldValueOf(group, '必殺') === ''
      ? [hitLineWith('13')]
      : [hitLineWith(referenceTo('必殺')), `${hitLineWith(`${referenceTo('必殺')}S`)}必殺で止める`];
  return [
    ...(fieldValueOf(group, '命中') === '' ? [] : hitLines),
    ...(fieldValueOf(group, 'ダメージ') === '' ? [] : [`C(${referenceTo('ダメージ')}) ${name}ダメージ`]),
  ];
}
