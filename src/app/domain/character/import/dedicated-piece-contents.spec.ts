// 専用の取り込みのコマの中身の単体テスト。
// コマの中身を、空の取り込みの中間の形に入れる処理を確かめる。
import { DedicatedPieceContents, importedCharacterOf } from '@axe/domain/character/import/dedicated-piece-contents';

/** 架空のコマの中身 */
const CONTENTS: DedicatedPieceContents = {
  name: '架空の冒険者',
  color: '#123456',
  dicebot: 'Arianrhod',
  sections: [{ label: '基本', groups: [] }],
  commands: '//--- 判定\n2D6 判定',
};

describe('専用の取り込みのコマの中身（仕様書「取り込んだコマの名前と色」）', () => {
  it('コマの名前・色・ダイスボット・欄・パレットを入れ、取り込み元の形式を書く', () => {
    const imported = importedCharacterOf('charasheet', CONTENTS);
    expect(imported.name).toBe('架空の冒険者');
    expect(imported.color).toBe('#123456');
    expect(imported.dicebot).toBe('Arianrhod');
    expect(imported.sections).toEqual([{ label: '基本', groups: [] }]);
    expect(imported.commands).toBe('//--- 判定\n2D6 判定');
    expect(imported.sourceFormat).toBe('charasheet');
  });

  it('中間の形のリソース・パラメータ・メモ・参照元は、空のまま使わない', () => {
    const imported = importedCharacterOf('ytsheet', CONTENTS);
    expect([imported.statuses, imported.params, imported.memo, imported.externalUrl]).toEqual([[], [], '', '']);
    expect(imported.sourceFormat).toBe('ytsheet');
  });
});
