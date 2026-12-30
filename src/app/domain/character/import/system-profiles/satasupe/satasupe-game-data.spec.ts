/** サタスペのゲームデータの作り方のテスト */
import { fieldValueOf, groupsOfSection } from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  calcField,
  noteField,
  numberField,
  resourceField,
  textField,
} from '@axe/domain/character/import/sheet-import-piece-field';
import { satasupeGameDataOf } from '@axe/domain/character/import/system-profiles/satasupe/satasupe-game-data';
import { satasupeCharacter } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { withValueAt } from '@axe/testing/sheet-import/sheet-changes';

/**
 * 架空のシートの表を渡した行にしてゲームデータを作り、セクションのグループを取り出す。
 * @param table 置き換える表のパス
 * @param rows 表の行
 * @param sectionName セクションの名前
 * @returns セクションのグループ
 */
const groupsWith = (table: string, rows: readonly object[], sectionName: string) =>
  groupsOfSection(satasupeGameDataOf(satasupeCharacter(withValueAt(table, rows))), sectionName);

/**
 * 渡した名称の枠の後ろに、空の枠を並べる。
 * @param names 持ち物を置いた枠の名称
 * @param emptyCount 空の枠の数
 * @returns 枠の項目
 */
const slots = (names: readonly string[], emptyCount: number) =>
  [...names, ...Array<string>(emptyCount).fill('')].map((name) => textField('アイテム', name));

describe('キャラクターシートのゲームデータ（サタスペの仕様書「キャラクターシートのゲームデータ」と、その下の全部のセクション）', () => {
  it('架空のキャラクターから、仕様書の順のセクションと項目を作る', () => {
    const points = { minBase: 0, changeEffect: true };
    expect(satasupeGameDataOf({ ...satasupeCharacter(), sheetUrl: 'https://example.com/sheet' })).toEqual([
      {
        name: 'リソース',
        groups: [
          {
            name: '基本',
            popup: true,
            fields: [
              resourceField('肉体点', '10', '10', points),
              resourceField('精神点', '10', '10', points),
              resourceField('サイフ', '2', '2', { minBase: 0 }),
              calcField('肉体重傷', 'min(1,max(0,6-肉体点))'),
              calcField('精神重傷', 'min(1,max(0,6-精神点))'),
              numberField('性業値', '11'),
            ],
          },
        ],
      },
      {
        name: '能力値',
        groups: [
          {
            name: '環境値',
            fields: [
              numberField('犯罪', '3'),
              numberField('生活', '2'),
              numberField('恋愛', '1'),
              numberField('教養', '4'),
              numberField('戦闘', '5'),
            ],
          },
          { name: '天分値', fields: [numberField('肉体', '7'), numberField('精神', '8')] },
          {
            name: '戦闘力',
            fields: [
              numberField('戦闘力', '9'),
              numberField('反応力', '10'),
              numberField('攻撃力', '12'),
              numberField('破壊力', '13'),
            ],
          },
          { name: '判定', fields: [numberField('ファンブル率', '1')] },
        ],
      },
      {
        name: '装備品',
        groups: [
          {
            name: '身に着けている',
            fields: [
              numberField('装備限界', '6', { unit: '枠' }),
              ...slots(['架空の拳銃', '架空の携帯電話', '架空のスクーター'], 3),
            ],
          },
        ],
      },
      {
        name: '乗物',
        groups: [
          {
            name: '架空のスクーター',
            fields: [],
            groups: [
              {
                name: '基本',
                fields: [
                  textField('スピード', '3'),
                  textField('車体', '1'),
                  textField('荷物', '4'),
                  textField('特殊機能', '身軽'),
                ],
              },
              { name: '荷物', fields: slots(['架空のバット', '架空の寝袋'], 2) },
            ],
          },
        ],
      },
      {
        name: 'アジト',
        groups: [
          {
            name: '基本',
            fields: [textField('場所', '架空の倉庫街'), numberField('快適度', '14'), textField('セキュリティ', '15')],
          },
          { name: '置いてある物', fields: slots(['架空の猟銃', '架空の金庫'], 8) },
        ],
      },
      {
        name: '武器',
        table: true,
        groups: [
          {
            name: '架空の拳銃',
            fields: [
              textField('命中', '7'),
              textField('ダメージ', '+5'),
              textField('射程', '射撃'),
              numberField('必殺', '12'),
              textField('特殊機能', '暗器、必殺12'),
            ],
          },
          {
            name: '架空のバット',
            fields: [
              textField('命中', '8'),
              textField('ダメージ', '+{破壊力}+1'),
              textField('射程', '格闘'),
              numberField('必殺', ''),
              textField('特殊機能', ''),
            ],
          },
          {
            name: '架空の猟銃',
            fields: [
              textField('命中', '9'),
              textField('ダメージ', '+6'),
              textField('射程', '射撃'),
              numberField('必殺', ''),
              textField('特殊機能', ''),
            ],
          },
        ],
      },
      {
        name: 'カルマ',
        groups: [
          {
            name: '架空のカルマ',
            fields: [
              noteField('異能', '架空の異能\n使用:常駐 対象:自分 判定:なし\n効果:架空の異能の効果'),
              noteField('代償', '架空の代償\n使用:補助 対象:全員 判定:〔精神〕\n効果:架空の代償の効果'),
            ],
          },
        ],
      },
      {
        name: '状態',
        groups: [
          {
            name: '基本',
            popup: false,
            fields: [
              textField('トラウマ', '架空のトラウマ'),
              textField('中毒', '架空の嗜好品'),
              textField('トリコ', '架空の相手'),
              textField('SAN', '50'),
              textField('クトゥルフ神話知識', '51'),
            ],
          },
        ],
      },
      {
        name: 'プロフィール',
        groups: [
          {
            name: '基本',
            popup: false,
            fields: [
              textField('カナ', 'かくうのはこびや'),
              textField('プレイヤー', '架空のプレイヤー'),
              textField('チーム', '架空のチーム'),
              textField('表の顔', '架空の表の顔'),
              textField('盟約', '架空の盟約'),
              textField('階級', '架空の階級'),
              textField('故郷', '架空の島'),
              textField('性別', '女'),
              textField('年齢', '20'),
              textField('外見', '架空の外見'),
              textField('好きなもの', '架空の好きなもの'),
              textField('嫌いなもの', '架空の嫌いなもの'),
              textField('好みのタイプ', '架空の好みのタイプ'),
              textField('好きな映画', '架空の映画'),
              textField('言語', '日本語'),
              textField('趣味', 'ハプニング、アブノーマル'),
              noteField('メモ', '架空のメモ1行目\n架空のメモ2行目'),
              noteField('参照元', 'https://example.com/sheet'),
            ],
          },
        ],
      },
    ]);
  });
});

