/** このフォークの機能のページの一覧データ */

/** フォーク元の操作マニュアルの、利用ガイドの中のパス */
export const MANUAL_PATH = '/manual/';

/** このフォークの機能のページの、利用ガイドの中のパス */
export const FORK_PAGES_PATH = '/fork-manual/';

/** このフォークの機能の一覧のページ */
export const FEATURE_LIST_PAGE = { text: 'カスタマイズ', link: '/release-notes/fork-features' };

/** このフォークの機能のページ */
export interface ForkPage {
  /** 使う場面の群。フォーク元の操作マニュアルのサイドバーの群の名前と同じにする */
  readonly group: string;
  readonly text: string;
  readonly link: string;
  /** フォーク元の機能を変えた機能のとき、操作マニュアルの、その機能の説明のページ */
  readonly changes?: string;
}

export const FORK_PAGES: readonly ForkPage[] = [
  {
    group: 'キャラクター',
    text: 'アリアンロッド2Eのキャラクターの取り込み',
    link: `${FORK_PAGES_PATH}ar2e-import`,
    changes: `${MANUAL_PATH}character-import`,
  },
  {
    group: 'キャラクター',
    text: 'サタスペのキャラクターの取り込み',
    link: `${FORK_PAGES_PATH}satasupe-import`,
    changes: `${MANUAL_PATH}character-import`,
  },
  {
    group: 'キャラクター',
    text: '神我狩のキャラクターの取り込み',
    link: `${FORK_PAGES_PATH}kamigakari-import`,
    changes: `${MANUAL_PATH}character-import`,
  },
  {
    group: '移動と戦闘',
    text: '移動の種類での移動力の足し引き',
    link: `${FORK_PAGES_PATH}move-kind`,
    changes: `${MANUAL_PATH}move-range`,
  },
  {
    group: 'チャットとダイス',
    text: '発言の吹き出しの色',
    link: `${FORK_PAGES_PATH}chat-bubble-color`,
    changes: `${MANUAL_PATH}chat`,
  },
];
