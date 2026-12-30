/** このサーバーの利用ガイドのテスト。サイトを一時フォルダに作り、できたページを確かめる */
import { globSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { build, type DefaultTheme } from 'vitepress';

import upstream from '../../.vitepress/config.ts';
import { FEATURE_LIST_PAGE, FORK_PAGES, MANUAL_PATH } from './catalog.ts';
import config from './config.ts';

const website = resolve(import.meta.dirname, '../..');
const upstreamTheme = upstream.themeConfig as DefaultTheme.Config;
const upstreamSidebar = upstreamTheme.sidebar as Record<string, DefaultTheme.SidebarItem[]>;

let outDir: string;
/** 作ったページの HTML。鍵は、利用ガイドの中のファイルのパス */
let pages: Map<string, string>;

/**
 * フォルダの下の、拡張子が同じファイルを挙げる。
 * @param folder フォルダ
 * @param extension 拡張子
 * @returns フォルダからの、「/」区切りのパス
 */
function filesUnder(folder: string, extension: string): string[] {
  const paths = globSync(`**/*.${extension}`, { cwd: folder, exclude: ['**/node_modules'] });
  return paths.map((path) => path.replaceAll('\\', '/'));
}

/**
 * 利用ガイドの中のパスにあるページの HTML を読む。
 * @param link 利用ガイドの中のパス
 * @returns ページの HTML。ページがなければ undefined
 */
function pageAt(link: string): string | undefined {
  return pages.get(`${link.replace(/\/$/, '/index').slice(1)}.html`);
}

/**
 * 利用ガイドの中のパスを、アプリのサイトの中のパスにする。
 * @param link 利用ガイドの中のパス
 * @returns アプリのサイトの中のパス
 */
function hrefOf(link: string): string {
  return `/docs${link}`;
}

/**
 * 条件に合う HTML のページを挙げる。
 * @param matches ページの HTML が条件に合うかを見る関数
 * @returns 利用ガイドの中のファイルのパス
 */
function pagesWhere(matches: (html: string) => boolean): string[] {
  return [...pages].filter(([, html]) => matches(html)).map(([path]) => path);
}

/**
 * 上のナビの項目が、選ばれた状態のページかを見る。
 * @param html ページの HTML
 * @param link 上のナビの項目のリンク先
 * @returns 選ばれた状態なら true
 */
function isActiveInNav(html: string, link: string): boolean {
  return new RegExp(`class="[^"]*\\bVPNavBarMenuLink\\b[^"]*\\bactive\\b[^"]*" href="${hrefOf(link)}"`).test(html);
}

/**
 * サイドバーの、群の名前とリンク先を、並び順に読む。
 * @param html サイドバーのあるページの HTML
 * @returns 群の名前とリンク先
 */
function sidebarOf(html: string): string[] {
  const sidebar = html.match(/<aside class="VPSidebar.*?<\/aside>/s)![0];
  return [...sidebar.matchAll(/<h2[^>]*>(.*?)<\/h2>|<a [^>]*href="([^"]+)"/g)].map(([, group, href]) => group ?? href);
}

/**
 * ページの本文の HTML を読む。
 * @param html ページの HTML
 * @returns 本文の HTML
 */
function bodyOf(html: string): string {
  return html.match(/<main[^>]*>(.*?)<\/main>/s)![1];
}

/**
 * ページの題を読む。
 * @param html ページの HTML
 * @returns ページの題
 */
function titleOf(html: string): string {
  return html.match(/<h1[^>]*>(.*?) *<a/s)![1];
}

beforeAll(async () => {
  outDir = mkdtempSync(join(tmpdir(), 'hosted-guide-'));
  await build(join(website, 'hosted-guide'), { outDir });
  pages = new Map(filesUnder(outDir, 'html').map((path) => [path, readFileSync(join(outDir, path), 'utf8')]));
}, 180_000);

afterAll(() => rmSync(outDir, { recursive: true, force: true }));

describe('このサーバーの利用ガイドの公開', () => {
  it('アプリのビルドの出力の中の、/docs/ のパスに当たるフォルダに作る', () => {
    expect(config.base).toBe('/docs/');
    expect(resolve(website, 'hosted-guide', config.outDir!)).toBe(resolve(website, '../dist/docs'));
  });

  it('フォーク元の利用ガイドのページを、フォーク元と同じ並びで全部作る', () => {
    const sources = filesUnder(website, 'md').map((path) => path.replace(/md$/, 'html'));

    expect(sources).toContain('manual/index.html');
    expect(sources.filter((path) => !pages.has(path))).toEqual([]);
  });
});

describe('このサーバーの利用ガイドの見た目', () => {
  it('上書きしない設定は、フォーク元のまま使う', () => {
    const { nav: _nav, sidebar: _sidebar, socialLinks: _links, editLink: _edit, ...kept } = upstreamTheme;
    const { title, description, lang, markdown, cleanUrls, lastUpdated } = upstream;

    expect(config).toMatchObject({ title, description, lang, markdown, cleanUrls, lastUpdated, themeConfig: kept });
  });

  it('フォーク元の配色と部品の書き方を使う', () => {
    const styles = filesUnder(join(outDir, 'assets'), 'css').map((path) => readFileSync(join(outDir, 'assets', path)));

    // フォーク元の見た目だけが持つ、手順の番号の書き方
    expect(styles.join('\n')).toContain('.axe-step-number');
  });

  it('GitHub へのリンクと、ページを編集するリンクと、共有したときに出る表示を、どのページにも出さない', () => {
    const editText = upstreamTheme.editLink!.text!;

    expect(pagesWhere((html) => html.includes('VPSocialLink') || html.includes(editText))).toEqual([]);
    expect(pagesWhere((html) => /property="og:|name="twitter:|rel="canonical"/.test(html))).toEqual([]);
  });

  it('ブラウザのタブのアイコンは、どのページでもアプリのアイコンにする', () => {
    const iconsOf = (html: string) =>
      [...html.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)].map(([, href]) => href);

    expect(new Set([...pages.values()].map((html) => iconsOf(html).join(' ')))).toEqual(
      new Set(['/favicon.svg /assets/icons/icon-180.png'])
    );
  });
});

describe('このフォークの機能のページの分け方', () => {
  it('操作マニュアルのサイドバーの、機能に合う群の、フォーク元のページの後ろに並べる', () => {
    const expected = upstreamSidebar[MANUAL_PATH].flatMap(({ text, link, items }) => {
      const added = FORK_PAGES.filter(({ group }) => group === text);
      return items ? [text, ...[...items, ...added].map((page) => hrefOf(page.link!))] : [hrefOf(link!)];
    });

    for (const { link } of [{ link: MANUAL_PATH }, ...FORK_PAGES]) {
      expect(sidebarOf(pageAt(link)!), link).toEqual(expected);
    }
  });

  it('上のナビの「操作マニュアル」は、操作マニュアルのページと、このフォークの機能のページで選ばれた状態にする', () => {
    const manualPages = [...pages.keys()].filter((path) => /^(fork-)?manual\//.test(path));

    expect(pagesWhere((html) => isActiveInNav(html, MANUAL_PATH))).toEqual(manualPages);
  });
});

describe('このフォークの機能のページ', () => {
  it('一覧データにあるページと、作ったページが、ちょうど同じ', () => {
    const built = [...pages.keys()].filter((path) => path.startsWith('fork-manual/'));

    expect(FORK_PAGES.map(({ link }) => `${link.slice(1)}.html`).sort()).toEqual(built.sort());
  });

  it.each(FORK_PAGES)('「$text」のリンクは、このサイトの中のページと、そこにある見出しを指す', ({ link }) => {
    const urls = [...bodyOf(pageAt(link)!).matchAll(/href="([^"]+)"/g)].map(
      ([, href]) => new URL(href, `https://this-site.example${hrefOf(link)}`)
    );
    const inside = urls.filter(({ host }) => host === 'this-site.example');
    const broken = inside.filter(({ pathname, hash }) => {
      const page = pathname.startsWith('/docs/') ? pageAt(pathname.slice('/docs'.length)) : undefined;
      return !page || (hash && !page.includes(` id="${decodeURIComponent(hash.slice(1))}"`));
    });

    expect(inside.length).toBeGreaterThan(0);
    expect(broken.map(({ href }) => decodeURIComponent(href))).toEqual([]);
    // フォーク元が公開している利用ガイド
    expect(urls.filter(({ host }) => host === 'xelltis.github.io')).toEqual([]);
  });
});

describe('フォーク元の機能を変えた機能のページ', () => {
  it.each(FORK_PAGES.filter(({ changes }) => changes))(
    '「$text」は、操作マニュアルの、その機能の説明へリンクする',
    ({ link, changes }) => {
      expect(bodyOf(pageAt(link)!)).toMatch(new RegExp(`href="${hrefOf(changes!)}["#]`));
    }
  );
});

describe('このフォークの機能の一覧のページ', () => {
  it('「カスタマイズ」のページに、機能のページを全部、操作マニュアルの群に分けて、題とリンクで並べる', () => {
    const html = pageAt(FEATURE_LIST_PAGE.link)!;
    const items = /<h2[^>]*><span>(.*?)<\/span>|<li><a href="([^"]+)">(.*?)<\/a>/g;
    const listed = [...bodyOf(html).matchAll(items)].map(([, group, href, text]) => group ?? `${text} ${href}`);
    const expected = upstreamSidebar[MANUAL_PATH].flatMap(({ text }) => {
      const links = FORK_PAGES.filter(({ group }) => group === text).map(({ link }) => link);
      return links.length > 0 ? [text, ...links.map((link) => `${titleOf(pageAt(link)!)} ${hrefOf(link)}`)] : [];
    });

    expect(titleOf(html)).toBe('カスタマイズ');
    expect(listed).toEqual(expected);
  });

  it('リリースノートのサイドバーで「一覧」の上に置き、開いている間は上のナビの「リリースノート」を選ばれた状態にする', () => {
    const html = pageAt(FEATURE_LIST_PAGE.link)!;
    const [group, ...links] = sidebarOf(pageAt('/release-notes/')!);

    expect([group, ...links.slice(0, 2)]).toEqual([
      'リリースノート',
      hrefOf(FEATURE_LIST_PAGE.link),
      hrefOf('/release-notes/'),
    ]);
    expect(sidebarOf(html)).toEqual([group, ...links]);
    expect(isActiveInNav(html, '/release-notes/')).toBe(true);
  });
});

describe('アプリの機能ガイドの「マニュアル」のリンク', () => {
  it('利用ガイドの操作マニュアルのページを指す', () => {
    const featureCatalog = readFileSync(resolve(website, '../src/app/domain/ui/feature-catalog.ts'), 'utf8');

    expect(featureCatalog).toContain(`MANUAL_URL = '${hrefOf(MANUAL_PATH)}'`);
    expect(pageAt(MANUAL_PATH)).toBeDefined();
  });
});
