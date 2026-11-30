/** @module GUI/CStyleOptionRadioButton */
import { CStyleOptionButton } from "./CStyleOptionButton.js";
import type { CRadioButton } from "../widgets/CRadioButton.js";

/**
 * Contains style information used to render a radio button.
 *
 * Supplies the radio caption and shared button-state flags to the radio renderer. initFromRadioButton()
 * records the source control's checked state alongside geometry, font and palette.
 *
 * Use the snapshot to render the indicator and label consistently with other controls. Exclusive selection
 * is handled by the button/group logic, not the option object, so drawing one radio must not change the
 * state of its peers.
 */
export class CStyleOptionRadioButton extends CStyleOptionButton {
    /**
    * Caption painted by the style; an empty string draws no caption.
    */
    text = "";

    /**
    * Copies the paint options from other, or initializes the default appearance when other is null.
    */
    constructor(other: CStyleOptionRadioButton | null = null) {
		super(other);

		if (other === null)
			return;

		this.text = other.text;
	}

    /**
    * Initializes this style option from the specified radio button.
    *
    * @param radioButton Radio button.
    */
    initFromRadioButton(radioButton: CRadioButton): void {
		this.initFromButton(radioButton);
		this.text = radioButton.text();
	}
}