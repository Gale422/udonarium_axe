/** 神我狩のシートのパス。シートの番号は英字と数字の 6 文字で、後ろに入力画面の `/edit` が付いてもよい */
const SHEET_PATH = /^\/kamigakari\/([0-9A-Za-z]{6})(?:\/edit)?\/?$/;

/**
 * つづりの神我狩のシートのアドレスから、同じサイトの、データ（JSON）を返すアドレスを作る。
 * @param url 見るアドレス
 * @returns データを返すアドレス。シートのアドレスでなければ undefined
 */
export function tsuduriDataUrlOf(url: URL): string | undefined {
  // サイトのアドレスは誰でも見られる所に書けないので、パスの形だけで見分ける
  const id = SHEET_PATH.exec(url.pathname)?.[1];
  if (id === undefined) return undefined;
  const dataUrl = new URL(`/api/kamigakari/${id}/json`, url.origin);
  const version = url.searchParams.get('log');
  if (version !== null) dataUrl.searchParams.set('log', version);
  return dataUrl.href;
}
