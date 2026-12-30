import { detectImportFetchPlan } from '@axe/domain/character/import/import-source';

describe('つづりのアドレス（神我狩の仕様書「取り込むシート」）', () => {
  const SITE = 'https://tsuduri.example.invalid';

  it.each([
    [`${SITE}/kamigakari/Test01`, `${SITE}/api/kamigakari/Test01/json`],
    [`  ${SITE}/kamigakari/Test01/edit/ \n`, `${SITE}/api/kamigakari/Test01/json`],
    [`${SITE}/kamigakari/Test01?other=1&log=2026-01-02#memo`, `${SITE}/api/kamigakari/Test01/json?log=2026-01-02`],
    ['http://localhost:5173/kamigakari/Test01', 'http://localhost:5173/api/kamigakari/Test01/json'],
  ])('%j を貼ると、%s からデータを取ってくる', (pasted, url) => {
    expect(detectImportFetchPlan(pasted)).toEqual({ kind: 'fetch', service: 'tsuduri', url });
  });

  it.each(['/kamigakari/Test0', '/kamigakari/Test012', '/kamigakari/Test-1', '/ar2e/Test01', '/kamigakari/Test01/x'])(
    'パスが %s のアドレスは、つづりのシートとみなさない',
    (path) => {
      expect(detectImportFetchPlan(`${SITE}${path}`)).toEqual({ kind: 'unsupported', service: 'unknown' });
    }
  );

  it('ほかのサイトのアドレスは、パスが同じ形でも、そのサイトのシートとして取ってくる', () => {
    expect(detectImportFetchPlan('https://charasheet.vampire-blood.net/kamigakari/Test01')).toMatchObject({
      service: 'charasheet',
    });
  });
});
