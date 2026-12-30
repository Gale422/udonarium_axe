/** 神我狩のチャットパレットの作り方 */
import { buffExampleLinesOf, pathReferenceTo } from '@axe/domain/character/import/axe-notation';
import { groupedByName } from '@axe/domain/character/import/grouped-by-name';
import { headingsPerTargetOf, type PaletteHeading } from '@axe/domain/character/import/palette-headings';
import type { PieceSection } from '@axe/domain/character/import/sheet-import-piece-contents';
import { kamigakariAttacksOf } from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-attacks';
import {
  KAMIGAKARI_ABILITIES,
  type KamigakariTalent,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-character';

/** 小見出しのタイミング。どれとも同じでないタイミングは、この後ろの「その他」に入れる */
const TIMINGS = ['開始', '準備', '攻撃', '防御', '終了', '特殊', '常時'];

/**
 * 神我狩のパレットの見出しを作る。攻撃の行は、ゲームデータの項目の値を見て作る。
 * @param talents 特性とタレント
 * @param gameData 神我狩のゲームデータ
 * @returns 並べる順の見出し
 */
export function kamigakariPaletteHeadingsOf(
  talents: readonly KamigakariTalent[],
  gameData: readonly PieceSection[]
): PaletteHeading[] {
  return [
    ...headingsPerTargetOf('判定', (compared) =>
      KAMIGAKARI_ABILITIES.map((name) => `{${name}ダイス}D6+{${name}}>=${compared} 【${name}】判定`)
    ),
    ...headingsPerTargetOf('受動判定', (compared, damage) => [
      // 受動判定は、比べる値と同じなら失敗なので、`>` で比べる
      `{回避ダイス}D6+{回避}>${compared} 【回避】判定`,
      `{抵抗ダイス}D6+{抵抗}>${compared} 【抵抗】判定`,
      `{看破ダイス}D6+{看破}>${compared} 【看破】判定`,
      `:生命力-(${damage}-{装甲})LZ 物理ダメージ適用`,
      `:生命力-(${damage}-{装甲})/2CLZ 物理ダメージ適用（半減1回）`,
      `:生命力-(${damage}-{結界})LZ 魔法ダメージ適用`,
      `:生命力-(${damage}-{結界})/2CLZ 魔法ダメージ適用（半減1回）`,
      `:生命力-(${damage}-{結界})/4CLZ 魔法ダメージ適用（半減2回）`,
      `:生命力-(${damage}-{結界})/8CLZ 魔法ダメージ適用（半減3回）`,
    ]),
    { name: '能動判定', lines: activeLinesOf(gameData) },
    {
      name: 'リソース操作',
      lines: [
        '4D6 dice: 霊力回復',
        ':霊紋-D6 物理超越のコスト（上限3D）',
        // 名前だけの参照は、同じ名前のバフがあると空になり、生命力が 0 になる
        ':霊紋-2D6 :生命力={戦闘能力値/基本/生命燃焼時の生命力}LZ 生命燃焼',
        ':霊紋-2D6 概念破壊のコスト',
        '1D6 概念破壊の上昇ランク',
      ],
    },
    ...(talents.length > 0 ? [talentHeadingOf(talents)] : []),
    { name: '表', lines: ['ET 感情表', 'RT 霊紋消費の代償表'] },
    { name: 'バフ操作', lines: buffExampleLinesOf(['&*- バフをすべて外す']) },
  ];
}

/**
 * 能動判定の見出しの行を、命中判定の行、ダメージの行の順に作る。命中値かダメージ値が空の攻撃は、その行を作らない。
 * @param gameData 神我狩のゲームデータ
 * @returns 能動判定の見出しの行
 */
function activeLinesOf(gameData: readonly PieceSection[]): string[] {
  const attacks = kamigakariAttacksOf(gameData);
  return [
    '{命中ダイス}D6+{命中}>=? 【命中】判定',
    '{発動ダイス}D6+{発動}>=? 【発動】判定',
    ...attacks
      .filter(({ accuracy }) => accuracy !== '')
      .map(({ kind, weaponName, accuracy }) => `${kind.dice}+${accuracy}>=? ${kind.check}${weaponName}`),
    'C(*+{物D}) 物理ダメージ',
    'C(*+{魔D}) 魔法ダメージ',
    ...attacks
      .filter(({ damage }) => damage !== '')
      .map(({ kind, weaponName, damage }) => `C(*+${damage}) ${kind.damage}${weaponName}`),
  ];
}

/**
 * 特性とタレントの見出しを、タイミングごとの小見出しに説明の行を並べて作る。
 * @param talents 特性とタレント
 * @returns 特性とタレントの見出し
 */
function talentHeadingOf(talents: readonly KamigakariTalent[]): PaletteHeading {
  const timingOf = ({ timing }: KamigakariTalent) => (TIMINGS.includes(timing) ? timing : 'その他');
  return {
    name: '特性とタレント',
    lines: [],
    subheadings: groupedByName(talents, timingOf, TIMINGS).map(({ name, items }) => ({
      name: `【${name}】`,
      lines: items.map((talent) => pathReferenceTo('特性とタレント', '基本', talent.name)),
    })),
  };
}
