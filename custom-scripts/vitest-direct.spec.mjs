/** Vitest をシェルを通さずに動かす処理のテスト */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

import { runVitestDirectly } from './vitest-direct.mjs';

vi.mock('node:child_process', () => ({ spawnSync: vi.fn(() => ({ status: 3 })) }));

describe('Vitest をシェルを通さずに動かす処理', () => {
  it('Windows では、渡したテストのファイルだけを流し、終了コードを返す', () => {
    expect(runVitestDirectly(['a.spec.ts', 'b.spec.ts'], 'win32')).toBe(3);

    const [program, [entry, ...args]] = vi.mocked(spawnSync).mock.lastCall;
    expect(program).toBe(process.execPath);
    expect(existsSync(entry)).toBe(true);
    expect(args).toEqual(['run', 'a.spec.ts', 'b.spec.ts']);
  });

  it.each([
    ['Windows でない', 'linux', 'a.spec.ts'],
    ['コマンドが長さの上限を超える', 'win32', 'a'.repeat(32_000)],
  ])('%s時は、流さずに null を返す', (_, platform, spec) => {
    vi.mocked(spawnSync).mockClear();

    expect(runVitestDirectly([spec], platform)).toBeNull();
    expect(spawnSync).not.toHaveBeenCalled();
  });
});
