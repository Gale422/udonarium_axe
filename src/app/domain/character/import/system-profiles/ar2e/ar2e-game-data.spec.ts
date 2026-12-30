import { recordByKeys } from '@axe/domain/character/import/record-by-keys';
import {
  basicSectionOf,
  fieldValueOf,
  groupsOfSection,
  type PieceSection,
} from '@axe/domain/character/import/sheet-import-piece-contents';
import {
  noteField,
  numberField,
  resourceField,
  textField,
} from '@axe/domain/character/import/sheet-import-piece-field';
import {
  AR2E_ABILITIES,
  AR2E_SPECIAL_CHECKS,
  type Ar2eCharacter,
} from '@axe/domain/character/import/system-profiles/ar2e/ar2e-character';
import { ar2eGameDataOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-game-data';
import { ar2eSkillsByTimingOf } from '@axe/domain/character/import/system-profiles/ar2e/ar2e-skill-timing';
import { AR2E_CHARACTER, ar2eSkill } from '@axe/testing/ar2e/ar2e-character-fixtures';

/**
 * 架空のキャラクターの一部を変えて、ゲームデータを作る。
 * @param changes 上書きする値
 * @returns ゲームデータ
 */
function gameDataWith(changes: Partial<Ar2eCharacter> = {}): PieceSection[] {
  const character = { ...AR2E_CHARACTER, ...changes };
  return ar2eGameDataOf(character, ar2eSkillsByTimingOf(character.skills));
}

describe('キャラクターシートのゲームデータ（アリアンロッド2E の仕様書「基本の項目」と、「キャラクターシートのゲームデータ」の下の全部のセクション）', () => {
  it('仕様書の順に、仕様書の設定のセクションと項目を作る', () => {
    const points = { minBase: 0, changeEffect: true };
    const dice = { unit: 'D' };
    expect(gameDataWith()).toEqual([
      basicSectionOf(
        'リソース',
        [
          resourceField('HP', '40', '40', points),
          resourceField('MP', '30', '30', points),
          resourceField('フェイト', '5', '5', { minBase: 0 }),
          textField('フェイト使用上限', '3'),
          numberField('行動値', '14'),
          numberField('移動力', '15', { unit: 'm', min: 0 }),
          numberField('物理防御力', '11', { min: 0 }),
          numberField('魔法防御力', '13', { min: 0 }),
        ],
        true
      ),
      basicSectionOf('能力値', [
        numberField('筋力基本値', '11'),
        numberField('筋力', '1'),
        numberField('器用基本値', '12'),
        numberField('器用', '2'),
        numberField('敏捷基本値', '13'),
        numberField('敏捷', '3'),
        numberField('知力基本値', '14'),
        numberField('知力', '4'),
        numberField('感知基本値', '15'),
        numberField('感知', '5'),
        numberField('精神基本値', '16'),
        numberField('精神', '6'),
        numberField('幸運基本値', '17'),
        numberField('幸運', '7'),
      ]),
      {
        name: '判定',
        groups: [
          {
            name: '能力値判定',
            fields: [
              numberField('筋力判定ダイス', '2', dice),
              textField('筋力判定', '21'),
              numberField('器用判定ダイス', '3', dice),
              textField('器用判定', '22'),
              numberField('敏捷判定ダイス', '4', dice),
              textField('敏捷判定', '23'),
              numberField('知力判定ダイス', '5', dice),
              textField('知力判定', '24'),
              numberField('感知判定ダイス', '6', dice),
              textField('感知判定', '25'),
              numberField('精神判定ダイス', '7', dice),
              textField('精神判定', '26'),
              numberField('幸運判定ダイス', '8', dice),
              textField('幸運判定', '27'),
            ],
          },
          {
            name: '特殊な判定',
            fields: [
              numberField('トラップ探知ダイス', '2', dice),
              textField('トラップ探知', '31'),
              numberField('トラップ解除ダイス', '3', dice),
              textField('トラップ解除', '32'),
              numberField('危険感知ダイス', '4', dice),
              textField('危険感知', '33'),
              numberField('エネミー識別ダイス', '5', dice),
              textField('エネミー識別', '34'),
              numberField('アイテム鑑定ダイス', '6', dice),
              textField('アイテム鑑定', '35'),
              numberField('魔術判定ダイス', '7', dice),
              textField('魔術判定', '36'),
              numberField('呪歌判定ダイス', '8', dice),
              textField('呪歌判定', '37'),
              numberField('錬金術判定ダイス', '9', dice),
              textField('錬金術判定', '38'),
            ],
          },
        ],
      },
      basicSectionOf('戦闘', [
        numberField('命中ダイス', '2', dice),
        numberField('命中', '7'),
        numberField('攻撃ダイス', '3', dice),
        numberField('攻撃力', '20'),
        numberField('回避ダイス', '4', dice),
        numberField('回避', '9'),
        numberField('右手命中', '6'),
        numberField('右手攻撃力', '12'),
        numberField('左手命中', '5'),
        numberField('左手攻撃力', '8'),
      ]),
      {
        name: 'スキル',
        groups: [
          {
            name: 'セットアップ',
            fields: [
              noteField('試しの構え', '≪試しの構え≫\n[タイミング:セットアップ/メイキング][判定:自動成功]\n[コスト:―]'),
            ],
          },
          {
            name: 'メジャー',
            fields: [
              noteField(
                '試しの術',
                [
                  '≪試しの術≫[取得元:メイジ][分類:魔術]',
                  '[SL:1][タイミング:メジャー][判定:魔術判定]',
                  '[対象:単体][射程:20m]',
                  '[コスト:4][使用条件:シーン1回]',
                  '[効果]:試しの魔法ダメージ',
                ].join('\n')
              ),
              noteField('試しの一撃', '≪試しの一撃≫\n[タイミング:メジャー][判定:命中判定]\n[コスト:3]'),
            ],
          },
          {
            name: 'パッシブ',
            fields: [noteField('試しの知恵', '≪試しの知恵≫[取得元:種族]\n[タイミング:パッシブ]\n[コスト:―]')],
          },
        ],
      },
      basicSectionOf('携行品・所持品', [
        numberField('所持金', '100', { unit: 'G' }),
        noteField(
          '携行品・所持品の内容',
          '試しのポーション\n試しの薬草[重量:1][価格:10][効果・備考など:試しの効果]\n試しのロープ'
        ),
      ]),
      {
        name: '誓約',
        groups: [
          { name: '試しの誓い', fields: [numberField('成長点', '1'), noteField('恩恵・束縛など', '試しの束縛')] },
          { name: '', fields: [numberField('成長点', ''), noteField('恩恵・束縛など', '名前のない誓約')] },
        ],
      },
      {
        name: 'コネクション',
        groups: [
          { name: '試しの友', fields: [textField('関係', '友人'), textField('備考', '試しの備考')] },
          { name: '', fields: [textField('関係', '名前のない関係'), textField('備考', '')] },
        ],
      },
      basicSectionOf('プロフィール', [
        textField('PL', '試しのPL'),
        numberField('CL', '5', { min: 1 }),
        textField('種族', 'ヒューリン'),
        textField('性別', '女'),
        textField('年齢', '18'),
        textField('メインクラス', 'メイジ'),
        textField('サポートクラス', 'サモナー'),
        textField('称号クラス', '試しの称号'),
        textField('所属ギルド', '試しのギルド'),
        noteField('容姿・経歴・その他メモ', '試しのメモ'),
        noteField('参照元', 'https://example.com/ar2e/1'),
      ]),
    ]);
  });
});

describe('初期値（アリアンロッド2E の仕様書「リソースのセクション」「判定のセクション」「戦闘のセクション」）', () => {
  const NO_CHECK = { dice: '', modifier: '' };

  it.each([
    ['筋力判定', '{筋力}'],
    ['器用判定', '{器用}'],
    ['敏捷判定', '{敏捷}'],
    ['知力判定', '{知力}'],
    ['感知判定', '{感知}'],
    ['精神判定', '{精神}'],
    ['幸運判定', '{幸運}'],
    ['トラップ探知', '{感知}'],
    ['トラップ解除', '{器用}'],
    ['危険感知', '{感知}'],
    ['エネミー識別', '{知力}'],
    ['アイテム鑑定', '{知力}'],
    ['魔術判定', '{知力}'],
    ['呪歌判定', '{精神}'],
    ['錬金術判定', '{器用}'],
  ])('%s は、ダイス数が 2 で固定値が %s', (check, modifier) => {
    const gameData = gameDataWith({
      abilityChecks: recordByKeys(AR2E_ABILITIES, () => NO_CHECK),
      specialChecks: recordByKeys(AR2E_SPECIAL_CHECKS, () => NO_CHECK),
    });
    const fields = groupsOfSection(gameData, '判定').flatMap((group) => group.fields);
    expect(fields).toContainEqual(numberField(`${check}ダイス`, '2', { unit: 'D' }));
    expect(fields).toContainEqual(textField(check, modifier));
  });

  it('フェイト使用上限は {幸運} で、戦闘のダイス数は 2', () => {
    const { resources, battle } = AR2E_CHARACTER;
    const gameData = gameDataWith({
      resources: { ...resources, fateLimit: '' },
      battle: {
        ...battle,
        accuracy: { ...battle.accuracy, dice: '' },
        attack: { ...battle.attack, dice: '' },
        evasion: { ...battle.evasion, dice: '' },
      },
    });
    const [resource] = groupsOfSection(gameData, 'リソース');
    const [combat] = groupsOfSection(gameData, '戦闘');
    expect(fieldValueOf(resource, 'フェイト使用上限')).toBe('{幸運}');
    expect(['命中ダイス', '攻撃ダイス', '回避ダイス'].map((name) => fieldValueOf(combat, name))).toEqual([
      '2',
      '2',
      '2',
    ]);
  });
});

describe('スキルのセクション（アリアンロッド2E の仕様書「スキルのセクション」）', () => {
  it.each([
    ['0', '―'],
    ['', '―'],
    ['00', '00'],
    ['効果参照', '効果参照'],
  ])('コストが「%s」のスキルの説明のコストは「%s」', (cost, written) => {
    const [group] = groupsOfSection(gameDataWith({ skills: [ar2eSkill({ name: '試しの技', cost })] }), 'スキル');
    expect(fieldValueOf(group, '試しの技')).toBe(`≪試しの技≫\n[コスト:${written}]`);
  });
});

describe('キャラクター保管所の「CL」を含む装備の値（アリアンロッド2E の仕様書「キャラクター保管所の「CL」を含む装備の値」）', () => {
  it.each([
    ['戦闘', '攻撃力', '20+{CL}+1+{CL}+2'],
    ['戦闘', '右手攻撃力', '12+{CL}+3'],
    ['戦闘', '左手攻撃力', '8+{CL}+4'],
    ['リソース', '物理防御力', '11+{CL}+5'],
    ['リソース', '魔法防御力', '13+{CL}+6'],
  ])('%sの%sは、合計の後ろに、その項目の値をつないだテキスト', (section, name, value) => {
    const clValues = {
      攻撃力: ['CL+1', 'CL+2'],
      右手攻撃力: ['CL+3'],
      左手攻撃力: ['CL+4'],
      物理防御力: ['CL+5'],
      魔法防御力: ['CL+6'],
    };
    const [group] = groupsOfSection(gameDataWith({ clValues }), section);
    expect(group.fields).toContainEqual(textField(name, value));
  });

  it.each([
    ['20', ['2×CL÷3'], textField('攻撃力', '20+2*{CL}/3')],
    ['20', ['CL+{CL}+CL'], textField('攻撃力', '20+{CL}+{CL}+{CL}')],
    ['+3', ['CL'], textField('攻撃力', '+3+{CL}')],
    ['20', [], numberField('攻撃力', '20')],
    ['', ['CL'], numberField('攻撃力', '')],
  ])('合計が「%s」で、つなぐ値が %j の攻撃力', (total, values, field) => {
    const { battle, clValues } = AR2E_CHARACTER;
    const gameData = gameDataWith({
      battle: { ...battle, attack: { ...battle.attack, total } },
      clValues: { ...clValues, 攻撃力: values },
    });
    expect(groupsOfSection(gameData, '戦闘')[0].fields).toContainEqual(field);
  });
});
