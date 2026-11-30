/** @module GUI/CStyleOptionSizeGrip */
import { CStyleOption } from "./CStyleOption.js";
import type { CSizeGrip } from "../widgets/CSizeGrip.js";

/**
 * Contains style information used to render a size grip.
 *
 * Uses the base rectangle, state and palette to describe a {@link Widgets/CSizeGrip!CSizeGrip | CSizeGrip} drawing operation.
 * initFromSizeGrip() initializes that context for the style's resize-handle renderer.
 *
 * No resize target or mouse gesture is stored in this option. {@link Widgets/CSizeGrip!CSizeGrip | CSizeGrip} handles target constraints
 * and dragging; a custom style should only draw a recognizable grip inside the supplied rectangle. Copy
 * construction copies the inherited painting values.
 */
export class CStyleOptionSizeGrip extends CStyleOption {
    /**
    * Copies the paint options from other, or initializes the default appearance when other is null.
    */
    constructor(other: CStyleOptionSizeGrip | null = null) {
		super(other);
	}

    /**
    * Initializes this style option from the specified size grip.
    *
    * @param sizeGrip Size grip.
    */
    initFromSizeGrip(sizeGrip: CSizeGrip): void {
		this.initFrom(sizeGrip);
	}
}