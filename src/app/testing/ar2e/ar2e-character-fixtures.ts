/** アリアンロッド2E の架空のキャラクター */
import type { Ar2eCharacter, Ar2eSkill } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';

/**
 * 書いた値のほかが空のスキルを作る。
 * @param values スキルの値
 * @returns スキル
 */
export function ar2eSkill(values: Partial<Ar2eSkill>): Ar2eSkill {
  return {
    name: '',
    source: '',
    category: '',
    level: '',
    timing: '',
    check: '',
    target: '',
    range: '',
    cost: '',
    requirement: '',
    effect: '',
    ...values,
  };
}

/** 項目ごとに違う値を持つキャラクター。「CL」を含む装備の値はない */
export const AR2E_CHARACTER: Ar2eCharacter = {
  resources: { hp: '40', mp: '30', fate: '5', fateLimit: '3' },
  abilities: {
    筋力: { base: '11', bonus: '1' },
    器用: { base: '12', bonus: '2' },
    敏捷: { base: '13', bonus: '3' },
    知力: { base: '14', bonus: '4' },
    感知: { base: '15', bonus: '5' },
    精神: { base: '16', bonus: '6' },
    幸運: { base: '17', bonus: '7' },
  },
  abilityChecks: {
    筋力: { dice: '2', modifier: '21' },
    器用: { dice: '3', modifier: '22' },
    敏捷: { dice: '4', modifier: '23' },
    知力: { dice: '5', modifier: '24' },
    感知: { dice: '6', modifier: '25' },
    精神: { dice: '7', modifier: '26' },
    幸運: { dice: '8', modifier: '27' },
  },
  specialChecks: {
    トラップ探知: { dice: '2', modifier: '31' },
    トラップ解除: { dice: '3', modifier: '32' },
    危険感知: { dice: '4', modifier: '33' },
    エネミー識別: { dice: '5', modifier: '34' },
    アイテム鑑定: { dice: '6', modifier: '35' },
    魔術判定: { dice: '7', modifier: '36' },
    呪歌判定: { dice: '8', modifier: '37' },
    錬金術判定: { dice: '9', modifier: '38' },
  },
  battle: {
    accuracy: { dice: '2', total: '7', right: '6', left: '5' },
    attack: { dice: '3', total: '20', right: '12', left: '8' },
    evasion: { dice: '4', modifier: '9' },
    physicalDefense: '11',
    magicalDefense: '13',
    initiative: '14',
    movement: '15',
  },
  hands: {
    右手: { name: '試しの剣', type: '片手剣', attack: '6' },
    左手: { name: '試しの短剣', type: '短剣', attack: '2' },
  },
  handedness: '合計しない',
  clValues: { 攻撃力: [], 右手攻撃力: [], 左手攻撃力: [], 物理防御力: [], 魔法防御力: [] },
  skills: [
    {
      name: '試しの術',
      source: 'メイジ',
      category: '魔術',
      level: '1',
      timing: 'メジャー',
      check: '魔術判定',
      target: '単体',
      range: '20m',
      cost: '4',
      requirement: 'シーン1回',
      effect: '試しの魔法ダメージ',
    },
    ar2eSkill({ name: '試しの一撃', timing: 'メジャー', check: '命中判定', cost: '3' }),
    ar2eSkill({ name: '試しの構え', timing: 'セットアップ/メイキング', check: '自動成功', cost: '0' }),
    ar2eSkill({ name: '試しの知恵', source: '種族', timing: 'パッシブ' }),
    ar2eSkill({ timing: 'マイナー', effect: '名前のないスキル' }),
  ],
  belongings: {
    money: '100',
    content: '試しのポーション',
    items: [
      { name: '試しの薬草', weight: '1', price: '10', notes: '試しの効果' },
      { name: '', weight: '', price: '', notes: '' },
      { name: '試しのロープ', weight: '', price: '', notes: '' },
    ],
  },
  geises: [
    { name: '試しの誓い', growth: '1', note: '試しの束縛' },
    { name: '', growth: '', note: '' },
    { name: '', growth: '', note: '名前のない誓約' },
  ],
  connections: [
    { name: '試しの友', relation: '友人', note: '試しの備考' },
    { name: '', relation: '', note: '' },
    { name: '', relation: '名前のない関係', note: '' },
  ],
  profile: {
    player: '試しのPL',
    level: '5',
    race: 'ヒューリン',
    gender: '女',
    age: '18',
    mainClass: 'メイジ',
    supportClass: 'サモナー',
    titleClass: '試しの称号',
    guild: '試しのギルド',
    note: '試しのメモ',
  },
  sheetUrl: 'https://example.com/ar2e/1',
};
