/** 操作マニュアルのサイドバー */
import type { DefaultTheme } from 'vitepress';

import type { ForkPage } from './catalog.ts';

/**
 * フォーク元の操作マニュアルのサイドバーの群ごとに、その群のこのフォークの機能のページを後ろに足す。
 * @param upstreamItems フォーク元の操作マニュアルのサイドバー
 * @param pages このフォークの機能のページ
 * @returns ページを足したサイドバー
 * @throws {Error} ページの群が、フォーク元の操作マニュアルのサイドバーにないとき
 */
export function operationManualSidebar(
  upstreamItems: readonly DefaultTheme.SidebarItem[],
  pages: readonly ForkPage[]
): DefaultTheme.SidebarItem[] {
  const groups = upstreamItems.filter((item) => item.items).map((item) => item.text);
  const strays = pages.filter((page) => !groups.includes(page.group));
  // 黙って進むと、そのページがサイドバーに出ないまま公開される
  if (strays.length > 0) {
    throw new Error(`操作マニュアルのサイドバーにない群のページ: ${strays.map(({ text }) => text).join('、')}`);
  }
  return upstreamItems.map((item) => {
    const added = pages.filter((page) => page.group === item.text).map(({ text, link }) => ({ text, link }));
    return added.length > 0 ? { ...item, items: [...item.items!, ...added] } : item;
  });
}
