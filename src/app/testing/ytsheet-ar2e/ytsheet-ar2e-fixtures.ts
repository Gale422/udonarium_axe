/** ゆとシートのアリアンロッド2E の、架空のシートのデータ */
import { type SheetData, sheetFrom, withNumberedRows, withValues } from '@axe/testing/sheet-import/sheet-changes';

/** 判定の項目の名前に入る記号と、ダイス数と、固定値 */
const CHECKS = [
  ['Str', '2', '21'],
  ['Dex', '3', '22'],
  ['Agi', '4', '23'],
  ['Int', '5', '24'],
  ['Sen', '6', '25'],
  ['Mnd', '7', '26'],
  ['Luk', '8', '27'],
  ['TrapDetect', '2', '31'],
  ['TrapRelease', '3', '32'],
  ['DangerDetect', '4', '33'],
  ['EnemyLore', '5', '34'],
  ['Appraisal', '6', '35'],
  ['Magic', '7', '36'],
  ['Song', '8', '37'],
  ['Alchemy', '9', '38'],
] as const;

/**
 * 項目ごとに違う値を書いた、架空のシートのデータを作る。
 * @returns シートのデータ
 */
export function baseSheet(): SheetData {
  return sheetFrom(
    {
      namePlate: '架空の冒険者',
      nameColor: '#336699',
      sheetURL: 'https://yutorize.work/ytsheet/ar2e/?id=testsheet',
      playerName: '架空のPL',
      level: '5',
      race: 'ヒューリン',
      gender: '女',
      age: '18',
      classMain: 'ウォーリア',
      classSupport: 'アコライト',
      classTitle: '試しの称号',
      guildName: '試しのギルド',
      freeNote: '試しの容姿&lt;br&gt;試しの経歴',
      hpTotal: '60',
      mpTotal: '40',
      fateTotal: '4',
      fateLimit: '3',
      sttStrBase: '11',
      sttStrTotal: '1',
      sttDexBase: '12',
      sttDexTotal: '2',
      sttAgiBase: '13',
      sttAgiTotal: '3',
      sttIntBase: '14',
      sttIntTotal: '4',
      sttSenBase: '15',
      sttSenTotal: '5',
      sttMndBase: '16',
      sttMndTotal: '6',
      sttLukBase: '17',
      sttLukTotal: '7',
      battleDiceAcc: '2',
      battleTotalAcc: '51',
      battleTotalAccR: '52',
      battleTotalAccL: '53',
      battleDiceAtk: '3',
      battleTotalAtk: '54',
      battleTotalAtkR: '55',
      battleTotalAtkL: '56',
      battleDiceEva: '4',
      battleTotalEva: '57',
      battleTotalDef: '58',
      battleTotalMDef: '59',
      battleTotalIni: '61',
      battleTotalMove: '62',
      armamentHandRName: '試しの剣',
      armamentHandRType: '片手剣',
      armamentHandRAtk: '9',
      armamentHandLName: '試しの短剣',
      armamentHandLType: '短剣',
      armamentHandLAtk: '8',
      handedness: '3',
      moneyTotal: '1000',
      items: '試しの薬草&lt;br&gt;試しのロープ',
    },
    withValues(
      Object.fromEntries(
        CHECKS.flatMap(([symbol, dice, modifier]) => [
          [`roll${symbol}Dice`, dice],
          [`roll${symbol}`, modifier],
        ])
      )
    ),
    withNumberedRows('skill', [
      {
        Name: '試しの術',
        Type: 'general',
        Category: '魔術',
        Lv: '1',
        Timing: 'メジャー',
        Roll: '魔術判定',
        Target: '単体',
        Range: '20m',
        Cost: '4',
        Reqd: 'シーン1回',
        Note: '試しの魔法ダメージ',
      },
      { Note: '名前のない行' },
    ]),
    withNumberedRows('geis', [{ Name: '試しの誓い', Cost: '6', Note: '試しの束縛' }, { Note: '名前のない行' }]),
    withNumberedRows('connection', [
      { Name: '試しの友', Relation: '友人', Note: '試しの備考' },
      { Note: '名前のない行' },
    ])
  );
}
