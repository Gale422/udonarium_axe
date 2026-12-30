import { CharasheetRecord } from '@axe/domain/character/import/charasheet-record';

describe('キャラクター保管所のデータ（アリアンロッド2E と神我狩の仕様書「基本の項目」、設計書「キャラクター保管所のデータ」）', () => {
  it('列ごとの配列の表を、名前の列の長さだけ、値のない行も飛ばさずに行に直す', () => {
    const record = new CharasheetRecord({ item_name: ['Ａ薬', '', null], item_memo: ['回復', '２'], item_price: '10' });
    expect(record.rows('item').map((row) => ['name', 'memo', 'price'].map((column) => row.text(column)))).toEqual([
      ['A薬', '回復', ''],
      ['', '2', ''],
      ['', '', ''],
    ]);
  });

  it.each([[{ item_memo: ['回復'] }], [{ item_name: 'A薬' }], [null]])(
    '名前の列のないデータ %j の表は、行がない',
    (raw) => {
      expect(new CharasheetRecord(raw).rows('item')).toEqual([]);
    }
  );

  it('名前は「キャラクター名」の値で、題名と色らしい項目は使わない', () => {
    const record = new CharasheetRecord({ pc_name: '', data_title: '題名', color: '#336699' });
    expect([record.name(), record.color()]).toEqual(['', '']);
    expect(new CharasheetRecord({ pc_name: ' Ａ ' }).name()).toBe(' Ａ ');
  });

  it.each([
    [{ data_id: 1234567 }, 'https://charasheet.vampire-blood.net/1234567'],
    [{ data_id: '' }, ''],
    [{}, ''],
  ])('データ %j のシートのアドレスは %j', (raw, expected) => {
    expect(new CharasheetRecord(raw).sheetUrl()).toBe(expected);
  });
});
