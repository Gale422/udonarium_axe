import { AppspotRecord } from '@axe/domain/character/import/appspot-record';

describe('キャラクターシート倉庫のデータ（サタスペの仕様書「取り込むシート」「基本の項目」、設計書「キャラクターシート倉庫のデータ」）', () => {
  const DATA = {
    base: { name: ' Ａ ', gift: null, abl: { crime: { value: 3 } } },
    color: '#336699',
    weapons: [{ name: '銃', use: { point: '１' } }, null, { name: null }],
  };
  const record = new AppspotRecord(DATA);

  it.each([
    ['base.abl.crime.value', '3', true],
    ['base.gift', '', true],
    ['base.missing', '', false],
    ['base.name.length', '', false],
  ])('パス %s の値は %j で、項目があるかは %s', (path, value, exists) => {
    expect([record.text(path), record.has(path)]).toEqual([value, exists]);
  });

  it('表は、値のない行もオブジェクトでない行も飛ばさずに、全部の行を取り出す', () => {
    expect(record.rows('weapons').map((row) => [row.text('name'), row.text('use.point')])).toEqual([
      ['銃', '1'],
      ['', ''],
      ['', ''],
    ]);
    expect([record.rows('base'), record.rows('missing')]).toEqual([[], []]);
  });

  it.each([
    ['https://example.invalid/satasupe/display?ajax=1&key=a%2Fb', 'a/b'],
    ['https://example.invalid/satasupe/display', ''],
    [undefined, ''],
  ])('取ってきたアドレスが %s なら、シートの鍵は %j', (fetchedUrl, expected) => {
    expect(new AppspotRecord(DATA, fetchedUrl).key()).toBe(expected);
  });

  it('名前は「名前」の値で、色らしい項目は使わない', () => {
    expect([record.name(), record.color()]).toEqual([' Ａ ', '']);
  });
});
