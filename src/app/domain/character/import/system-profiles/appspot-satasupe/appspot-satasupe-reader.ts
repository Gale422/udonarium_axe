/** キャラクターシート倉庫のサタスペのシートの読み取り */
import type { AppspotRecord } from '@axe/domain/character/import/appspot-record';
import { enclosed } from '@axe/domain/character/import/sheet-import-filled-text';
import type { SheetImportRecord } from '@axe/domain/character/import/sheet-import-site-record';
import type {
  SatasupeCharacter,
  SatasupeKarmaPart,
} from '@axe/domain/character/import/system-profiles/satasupe/satasupe-character';

/** 趣味の表。上から n 行目で左から m 列目の趣味の番号は `hobby.n_m` */
const HOBBY_TABLE: readonly (readonly string[])[] = [
  ['イベント', 'アブノーマル', 'カワイイ', 'トンデモ', 'マニア', 'ヲタク'],
  ['音楽', '好きなタグ', 'トレンド', '読書', 'パフォーマンス', '美術'],
  ['アラサガシ', 'おせっかい', '好きなタグ', '家事', 'ガリ勉', '健康'],
  ['アウトドア', '工作', 'スポーツ', '同一のタグ', 'ハイソ', '旅行'],
  ['育成', 'サビシガリヤ', 'ヒマツブシ', '宗教', '同一のタグ', 'ワビサビ'],
  ['アダルト', '飲食', 'ギャンブル', 'ゴシップ', 'ファッション', 'ハプニング'],
];

/**
 * 倉庫のシートのデータから、サタスペのキャラクターを読み取る。
 * @param record 倉庫のシートのデータ
 * @returns サタスペのキャラクター
 */
export function readAppspotSatasupeCharacter(record: AppspotRecord): SatasupeCharacter {
  return {
    environments: {
      犯罪: record.text('base.abl.crime.value'),
      生活: record.text('base.abl.life.value'),
      恋愛: record.text('base.abl.love.value'),
      教養: record.text('base.abl.culture.value'),
      戦闘: record.text('base.abl.combat.value'),
    },
    gifts: { 肉体: record.text('base.gift.body.value'), 精神: record.text('base.gift.mind.value') },
    powers: {
      戦闘力: record.text('base.power.total.value'),
      反応力: record.text('base.power.initiative'),
      攻撃力: record.text('base.power.attack'),
      破壊力: record.text('base.power.destroy'),
    },
    emotion: record.text('base.emotion'),
    conditions: {
      トラウマ: record.text('cond.trauma.value'),
      中毒: record.text('cond.addiction.value'),
      トリコ: record.text('cond.prisoner.value'),
      SAN: record.text('cond.san.value'),
      クトゥルフ神話知識: record.text('cond.cthulhu.value'),
    },
    hideout: {
      place: record.text('home.place'),
      comfort: record.text('home.comfortable'),
      security: record.text('home.security'),
    },
    equipmentLimit: record.text('outfitstotal.limit'),
    weapons: record.rows('weapons').map((row) => ({
      storage: row.text('place'),
      name: row.text('name'),
      accuracy: row.text('aim'),
      damage: row.text('damage'),
      range: row.text('range'),
      notes: row.text('notes'),
    })),
    outfits: record.rows('outfits').map((row) => ({ storage: row.text('place'), name: row.text('name') })),
    vehicles: record.rows('vehicles').map((row) => ({
      name: row.text('name'),
      speed: row.text('speed'),
      frame: row.text('frame'),
      burden: row.text('burden'),
      notes: row.text('notes'),
    })),
    karmas: record.rows('karma').map((row) => ({
      name: row.text('name'),
      talent: karmaPartOf(row, 'talent'),
      price: karmaPartOf(row, 'price'),
    })),
    hobbies: record.rows('learned').map((row) => hobbyNameOf(row.text('id'))),
    profile: {
      カナ: record.text('base.nameKana'),
      プレイヤー: record.text('base.player'),
      チーム: record.text('base.team'),
      表の顔: record.text('base.surface'),
      盟約: record.text('base.alliance'),
      階級: record.text('base.hierarchy'),
      故郷: record.text('base.homeland'),
      性別: record.text('base.sex'),
      年齢: record.text('base.age'),
      外見: record.text('base.style'),
      好きなもの: record.text('base.likes'),
      嫌いなもの: record.text('base.dislikes'),
      好みのタイプ: record.text('base.favorites'),
      好きな映画: record.text('base.movie'),
      // 倉庫のデータの項目の名前の綴りのまま
      言語: record.text('base.langueges'),
    },
    memo: record.text('base.memo'),
    sheetUrl: enclosed(
      'https://character-sheets.appspot.com/satasupe/edit.html?key=',
      encodeURIComponent(record.key())
    ),
  };
}

/**
 * カルマの行から、異能か代償を読み取る。
 * @param row カルマの行
 * @param part 異能（`talent`）か代償（`price`）
 * @returns 異能か代償
 */
function karmaPartOf(row: SheetImportRecord, part: 'talent' | 'price'): SatasupeKarmaPart {
  return {
    name: row.text(`${part}.name`),
    use: row.text(`${part}.use`),
    target: row.text(`${part}.target`),
    check: row.text(`${part}.judge`),
    effect: row.text(`${part}.effect`),
  };
}

/**
 * 趣味の番号を趣味の名前にする。
 * @param id 趣味の番号
 * @returns 趣味の名前。趣味の表にない番号は空の文字
 */
function hobbyNameOf(id: string): string {
  const [, row, column] = /^hobby\.([1-6])_([1-6])$/.exec(id) ?? [];
  return HOBBY_TABLE[Number(row) - 1]?.[Number(column) - 1] ?? '';
}
