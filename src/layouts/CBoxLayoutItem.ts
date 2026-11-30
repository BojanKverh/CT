/** @module Layouts/CBoxLayoutItem */
import type { CWidget } from "../widgets/CWidget.js";
import { CWidgetItem } from "./CWidgetItem.js";

/**
 * Layout item used by box layouts, with an associated stretch factor.
 *
 * Adds a non-negative stretch factor to the widget-backed layout-item contract used by {@link Layouts/CBoxLayout!CBoxLayout | CBoxLayout}. The containing box combines that factor with each axis's sizing bounds when distributing surplus
 * space.
 *
 * Normally create membership through addWidget(widget, stretch, alignment). If manipulating an item
 * directly, changing stretch or alignment requires a layout update. Stretch describes the cell's
 * allocation priority; it is not an instruction to ignore the wrapped widget's fixed-size policy.
 */
export class CBoxLayoutItem extends CWidgetItem {
	#m_stretch: number;

    /**
    * Creates a box-layout item.
    *
    * @param widget Widget represented by the item, or `null` for a stretch.
    * @param stretch Non-negative stretch factor.
    */
    constructor(widget: CWidget | null, stretch = 0) {
		super(widget);

		this.#m_stretch = Math.max(0, stretch);
	}

    /** Returns the item's stretch factor. */
    stretch(): number {
		return this.#m_stretch;
	}

    /**
    * Sets the item's stretch factor.
    *
    * Negative values are clamped to zero.
    */
    setStretch(stretch: number): void {
		this.#m_stretch = Math.max(0, stretch);
	}
}
