/** @module Layouts/CWidgetItem */
import { CLayoutItem } from "./CLayoutItem.js";
import type { CWidget } from "../widgets/CWidget.js";

/**
 * Layout item that wraps a widget.
 *
 * Wraps one {@link Widgets/CWidget!CWidget | CWidget} so a layout can obtain its sizing preferences and apply geometry through the
 * common {@link Layouts/CLayoutItem!CLayoutItem | CLayoutItem} interface. Widget hints, bounds and size policies are read from the wrapped
 * control rather than duplicated in the item.
 *
 * Most applications call layout.addWidget() and do not construct this wrapper themselves. The wrapper is
 * not another visual control and does not independently manage the widget's lifetime; ownership follows
 * the widget's parent hierarchy.
 */
export class CWidgetItem extends CLayoutItem {
	#m_widget: CWidget | null;

    /**
    * Creates a layout item for the specified widget.
    *
    * @param widget Widget represented by the item, or `null`.
    */
    constructor(widget: CWidget | null) {
		super();

		this.#m_widget = widget;
	}

	override widget(): CWidget | null {
		return this.#m_widget;
	}
}
