// スキルのタイミングの見出しの直す前の名前の決め方の単体テスト。
// スキルの書かれたタイミングから、見出しの直す前の名前を決めることを確かめる。
import { AR2E_TIMINGS } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-catalog';
import { rawSkillHeadingNameOf } from '@axe/domain/character/import/system-profiles/ar2e/raw-skill-heading-name';

describe('アリアンロッド2E のスキルのタイミングの見出しの直す前の名前の決め方', () => {
  it('タイミングが空なら、効果参照', () => {
    expect(rawSkillHeadingNameOf('')).toBe('効果参照');
  });

  it.each([...AR2E_TIMINGS])(
    '決まったタイミング「%s」は、そのタイミング。メイキングを前後に並べても、「／」か「/」の後ろに何が続いても同じ',
    (timing) => {
      for (const text of [
        timing,
        `${timing}／メイキング`,
        `メイキング／${timing}`,
        `メイキング/${timing}/自由`,
        `／${timing}`,
        `メイキング／／${timing}`,
      ])
        expect(rawSkillHeadingNameOf(text), text).toBe(timing);
    }
  );

  it.each(['メイキング', 'メイキング／メイキング', 'メイキング／', '／メイキング', '／'])(
    'タイミングに、メイキングのほかのタイミングが書かれていない「%s」は、不明',
    (text) => {
      expect(rawSkillHeadingNameOf(text)).toBe('不明');
    }
  );

  it.each([
    ['ﾊﾟｯｼﾌﾞ', 'ﾊﾟｯｼﾌﾞ'],
    ['バッシブ', 'バッシブ'],
    ['《カバーリング》', '《カバーリング》'],
    ['―', '―'],
    ['メジャー　', 'メジャー　'],
    ['パッシブ ／メイキング', 'パッシブ '],
    ['メイキング ／パッシブ', 'メイキング ／パッシブ'],
    ['メイキング／パッシヴ', 'パッシヴ'],
    ['パッシヴ/メイキング', 'パッシヴ'],
    ['ｾｯﾄｱｯﾌﾟ/ｸﾘﾝﾅｯﾌﾟ', 'ｾｯﾄｱｯﾌﾟ/ｸﾘﾝﾅｯﾌﾟ'],
    ['メイキング/パッシヴ/自由', 'パッシヴ/自由'],
    ['メイキング／パッシヴ/自由', 'パッシヴ／自由'],
    ['自由／何か/別', '自由／何か/別'],
  ])('それ以外の「%s」は、メイキングと空の部分を除いた「%s」（除く部分がなければ書かれたまま）', (text, heading) => {
    expect(rawSkillHeadingNameOf(text)).toBe(heading);
  });
});
