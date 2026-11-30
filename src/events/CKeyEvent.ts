/** @module Events/CKeyEvent */
import { CEvent, CEventType } from "./CEvent.js";

/**
 * Event describing a keyboard key press or release.
 *
 * Read key() for the logical browser key value, such as Enter, ArrowLeft or a printable character, and
 * code() when the physical key position matters. Modifier accessors include AltGraph so text entry can be
 * distinguished from command shortcuts.
 *
 * Widgets receive this event through toolkit dispatch after external DOM controls have been excluded.
 * Accept keys handled by the control and ignore unrelated ones. Native composition/text updates can use
 * the application's text-input integration, so a key event is not a complete representation of every text
 * edit.
 */
export class CKeyEvent extends CEvent {
	#m_key: string;
	#m_code: string;
	#m_ctrl: boolean;
	#m_shift: boolean;
	#m_alt: boolean;
	#m_meta: boolean;
	#m_altGraph: boolean;

    /** Creates a keyboard event.
    * @param type Keyboard event type.
    * @param key Key value reported by the browser.
    * @param ctrl Whether Control is pressed.
    * @param shift Whether Shift is pressed.
    * @param alt Whether Alt is pressed.
    * @param meta Whether Meta is pressed.
    * @param code Physical key code reported by the browser.
    * @param altGraph Whether AltGraph is active.
    */
    constructor(type: CEventType, key: string, ctrl = false,
		shift = false, alt = false, meta = false, code: string = "", altGraph = false) {
		super(type);

		this.#m_key = key;
		this.#m_code = code;
		this.#m_ctrl = ctrl;
		this.#m_shift = shift;
		this.#m_alt = alt;
		this.#m_meta = meta;
		this.#m_altGraph = altGraph;
	}

    /**
    * Returns the browser key identifier, such as ArrowLeft, Enter or a typed character.
    */
    key(): string {
		return this.#m_key;
	}

    /** Returns whether Control is pressed. */
    ctrl(): boolean {
		return this.#m_ctrl;
	}

    /** Returns whether Shift is pressed. */
    shift(): boolean {
		return this.#m_shift;
	}

    /** Returns whether Alt is pressed. */
    alt(): boolean {
		return this.#m_alt;
	}

    /** Returns whether Meta is pressed. */
    meta(): boolean {
		return this.#m_meta;
	}

    /** Returns the physical key code. */
    code(): string {
		return this.#m_code;
	}

    /**
    * Reports whether AltGraph was active for this key event.
    */
    altGraph(): boolean {
		return this.#m_altGraph;
	}
}