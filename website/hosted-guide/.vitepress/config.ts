/** このサーバーの利用ガイドの設定。フォーク元の利用ガイドの設定を土台に、このサーバーに合わない所だけを上書きする */
import { type DefaultTheme, defineConfig, type HeadConfig } from 'vitepress';

import upstream from '../../.vitepress/config.ts';
import { GUIDE_PATH } from '../guide-path.mjs';
import { FEATURE_LIST_PAGE, FORK_PAGES, FORK_PAGES_PATH, MANUAL_PATH } from './catalog.ts';
import { operationManualSidebar } from './manual-sidebar.ts';

const RELEASE_NOTES_PATH = '/release-notes/';

const upstreamTheme = upstream.themeConfig as DefaultTheme.Config;
const upstreamSidebar = upstreamTheme.sidebar as Record<string, DefaultTheme.SidebarItem[]>;
const manualSidebar = operationManualSidebar(upstreamSidebar[MANUAL_PATH], FORK_PAGES);
const [releaseNotes, ...otherReleaseNotes] = upstreamSidebar[RELEASE_NOTES_PATH];

const appIcons: HeadConfig[] = [
  ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
  ['link', { rel: 'apple-touch-icon', href: '/assets/icons/icon-180.png' }],
];

export default defineConfig({
  ...upstream,
  srcDir: '..',
  base: GUIDE_PATH,
  outDir: `../../dist${GUIDE_PATH}`,
  // フォーク元のキャッシュのフォルダの下は、git と書式の検査の対象から外れている
  cacheDir: '../.vitepress/cache/hosted-guide',
  // 共有したときに出る表示は、公開先のアドレスを書かないと作れない
  transformPageData: undefined,
  head: [...appIcons, ...(upstream.head ?? []).filter(([tag]) => tag !== 'link')],
  themeConfig: {
    ...upstreamTheme,
    nav: upstreamTheme.nav!.map((item) =>
      'link' in item && item.link === MANUAL_PATH
        ? { ...item, activeMatch: `^(${MANUAL_PATH}|${FORK_PAGES_PATH})` }
        : item
    ),
    sidebar: {
      ...upstreamSidebar,
      [MANUAL_PATH]: manualSidebar,
      [FORK_PAGES_PATH]: manualSidebar,
      [RELEASE_NOTES_PATH]: [
        { ...releaseNotes, items: [FEATURE_LIST_PAGE, ...releaseNotes.items!] },
        ...otherReleaseNotes,
      ],
    },
    socialLinks: undefined,
    editLink: undefined,
  },
});
