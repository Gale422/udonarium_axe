import { YtsheetRecord } from '@axe/domain/character/import/ytsheet-record';

describe('ゆとシートのデータ（アリアンロッド2E の仕様書「基本の項目」、設計書「ゆとシートのデータ」）', () => {
  it.each([
    ['A &amp; B&lt;BR&gt;&quot;引用&quot; &lt;強&gt;', 'A & B\n"引用" <強>'],
    ['A&amp;lt;br&amp;gt;B', 'A\nB'],
    ['&#51;0 &hearts;', '30 &hearts;'],
    ['我が|魔剣《まけん》 [仲間#abc123]', '我が|魔剣《まけん》 [仲間#abc123]'],
    ['Ａ&amp;Ｂ＆ｌｔ；', 'A&B&lt;'],
  ])('値 %j は、HTML の文字参照と改行を戻して %j になる', (value, expected) => {
    expect(new YtsheetRecord({ item: value }).text('item')).toBe(expected);
  });

  it.each([
    [{ namePlate: '表示名', characterName: '架空の冒険者', nameColor: '#336699' }, '表示名', '#336699'],
    [{ namePlate: '', characterName: 'A&amp;B' }, 'A&B', ''],
    [{}, '', ''],
  ])('データ %j の名前は %j、発言の色は %j', (raw, name, color) => {
    const record = new YtsheetRecord(raw);
    expect([record.name(), record.color()]).toEqual([name, color]);
  });
});
