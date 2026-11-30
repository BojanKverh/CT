/** @module Widgets/CPopupWidget */
import { CApplication } from "../core/CApplication.js";
import { CFrameShape } from "../gui/CFrameStyle.js";
import { CFrame } from "./CFrame.js";
import { CPaletteColorRole } from "../gui/CPalette.js";
import { CPainter } from "../painting/CPainter.js";

/**
 * Base popup window registered with application stacking and focus restoration.
 *
 * Use as a base for transient canvas surfaces registered above ordinary windows, such as menus and
 * completion choices. open() registers/shows the popup and normally transfers focus; close() removes it
 * and restores preceding focus when applicable.
 *
 * open(false) keeps keyboard input with the original owner, which is important for typing while completion
 * suggestions remain visible. This exception does not bypass an unrelated modal dialog or a higher
 * focusing popup. Popup stacking/lifecycle differ from ordinary child visibility, so use open()/close()
 * instead of only show()/hide().
 */
export class CPopupWidget extends CFrame {
	#m_open = false;
    #m_takeFocus = true;

    /**
    * Initializes the control and its internal children in the supplied ownership hierarchy.
    */
    constructor() {
		super();
		this.setFrameShape(CFrameShape.Box);
		this.hide();
	}

    /**
    * Reports whether this popup is registered as open.
    */
    isOpen(): boolean {
		return this.#m_open;
	}

    /** @internal Whether opening this popup transfers keyboard ownership into it. */
    takesKeyboardFocus(): boolean { return this.#m_takeFocus; }

    /**
    * Registers and shows the popup, optionally transferring focus into it.
    */
    open(takeFocus = true): void {
		if (this.#m_open)
			return;

		this.#m_open = true;
        this.#m_takeFocus = takeFocus;

		CApplication.instance().registerPopupWidget(this);
		this.show();
		if (takeFocus)
			this.setFocus();
	}

    /**
    * Unregisters and hides the popup, restoring preceding focus when appropriate.
    */
    close(): void {
		if (!this.#m_open)
			return;

		this.#m_open = false;

		CApplication.instance().unregisterPopupWidget(this);
		this.hide();
	}

}
