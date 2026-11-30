/** @module GUI/CStyleOptionCheckBox */
import { CStyleOptionButton } from "./CStyleOptionButton.js";
import type { CCheckBox } from "../widgets/CCheckBox.js";

/**
 * Contains style information used to render a check box.
 *
 * Contains the checkbox caption and inherited checked/enabled/focus flags used by {@link GUI/CStyle!CStyle | CStyle}.drawCheckBox(). Initialize it with initFromCheckBox() before drawing a custom checkbox surface.
 *
 * The On flag represents the boolean check state. This rendering option does not introduce a tri-state
 * data model or implement toggling; {@link Widgets/CCheckBox!CCheckBox | CCheckBox} handles input and emits its state signals. Use the
 * supplied palette so checked and disabled appearances remain theme-aware.
 */
export class CStyleOptionCheckBox extends CStyleOptionButton {
    /**
    * Caption painted by the style; an empty string draws no caption.
    */
    text = "";

    /**
    * Copies the paint options from other, or initializes the default appearance when other is null.
    */
    constructor(other: CStyleOptionCheckBox | null = null) {
		super(other);

		if (other === null)
			return;

		this.text = other.text;
	}

    /**
    * Initializes this style option from the specified check box.
    *
    * @param checkBox Check box.
    */
    initFromCheckBox(checkBox: CCheckBox): void {
		this.initFromButton(checkBox);
		this.text = checkBox.text();
	}
}