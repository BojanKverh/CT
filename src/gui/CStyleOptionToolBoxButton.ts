/** @module GUI/CStyleOptionToolBoxButton */
import { CStyleOptionButton } from "./CStyleOptionButton.js";
import { CStyleState } from "./CStyleOption.js";
import type { CToolBoxButton } from "../widgets/CToolBoxButton.js";

/**
 * Contains style information used to render a tool box button.
 *
 * Carries the page-header caption, current-page flag and inherited button state for a
 * {@link Widgets/CToolBoxButton!CToolBoxButton | CToolBoxButton}. Initialization includes hover and pressed feedback in addition to the base
 * widget state.
 *
 * A style can emphasize the active accordion header without querying or changing the tool box. Opening a
 * page and closing the previous one remain control behavior. The current flag identifies presentation
 * state, not an independently toggleable checkbox.
 */
export class CStyleOptionToolBoxButton extends CStyleOptionButton {
    /**
    * Caption painted by the style; an empty string draws no caption.
    */
    text = "";
    /**
    * Whether this heading belongs to the currently expanded toolbox page.
    */
    current = false;

    /**
    * Copies the paint options from other, or initializes default appearance when other is null.
    */
    constructor(other: CStyleOptionToolBoxButton | null = null) {
		super(other);

		if (other) {
			this.text = other.text;
			this.current = other.current;
		}
	}

    /**
    * Initializes this style option from the specified tool box button.
    *
    * @param button Button.
    */
    initFromToolBoxButton(button: CToolBoxButton): void {
		this.initFromButton(button);

		this.text = button.text();
		this.current = button.isCurrent();

		if (button.isHovered())
			this.state |= CStyleState.MouseOver;

		if (button.isDown())
			this.state |= CStyleState.Sunken;
	}
}