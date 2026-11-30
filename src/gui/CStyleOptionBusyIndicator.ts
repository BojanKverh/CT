/** @module GUI/CStyleOptionBusyIndicator */
import { CStyleOption } from "./CStyleOption.js";

/**
 * Painting state for an indeterminate progress indicator.
 *
 * Provides the running flag and current animation angle for an indeterminate spinner, plus base geometry
 * and palette. {@link Widgets/CBusyIndicator!CBusyIndicator | CBusyIndicator} updates this state from its shared animation driver.
 *
 * A renderer should use the angle to draw one frame and avoid starting timers itself. Stopped or
 * hidden-state behavior belongs to the indicator. The snapshot contains no task progress or cancellation
 * state.
 */
export class CStyleOptionBusyIndicator extends CStyleOption {
    /** Whether busy-animation feedback is running. */
    running = false;
    /** Current rotation angle used by the busy indicator. */
    angle = 0;
    /**
    * Copies the paint options from other, or initializes the default appearance when other is null.
    */
    constructor(other: CStyleOptionBusyIndicator | null = null) {
        super(other);
        if (other !== null) { this.running = other.running; this.angle = other.angle; }
    }
}