describe('グループの名前（サタスペの仕様書「名称の改行と番号」）', () => {
  it.each([
    ['weapons', '武器', ['試しの 物1', '試しの 物1(2)']],
    ['vehicles', '乗物', ['試しの 物1', '試しの 物1(2)']],
    ['karma', 'カルマ', ['試しの 物1', '試しの 物1']],
  ])(
    '表 %s の、改行と全角のほかは同じ名前の 2 行の、セクション「%s」のグループの名前は %j',
    (table, sectionName, names) => {
      const groups = groupsWith(table, [{ name: '試しの\n物1' }, { name: '試しの 物１' }], sectionName);
      expect(groups.map((group) => group.name)).toEqual(names);
    }
  );
});

describe('武器の値（サタスペの仕様書「武器のセクション」）', () => {
  it.each([
    ['破壊力+1', '+{破壊力}+1'],
    ['+〔破壊力〕+2', '+{破壊力}+2'],
    ['破壊力+〔破壊力〕', '+{破壊力}+{破壊力}'],
    ['5', '+5'],
    ['-1', '-1'],
    ['', ''],
  ])('シートのダメージ「%s」は「%s」にする', (damage, expected) => {
    expect(fieldValueOf(groupsWith('weapons', [{ name: '銃', damage }], '武器')[0], 'ダメージ')).toBe(expected);
  });

  it.each([
    ['暗器、必殺11、必殺12', '11'],
    ['必殺技、必殺12', ''],
    ['必殺 12', ''],
    ['暗器', ''],
  ])('特殊機能「%s」の武器の必殺は「%s」', (notes, expected) => {
    expect(fieldValueOf(groupsWith('weapons', [{ name: '銃', notes }], '武器')[0], '必殺')).toBe(expected);
  });
});

describe('カルマの値（サタスペの仕様書「カルマのセクション」）', () => {
  it.each([
    [{ name: '異能', target: '自分', effect: '強い' }, '異能\n対象:自分\n効果:強い'],
    [{ use: '常駐', judge: 'なし' }, '使用:常駐 判定:なし'],
    [{ effect: '強い' }, '効果:強い'],
  ])('異能の値が %j だけなら、異能の項目は %j', (talent, expected) => {
    expect(fieldValueOf(groupsWith('karma', [{ talent }], 'カルマ')[0], '異能')).toBe(expected);
  });

  it('カルマ名か異能か代償に空でない値のあるカルマだけ、グループを作る', () => {
    const rows = [{ name: '名前だけ' }, {}, { name: '', talent: { name: '異能' } }, { price: { effect: '効果' } }];
    expect(groupsWith('karma', rows, 'カルマ').map((group) => group.name)).toEqual(['名前だけ', '', '']);
  });
});
