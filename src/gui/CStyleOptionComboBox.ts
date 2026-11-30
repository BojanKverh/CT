/** @module GUI/CStyleOptionComboBox */
import { CStyleOption, CStyleState } from "./CStyleOption.js";
import type { CComboBox } from "../widgets/CComboBox.js";

/**
 * Contains style information used to render a combo box.
 *
 * Adds arrow-hover information and the combo box's pressed state to the common widget drawing snapshot.
 * initFromComboBox() supplies the frame and arrow renderer with the current palette, rectangle and
 * interaction flags.
 *
 * This option describes the outer control, not a copy of its item list or completion model. Item
 * selection, editable text and popup lifetime stay in {@link Widgets/CComboBox!CComboBox | CComboBox}. Use it to theme the combo's
 * surface without implementing a second selection mechanism in the style.
 */
export class CStyleOptionComboBox extends CStyleOption {
    /**
    * Whether the pointer is over the drop-down arrow rather than the text editor.
    */
    arrowHovered = false;

    /**
    * Copies the paint options from other, or initializes default appearance when other is null.
    */
    constructor(other: CStyleOptionComboBox | null = null) {
		super(other);

		if (other === null)
			return;

		this.arrowHovered = other.arrowHovered;
	}

    /**
    * Initializes this style option from the specified combo box.
    *
    * @param comboBox Combo box.
    */
    initFromComboBox(comboBox: CComboBox): void {
		this.initFrom(comboBox);

		this.arrowHovered = comboBox.isArrowHovered();

		if (comboBox.isDown())
			this.state |= CStyleState.Sunken;
	}
}