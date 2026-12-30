/** 吹き出しの色の始まりと、色設定の画面で自動に戻した吹き出しの色のテスト */
import { TestBed } from '@angular/core/testing';
import { CharacterMacroService } from '@axe/application/chat/character-macro.service';
import { ModalService } from '@axe/application/ui/modal.service';
import { SkinService } from '@axe/application/ui/skin.service';
import { GameCharacter } from '@axe/domain/character/game-character';
import { ChatTab } from '@axe/domain/chat/chat-tab';
import { PeerCursor } from '@axe/domain/peer/peer-cursor';
import { ChatColorSettingComponent } from '@axe/features/chat/chat-color-setting/chat-color-setting.component';
import { ChatSettingsEventHandlerService } from '@axe/features/chat/chat-settings-event-handler.service';
import { savedAttributes } from '@axe/testing/saved-attributes';
import { importSheetPiece } from '@axe/testing/sheet-import/screen-import';
import { TEST_PROVIDERS } from '@axe/testing/test-providers';
import { autoChatBubble } from '@axe/ui/pipes/chat-color-style.pipe';

/** 色設定で 255,255,255 を選んだ時に入る値 */
const WHITE = '#ffffff';
/** 発言の 3 色と、2 つのテーマの、全部の組 */
const COLORS = [0, 1, 2].flatMap((slot) => (['light', 'dark'] as const).map((theme) => ({ slot, theme })));

/**
 * 色設定の画面を開く。
 * @param piece 色を設定するコマ。null なら、プレイヤーの色設定を開く
 * @returns 色設定の画面
 */
function colorSettingOf(piece: GameCharacter | null): ChatColorSettingComponent {
  const setting = TestBed.createComponent(ChatColorSettingComponent).componentInstance;
  setting.tabletopObject = piece;
  return setting;
}

/**
 * 色設定の画面で、選んだ吹き出しの色を全部読む。
 * @param piece 色を設定するコマ。null なら、プレイヤーの色設定
 * @returns 吹き出しの色。自動の色は空の文字
 */
function bubblesOf(piece: GameCharacter | null): string[] {
  const setting = colorSettingOf(piece);
  return COLORS.map(({ slot, theme }) => setting.bubbleCode(slot, theme));
}

/** アックスを開く */
function openAxe(): void {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [...TEST_PROVIDERS, { provide: ModalService, useValue: { option: {} } }],
  });
  PeerCursor.createMyCursor();
  TestBed.inject(ChatSettingsEventHandlerService);
}

beforeEach(openAxe);

describe('吹き出しの色の仕様書「概要」「開いてすぐの吹き出しの色」', () => {
  it.each([
    ['新しいコマ', () => GameCharacter.create('試しのコマ', 1, '')],
    ['取り込んだコマ', () => importSheetPiece({ kind: 'character', data: { name: '試しのコマ' } })],
    ['プレイヤー', () => null],
  ])('%sは、3 色ともライトとダークの両方で、255,255,255 を選んだ状態で始まる', (_, ownerOf) => {
    expect(bubblesOf(ownerOf())).toEqual(COLORS.map(() => WHITE));
  });

  it('プレイヤーは、色を変えた後でも、アックスを開き直すと 255,255,255 に戻る', () => {
    const setting = colorSettingOf(null);
    for (const { slot, theme } of COLORS) setting.clearBubble(slot, theme);
    openAxe();

    expect(bubblesOf(null)).toEqual(COLORS.map(() => WHITE));
  });

  it('新しいコマの発言の吹き出しは、ライトとダークの両方で 255,255,255 になる', () => {
    const tab = new ChatTab();
    tab.initialize();
    const piece = GameCharacter.create('試しのコマ', 1, '');
    const message = TestBed.inject(CharacterMacroService).send(piece, 'こんにちは', { tab });

    expect([message?.messBubbleLight, message?.messBubbleDark]).toEqual([WHITE, WHITE]);
  });
});

describe('吹き出しの色の仕様書「自動に戻した吹き出しの色」', () => {
  it('自動に戻すと、コマもプレイヤーも、3 色ともライトとダークの両方で、文字色から自動で決まる色になる', () => {
    const skin = TestBed.inject(SkinService);
    for (const setting of [colorSettingOf(GameCharacter.create('試しのコマ', 1, '')), colorSettingOf(null)]) {
      for (const { slot, theme } of COLORS) {
        setting.clearBubble(slot, theme);

        const auto = autoChatBubble(setting.chatColorCode(slot), theme, skin.toneOf(theme));
        expect(setting.shownBubble(slot, theme), `${slot} 番の色の ${theme}`).toBe(auto);
      }
    }
  });

  it('自動に戻したコマは、保存して開き直しても、自動のまま', () => {
    const piece = GameCharacter.create('試しのコマ', 1, '');
    const setting = colorSettingOf(piece);
    for (const { slot, theme } of COLORS) setting.clearBubble(slot, theme);
    const reopened = GameCharacter.create('試しのコマ', 1, '');
    reopened.parseAttributes(savedAttributes(piece.toAttributes()));

    expect(bubblesOf(reopened)).toEqual(COLORS.map(() => ''));
  });
});
