import { TsuduriRecord } from '@axe/domain/character/import/tsuduri-record';

describe('つづりのデータ（神我狩の仕様書「基本の項目」、設計書「つづりのデータ」）', () => {
  it.each([
    ['A &amp; B&lt;br&gt;&quot;引用&quot; &lt;強&gt;', 'A & B\n"引用" <強>'],
    ['&amp;lt;br&amp;gt;', '&lt;br&gt;'],
  ])('値 %j は、HTML の文字参照と改行を 1 回だけ戻して %j になる', (value, expected) => {
    expect(new TsuduriRecord({ item: value }).text('item')).toBe(expected);
  });

  it.each([
    [{ namePlate: '表示名', characterName: '試しの者', aka: '二つ名' }, '表示名'],
    [{ characterName: '試しの者', aka: '二つ名' }, '試しの者'],
    [{ aka: '二つ名' }, '二つ名'],
    [{ playerName: '試しの人' }, ''],
  ])('データ %j の名前は %j', (raw, expected) => {
    expect(new TsuduriRecord(raw).name()).toBe(expected);
  });

  it.each([
    [{ nameColor: '#123456, #abcdef' }, '#123456'],
    [{}, ''],
  ])('データ %j の発言の色は %j', (raw, expected) => {
    expect(new TsuduriRecord(raw).color()).toBe(expected);
  });

  it('シートのアドレスは、データが持つアドレス', () => {
    expect(new TsuduriRecord({ sheetURL: 'https://example.invalid/a' }).sheetUrl()).toBe('https://example.invalid/a');
  });
});
