// 倉庫の記録の単体テスト。
// 倉庫の入れ子のデータを、項目の道筋でたどって値と表の行を取り出し、値が全部空の記録を見分ける処理を確かめる。
import { AppspotRecord } from '@axe/domain/character/import/appspot-record';

/** 架空の倉庫のデータ */
const record = new AppspotRecord({
  base: { name: '架空の人', abl: { crime: { value: '3' } }, emotion: null, count: 5 },
  rows: [{ name: 'a' }, null, 'x', ['y'], { name: null }],
  notTable: { name: 'b' },
});

describe('倉庫の記録の値の取り出し（仕様書「倉庫のサタスペの値の読み方」）', () => {
  it.each([
    ['base.name', '架空の人'],
    ['base.abl.crime.value', '3'],
    ['base.count', '5'],
    ['base.emotion', ''],
    ['base.missing', ''],
    ['base.name.deeper', ''],
    ['missing.value', ''],
  ])('道筋 %s の値を、文字 %j として取り出す（null・ない項目・途中がオブジェクトでない道筋は空）', (path, expected) => {
    expect(record.text(path)).toBe(expected);
  });

  it('値は、書かれたままの値を取り出せる', () => {
    expect(record.valueAt('base.abl.crime')).toEqual({ value: '3' });
    expect(record.valueAt('base.emotion')).toBeNull();
    expect(record.valueAt('base.missing')).toBeUndefined();
  });

  it.each([
    ['base.abl', true],
    ['base.abl.crime', true],
    ['base.name', false],
    ['rows', false],
    ['base.emotion', false],
    ['missing', false],
  ])('道筋 %s にオブジェクト（配列でないもの）があるかを見る: %s', (path, expected) => {
    expect(record.hasObjectAt(path)).toBe(expected);
  });
});

describe('倉庫の記録の表の行の取り出し（仕様書「倉庫のサタスペの値の読み方」）', () => {
  it('表の行のうち、オブジェクトの行だけを、表の順に記録として取り出す', () => {
    const rows = record.rows('rows');
    expect(rows.map((row) => row.text('name'))).toEqual(['a', '']);
  });

  it.each([['notTable'], ['base.name'], ['missing']])('道筋 %s が配列でなければ、行はない', (path) => {
    expect(record.rows(path)).toEqual([]);
  });

  it.each([
    ['全部 null の行', { name: null, aim: null }, true],
    ['空の文字だけの行', { name: '', aim: '' }, true],
    ['入れ子の中も空の行', { name: null, talent: { name: null, use: '' }, list: [null, ''] }, true],
    ['項目のない行', {}, true],
    ['値が 1 つある行', { name: null, aim: '7' }, false],
    ['入れ子の中に値がある行', { name: null, talent: { name: '殺陣' } }, false],
    ['数の値がある行', { count: 0 }, false],
    ['空白だけの値がある行', { name: ' ' }, false],
  ])('%s は、値が全部空か: %s', (_case, raw, expected) => {
    expect(new AppspotRecord(raw).isBlank()).toBe(expected);
  });
});
