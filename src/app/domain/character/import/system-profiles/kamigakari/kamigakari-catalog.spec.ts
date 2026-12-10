// 神我狩の一覧の単体テスト。
// ルールが決めている固定の言葉の一覧と決まった値が、仕様書の言葉と値と同じかを確かめる。
import {
  KAMIGAKARI_ARMS_CATEGORIES,
  KAMIGAKARI_ARMS_GRIPS,
  KAMIGAKARI_DEFAULT_GRIP,
  KAMIGAKARI_EMOTION_SLOTS,
  KAMIGAKARI_EQUIPPED_MARK,
  KAMIGAKARI_SPECIES_TYPES,
  KAMIGAKARI_SPIRIT_MARKS,
  KAMIGAKARI_TITLE_TYPES,
} from '@axe/domain/character/import/system-profiles/kamigakari/kamigakari-catalog';

describe('リソースのセクションの決まった値（神我狩の仕様書「リソースのセクション」）', () => {
  it('霊紋の現在値と最大値の初期値は 22 で、感情の最大値の初期値は 7', () => {
    expect([KAMIGAKARI_SPIRIT_MARKS, KAMIGAKARI_EMOTION_SLOTS]).toEqual(['22', '7']);
  });
});

describe('武器のセクションの言葉の一覧と決まった値（神我狩の仕様書「武器のセクション」）', () => {
  it('用法の言葉は片手と両手を仕様書の順に並べ、用法の初期値は片手', () => {
    expect(KAMIGAKARI_ARMS_GRIPS).toEqual(['片手', '両手']);
    expect(KAMIGAKARI_DEFAULT_GRIP).toBe('片手');
  });

  it('カテゴリの言葉は仕様書の 8 つを仕様書の順に並べる', () => {
    expect(KAMIGAKARI_ARMS_CATEGORIES).toEqual([
      '肉弾/剣',
      '肉弾/槍',
      '肉弾/斧',
      '肉弾/槌',
      '射撃',
      '射撃/※',
      '魔法',
      '盾',
    ]);
  });

  it('装備のチェックのある武器の装備の値は ○', () => {
    expect(KAMIGAKARI_EQUIPPED_MARK).toBe('○');
  });
});

describe('プロフィールのセクションの言葉の一覧（神我狩の仕様書「プロフィールのセクション」）', () => {
  it('種族の型の言葉は戦士と汎用と魔法を仕様書の順に並べる', () => {
    expect(KAMIGAKARI_SPECIES_TYPES).toEqual(['戦士', '汎用', '魔法']);
  });

  it('称号のタイプの言葉は A と B を仕様書の順に並べる', () => {
    expect(KAMIGAKARI_TITLE_TYPES).toEqual(['A', 'B']);
  });
});
