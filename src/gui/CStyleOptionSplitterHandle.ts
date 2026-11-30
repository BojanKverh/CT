/** @module GUI/CStyleOptionSplitterHandle */
import { CStyleOption } from "./CStyleOption.js";
import { COrientation } from "./COrientation.js";
import type { CSplitterHandle } from "../widgets/CSplitterHandle.js";

/**
 * Contains style information used to render a splitter handle.
 *
 * Adds the splitter arrangement orientation to the common handle paint context. initFromSplitterHandle()
 * captures the orientation and current widget state for {@link GUI/CStyle!CStyle | CStyle}.drawSplitterHandle().
 *
 * The orientation describes which axis the splitter divides, not an instruction to resize children during
 * painting. Mouse dragging, arrow-key movement and pane constraints stay in {@link Widgets/CSplitterHandle!CSplitterHandle | CSplitterHandle}
 * /{@link Widgets/CSplitter!CSplitter | CSplitter}. Draw the grip and focus feedback within the option's rectangle.
 */
export class CStyleOptionSplitterHandle extends CStyleOption {
    /**
    * Axis along which the style lays out and paints this control.
    */
    orientation = COrientation.Horizontal;

    /**
    * Copies the paint options from other, or initializes the default appearance when other is null.
    */
    constructor(other: CStyleOptionSplitterHandle | null = null) {
		super(other);

		if (other)
			this.orientation = other.orientation;
	}

    /**
    * Initializes this style option from the specified splitter handle.
    *
    * @param handle Handle.
    */
    initFromSplitterHandle(handle: CSplitterHandle): void {
		this.initFrom(handle);

		this.orientation = handle.orientation();
	}
}