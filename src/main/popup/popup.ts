import { BrowserWindow, ipcMain } from 'electron';

export class PopupManager {
  private window: BrowserWindow;
  private position: { x: number; y: number } = { x: 0, y: 0 };

  constructor(window: BrowserWindow) {
    this.window = window;

    // Listen for mouse position from renderer
    ipcMain.on('popup:motion', (_event, x: number, y: number) => {
      this.position = { x, y };
    });

    // Close popup when it loses focus (click outside)
    this.window.on('blur', () => {
      if (this.window.isVisible()) {
        this.window.hide();
      }
    });

    // Also hide when the user presses the window close button or Alt+F4
    this.window.on('close', (e) => {
      e.preventDefault();
      this.window.hide();
    });
  }

  showAt(x: number, y: number): void {
    this.position = { x, y };
    // Move window to position first, then show and focus
    this.window.setPosition(x, y, false);
    this.window.show();
    // Re-assert after mapping — the window manager's placement policy can
    // override the pre-show position on a fresh map.
    this.window.setPosition(x, y, false);
    this.window.focus();
    // Force focus on Wayland where .focus() may not work
    this.window.setAlwaysOnTop(true);
    this.window.moveTop();
    this.notifyShown();
  }

  showCurrentPosition(): void {
    this.window.show();
    this.window.focus();
    this.window.moveTop();
    this.notifyShown();
  }

  /**
   * Tell the renderer to reset and reload its list. It also listens for
   * `visibilitychange`, but that event is not dependable for a hide()/show()
   * window on every platform (notably after sleep/wake on macOS and Linux),
   * which left the popup showing the list from its previous opening.
   */
  private notifyShown(): void {
    if (!this.window.isDestroyed()) {
      this.window.webContents.send('popup:shown');
    }
  }

  close(): void {
    this.window.hide();
  }

  getPosition(): { x: number; y: number } {
    return this.position;
  }

  getWindow(): BrowserWindow {
    return this.window;
  }
}