/** @module Layouts/CHBoxLayout */
import { CBoxLayout, CBoxLayoutDirection } from "./CBoxLayout.js";

/**
 * Box layout that arranges its items horizontally from left to right.
 *
 * Use this convenience {@link Layouts/CBoxLayout!CBoxLayout | CBoxLayout} for a horizontal row of controls, such as dialog action buttons
 * or a label beside an editor. Add widgets in visual order; addStretch() can separate leading actions from
 * trailing actions without a dummy widget.
 *
 * The inherited addWidget() signature is (widget, stretch, alignment). Stretch controls horizontal
 * allocation, while vertical filling/alignment still follows the control's policy and bounds. Install the
 * layout on a containing widget; use {@link Layouts/CVBoxLayout!CVBoxLayout | CVBoxLayout} for a vertical sequence and {@link Layouts/CFlowLayout!CFlowLayout | CFlowLayout}
 * when rows should wrap.
 */
export class CHBoxLayout extends CBoxLayout {
    /** Creates a left-to-right horizontal box layout. */
    constructor() {
		super(CBoxLayoutDirection.LeftToRight);
	}
}
