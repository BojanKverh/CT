/** @module Layouts/CVBoxLayout */
import { CBoxLayout, CBoxLayoutDirection } from "./CBoxLayout.js";

/**
 * Box layout that arranges its items vertically from top to bottom.
 *
 * Use this convenience {@link Layouts/CBoxLayout!CBoxLayout | CBoxLayout} for a vertical sequence of controls or nested layout containers.
 * A common arrangement adds an explanatory label, a main panel with positive stretch, and a compact action
 * row.
 *
 * The inherited addWidget() signature is (widget, stretch, alignment), so stretching applies along the
 * vertical axis. Child height-for-width calculations allow wrapped text and responsive forms to contribute
 * a suitable preferred height. Install the layout with setLayout(); use addStretch() for intentionally
 * empty flexible space.
 */
export class CVBoxLayout extends CBoxLayout {
    /** Creates a top-to-bottom vertical box layout. */
    constructor() {
		super(CBoxLayoutDirection.TopToBottom);
	}
}
