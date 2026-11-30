/** @module GUI/CStyleOptionFrame */
import { CStyleOption } from "./CStyleOption.js";
import { CFrameShape, CFrameShadow } from "./CFrameStyle.js";
import type { CFrame } from "../widgets/CFrame.js";

/**
 * Contains style information used to render a frame.
 *
 * Describes frame shape, shadow and line widths in addition to the common widget rectangle and palette.
 * initFromFrame() copies the values needed by {@link GUI/CStyle!CStyle | CStyle}.drawFrame().
 *
 * This option is useful when rendering boxes, panels and separator lines without embedding a specific
 * frame implementation in the widget. Frame content insets are calculated by {@link Widgets/CFrame!CFrame | CFrame}; painting a
 * different border does not automatically change the child's layout geometry.
 */
export class CStyleOptionFrame extends CStyleOption {
    /**
    * Outline geometry chosen from CFrameShape, such as a box or panel.
    */
    frameShape = CFrameShape.NoFrame;
    /**
    * Flat, raised or sunken edge treatment selected from CFrameShadow.
    */
    frameShadow = CFrameShadow.Plain;
    /**
    * Returns the line width used by the style.
    */
    lineWidth = 1;
    /**
    * Returns the mid line width used by the style.
    */
    midLineWidth = 0;

    /**
    * Copies the paint options from other, or initializes default appearance when other is null.
    */
    constructor(other: CStyleOptionFrame | null = null) {
		super(other);

		if (other) {
			this.frameShape = other.frameShape;
			this.frameShadow = other.frameShadow;
			this.lineWidth = other.lineWidth;
			this.midLineWidth = other.midLineWidth;
		}
	}

    /**
    * Initializes this style option from the specified frame.
    *
    * @param frame Frame.
    */
    initFromFrame(frame: CFrame): void {
		this.initFrom(frame);

		this.frameShape = frame.frameShape();
		this.frameShadow = frame.frameShadow();
		this.lineWidth = frame.lineWidth();
		this.midLineWidth = frame.midLineWidth();
	}
}