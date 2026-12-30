/** 操作マニュアルのサイドバーのテスト。架空の群とページで確かめる */
import { operationManualSidebar } from './manual-sidebar.ts';

const UPSTREAM = [
  { text: '使いかた', link: '/manual/' },
  { text: '群ア', items: [{ text: '元1', link: '/manual/1' }], collapsed: true },
  { text: '群イ', items: [{ text: '元2', link: '/manual/2' }] },
];

describe('このフォークの機能のページの分け方', () => {
  it('機能のページは、同じ群のフォーク元のページの後ろに足し、ほかはフォーク元のままにする', () => {
    const page = { text: '足した1', link: '/fork-manual/1' };

    expect(operationManualSidebar(UPSTREAM, [{ ...page, group: '群ア' }])).toEqual([
      UPSTREAM[0],
      { text: '群ア', items: [{ text: '元1', link: '/manual/1' }, page], collapsed: true },
      UPSTREAM[2],
    ]);
  });

  it.each(['群ウ', '使いかた'])('フォーク元の群にない名前「%s」のページがあると、その題を示して止める', (group) => {
    expect(() => operationManualSidebar(UPSTREAM, [{ group, text: '足した1', link: '/fork-manual/1' }])).toThrow(
      '足した1'
    );
  });
});
