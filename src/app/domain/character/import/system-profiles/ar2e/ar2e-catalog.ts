/**
 * アリアンロッド2E の一覧。
 *
 * ルールが決めている固定の値。ダイスの基本の数と、バッドステータスの並び。
 * キャラクターごとの値、サイトの項目名、アックスの名前は持たない。
 */

/** ダイスの基本の数。判定もダメージも、スキルなどで足さなければ 2 個の D6 で振る */
export const AR2E_BASE_DICE = '2';

/** バッドステータスが回復するタイミング */
export type Ar2eRecovery =
  | 'クリンナップ'
  | '行動の権利を得たとき'
  | 'メインプロセス終了時'
  | 'セットアップ終了時'
  | 'ムーブを使ったとき'
  | 'マイナーを使ったとき'
  | '効果参照';

/** バッドステータスで、強さに応じて HP を失うタイミング */
export type Ar2eHpLossTiming = 'クリンナップ時' | 'メジャーの行為判定終了時';

/** バッドステータス */
export interface Ar2eBadStatus {
  readonly name: string;
  readonly recovery: Ar2eRecovery;
  /** 強さに応じて HP を失うタイミング（毒と衰弱）。HP を失わないなら null */
  readonly hpLossTiming: Ar2eHpLossTiming | null;
}

/** バッドステータスの並び */
export const AR2E_BAD_STATUSES: readonly Ar2eBadStatus[] = [
  { name: '放心', recovery: 'クリンナップ', hpLossTiming: null },
  { name: '逆上', recovery: 'クリンナップ', hpLossTiming: null },
  { name: 'ノックバック', recovery: 'クリンナップ', hpLossTiming: null },
  { name: 'スタン', recovery: '行動の権利を得たとき', hpLossTiming: null },
  { name: '恐怖', recovery: 'メインプロセス終了時', hpLossTiming: null },
  { name: '縛鎖', recovery: 'セットアップ終了時', hpLossTiming: null },
  { name: 'スリップ', recovery: 'ムーブを使ったとき', hpLossTiming: null },
  { name: '威圧', recovery: 'マイナーを使ったとき', hpLossTiming: null },
  { name: '狂戦士化', recovery: 'マイナーを使ったとき', hpLossTiming: null },
  { name: '毒', recovery: '効果参照', hpLossTiming: 'クリンナップ時' },
  { name: '衰弱', recovery: '効果参照', hpLossTiming: 'メジャーの行為判定終了時' },
];
