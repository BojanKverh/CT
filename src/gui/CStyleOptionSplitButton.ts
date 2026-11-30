/** @module GUI/CStyleOptionSplitButton */
import { CStyleOptionPushButton } from "./CStyleOptionPushButton.js";

/**
 * Painting state for the independent main and menu parts of a split button.
 *
 * Extends push-button presentation with menu-area width and independent hover/pressed states for the main
 * and trailing arrow regions. The split button fills these fields before calling its style renderer.
 *
 * Draw each region according to its own state so opening the menu does not look like activating the main
 * action. The option shares the push-button text/icon conventions; it does not contain menu ownership or
 * execute either operation.
 */
export class CStyleOptionSplitButton extends CStyleOptionPushButton {
    /** Logical width reserved for the independent menu region. */
    menuWidth = 0;
    /** Whether the main action region is pressed. */
    mainDown = false;
    /** Whether the menu region is pressed. */
    menuDown = false;
    /** Whether the pointer is over the main action region. */
    mainHovered = false;
    /** Whether the pointer is over the menu region. */
    menuHovered = false;

    /**
    * Copies the paint options from other, or initializes the default appearance when other is null.
    */
    constructor(other: CStyleOptionSplitButton | null = null) {
        super(other);
        if (other === null) return;
        this.menuWidth = other.menuWidth;
        this.mainDown = other.mainDown;
        this.menuDown = other.menuDown;
        this.mainHovered = other.mainHovered;
        this.menuHovered = other.menuHovered;
    }
}
