/** キャラクターシート倉庫のサタスペのシートの読み取りのテスト */
import { AppspotRecord } from '@axe/domain/character/import/appspot-record';
import { readAppspotSatasupeCharacter } from '@axe/domain/character/import/system-profiles/appspot-satasupe/appspot-satasupe-reader';
import { satasupeCharacter, satasupeSheet } from '@axe/testing/appspot-satasupe/appspot-satasupe-fixtures';
import { withValueAt } from '@axe/testing/sheet-import/sheet-changes';

describe('倉庫のサタスペのシートの読み取り（サタスペの仕様書「取り込むシート」「キャラクターシートのゲームデータ」）', () => {
  it('架空のシートの項目と表の全部の行を読み取る', () => {
    const emptyPart = { name: '', use: '', target: '', check: '', effect: '' };
    expect(satasupeCharacter()).toEqual({
      environments: { 犯罪: '3', 生活: '2', 恋愛: '1', 教養: '4', 戦闘: '5' },
      gifts: { 肉体: '7', 精神: '8' },
      powers: { 戦闘力: '9', 反応力: '10', 攻撃力: '12', 破壊力: '13' },
      emotion: '11',
      conditions: {
        トラウマ: '架空のトラウマ',
        中毒: '架空の嗜好品',
        トリコ: '架空の相手',
        SAN: '50',
        クトゥルフ神話知識: '51',
      },
      hideout: { place: '架空の倉庫街', comfort: '14', security: '15' },
      equipmentLimit: '6',
      weapons: [
        { storage: '', name: '架空の拳銃', accuracy: '7', damage: '+5', range: '射撃', notes: '暗器、必殺12' },
        { storage: '乗物', name: '架空のバット', accuracy: '8', damage: '+〔破壊力〕+1', range: '格闘', notes: '' },
        { storage: 'アジト', name: '架空の猟銃', accuracy: '9', damage: '6', range: '射撃', notes: '' },
        { storage: '', name: '', accuracy: '', damage: '', range: '', notes: '' },
      ],
      outfits: [
        { storage: '', name: '架空の携帯電話' },
        { storage: '乗物', name: '架空の寝袋' },
        { storage: 'アジト', name: '架空の金庫' },
        { storage: '', name: '' },
      ],
      vehicles: [
        { name: '架空のスクーター', speed: '3', frame: '1', burden: '4', notes: '身軽' },
        { name: '', speed: '', frame: '', burden: '', notes: '' },
      ],
      karmas: [
        {
          name: '架空のカルマ',
          talent: { name: '架空の異能', use: '常駐', target: '自分', check: 'なし', effect: '架空の異能の効果' },
          price: { name: '架空の代償', use: '補助', target: '全員', check: '〔精神〕', effect: '架空の代償の効果' },
        },
        { name: '', talent: emptyPart, price: emptyPart },
      ],
      hobbies: ['', 'ハプニング', 'アブノーマル'],
      profile: {
        カナ: 'かくうのはこびや',
        プレイヤー: '架空のプレイヤー',
        チーム: '架空のチーム',
        表の顔: '架空の表の顔',
        盟約: '架空の盟約',
        階級: '架空の階級',
        故郷: '架空の島',
        性別: '女',
        年齢: '20',
        外見: '架空の外見',
        好きなもの: '架空の好きなもの',
        嫌いなもの: '架空の嫌いなもの',
        好みのタイプ: '架空の好みのタイプ',
        好きな映画: '架空の映画',
        言語: '日本語',
      },
      memo: '架空のメモ1行目\n架空のメモ2行目',
      sheetUrl: '',
    });
  });
});

describe('趣味の名前（サタスペの仕様書「プロフィールのセクション」）', () => {
  it.each([
    [1, 'イベント、アブノーマル、カワイイ、トンデモ、マニア、ヲタク'],
    [2, '音楽、好きなタグ、トレンド、読書、パフォーマンス、美術'],
    [3, 'アラサガシ、おせっかい、好きなタグ、家事、ガリ勉、健康'],
    [4, 'アウトドア、工作、スポーツ、同一のタグ、ハイソ、旅行'],
    [5, '育成、サビシガリヤ、ヒマツブシ、宗教、同一のタグ、ワビサビ'],
    [6, 'アダルト、飲食、ギャンブル、ゴシップ、ファッション、ハプニング'],
  ])('趣味の表の %i 行目は、左から %s', (row, names) => {
    const learned = [1, 2, 3, 4, 5, 6].map((column) => ({ id: `hobby.${row}_${column}` }));
    expect(satasupeCharacter(withValueAt('learned', learned)).hobbies.join('、')).toBe(names);
  });

  it.each(['hobby.0_1', 'hobby.1_7', 'hobby.1_1_1', 'skill.1_1'])('趣味の表にない番号 %s は空の文字にする', (id) => {
    expect(satasupeCharacter(withValueAt('learned', [{ id }])).hobbies).toEqual(['']);
  });
});

describe('シートのアドレス（サタスペの仕様書「基本の項目」）', () => {
  it('取ってきたアドレスの鍵から、シートの表示画面のアドレスを作る', () => {
    const record = new AppspotRecord(satasupeSheet(), 'https://example.invalid/display?ajax=1&key=a%2Fb%26c');
    expect(readAppspotSatasupeCharacter(record).sheetUrl).toBe(
      'https://character-sheets.appspot.com/satasupe/edit.html?key=a%2Fb%26c'
    );
  });
});
