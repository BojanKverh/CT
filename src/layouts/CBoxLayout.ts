/** @module Layouts/CBoxLayout */
import { CAlignment } from "../core/CAlignment.js";
import { CSpacerItem } from "./CSpacerItem.js";
import { CSizePolicyType } from "../geometry/CSizePolicy.js";
import { CSizePolicy } from "../geometry/CSizePolicy.js";
import { CLayout } from "./CLayout.js";
import { CWidget } from "../widgets/CWidget.js";
import { CBoxLayoutItem } from "./CBoxLayoutItem.js";
import { CSize } from "../geometry/CSize.js";

/**
 * Direction in which a box layout arranges its items.
 */
export enum CBoxLayoutDirection {
    /** Arrange items horizontally from left to right. */
    LeftToRight,
    /** Arrange items vertically from top to bottom. */
    TopToBottom
}

/**
 * Layout that arranges widgets and stretches in a single row or column.
 *
 * Choose a horizontal or vertical direction, add controls in display order, and install the layout on
 * their container. addWidget(widget, stretch, alignment) uses its second argument for relative stretch and
 * its third for alignment; pass zero for stretch when supplying only alignment.
 *
 * Positive stretch receives surplus space before zero-stretch siblings, subject to bounds. A stretched
 * Fixed control can retain its own preferred extent inside a larger allocated cell. addSpacing() inserts a
 * fixed gap, while addStretch() reserves flexible empty space. Width-dependent child heights are
 * considered during vertical allocation.
 */
export class CBoxLayout extends CLayout {
	#m_direction: CBoxLayoutDirection;

    /** Creates a box layout using the specified direction. */
    constructor(direction: CBoxLayoutDirection) {
		super();
		this.#m_direction = direction;
	}

    /** Returns the layout direction. */
    direction(): CBoxLayoutDirection {
		return this.#m_direction;
	}

    /**
     * Adds a widget with an optional stretch factor and alignment within its allocated space.
     * @param widget Control managed by this layout.
     * @param stretch Relative share of extra space along the box axis. Defaults to 0.
     * @param alignment Alignment flags. This is the third argument; pass 0 for stretch when only alignment is needed.
     */
    override addWidget(widget: CWidget, stretch = 0, alignment: CAlignment | 0 = 0): void {
        const item = new CBoxLayoutItem(widget, stretch);
        item.setAlignment(alignment);
        this.addItem(item);
	}

    /** Adds empty space with its own preferred size and axis policies. */
    addSpacerItem(spacer: CSpacerItem): void { this.addItem(spacer); }

    /** Adds a fixed gap along this box's direction. */
    addSpacing(size: number): void {
        const horizontal = this.#m_direction === CBoxLayoutDirection.LeftToRight;
        this.addSpacerItem(new CSpacerItem(horizontal ? size : 0, horizontal ? 0 : size,
            horizontal ? CSizePolicyType.Fixed : CSizePolicyType.Minimum,
            horizontal ? CSizePolicyType.Minimum : CSizePolicyType.Fixed));
    }

    /**
     * Wraps another layout in a child widget and adds it with the specified stretch and alignment.
     * @param layout Layout installed on the generated child widget.
     * @param stretch Relative share of extra space along the box axis. Defaults to 0.
     * @param alignment Alignment flags, supplied after the stretch argument.
     */
    addLayout(layout: CLayout, stretch = 0, alignment: CAlignment | 0 = 0): void {
		const widget = new CWidget();
		widget.setLayout(layout);
		this.addWidget(widget, stretch, alignment);
	}

	override sizeHint(): CSize {
		const count = this.count();
		if (count === 0)
			return new CSize();
		const margins = this.contentsMargins();
		const spacing = this.spacing();
		let main = 0;
		let cross = 0;
		let widgetCount = 0;

		for (let i = 0; i < count; ++i) {
			const item = this.itemAt(i) as CBoxLayoutItem;
			const widget = item.widget();
			if (widget === null && !(item instanceof CSpacerItem))
				continue;

			const minimum = item.minimumSize();
			const maximum = item.maximumSize();
            const originalHint = item.sizeHint();
            const policy = item.sizePolicy();
            const hint = new CSize(
                CSizePolicy.ignoresHint(policy.horizontalPolicy()) ? 0 : originalHint.width(),
                CSizePolicy.ignoresHint(policy.verticalPolicy()) ? 0 : originalHint.height());

			if (this.#m_direction === CBoxLayoutDirection.LeftToRight) {
				main += Math.min(
					maximum.width(),
					Math.max(minimum.width(), hint.width())
				);
				cross = Math.max(
					cross,
					Math.min(
						maximum.height(),
						Math.max(minimum.height(), hint.height())
					)
				);
			} else {
				main += Math.min(
					maximum.height(),
					Math.max(minimum.height(), hint.height())
				);
				cross = Math.max(
					cross,
					Math.min(
						maximum.width(),
						Math.max(minimum.width(), hint.width())
					)
				);
			}

			++widgetCount;
		}

		if (widgetCount > 1)
			main += (widgetCount - 1) * spacing;

		if (this.#m_direction === CBoxLayoutDirection.LeftToRight) {
			return new CSize(main + margins.left + margins.right, cross + margins.top + margins.bottom);
		}	else {
			return new CSize(cross + margins.left + margins.right, main + margins.top + margins.bottom);
		}
	}

    override heightForWidth(width: number): number {
        if (!this.hasHeightForWidth()) return -1;
        const margins = this.contentsMargins();
        const contentWidth = Math.max(0, width - margins.left - margins.right);
        const spacing = Math.max(0, this.count() - 1) * this.spacing();
        let height = 0;
        if (this.#m_direction === CBoxLayoutDirection.LeftToRight) {
            const widths = this.#calculateSizes(Math.max(0, contentWidth - spacing));
            for (let i = 0; i < this.count(); ++i) {
                const widget = this.itemAt(i)?.widget();
                const item = this.itemAt(i)!;
                if (widget || item instanceof CSpacerItem) height = Math.max(height,
                    CLayout.layoutItemAxisBounds(item, false, CLayout.itemWidth(item, widths[i]!)).preferred);
            }
        } else {
            for (const item of this.items()) {
                const widget = item.widget();
                if (widget) height += this.#bounds(widget, false, CLayout.itemWidth(item, contentWidth)).preferred;
                else if (item instanceof CSpacerItem) height += CLayout.layoutItemAxisBounds(item, false).preferred;
            }
            height += spacing;
        }
        return height + margins.top + margins.bottom;
    }

    /** Recalculates and applies item geometries. */
    override update(): void {
		const parent = this.parentWidget();

		if (parent === null)
			return;

		const count = this.count();

		if (count === 0)
			return;

		const spacing = this.spacing();
		const margins = this.contentsMargins();
		const contentsRect = parent.contentsRect();
		const totalSpacing = spacing * (count - 1);

		const contentX = contentsRect.x() + margins.left;
		const contentY = contentsRect.y() + margins.top;
		const contentWidth = Math.max(
			0,
			contentsRect.width() - margins.left - margins.right
		);
		const contentHeight = Math.max(
			0,
			contentsRect.height() - margins.top - margins.bottom
		);

		if (this.#m_direction === CBoxLayoutDirection.LeftToRight) {
			const available = Math.max(0, contentWidth - totalSpacing);
			const sizes = this.#calculateSizes(available);
			const crossAvailable = contentHeight;

			let x = contentX;

			for (let i = 0; i < count; ++i) {
				const item = this.itemAt(i) as CBoxLayoutItem;
				const widget = item.widget();
				const width = sizes[i]!;

                if (widget !== null || item instanceof CSpacerItem)
                    CLayout.setAlignedItemGeometry(item, x, contentY, width, crossAvailable);

				x += width + spacing;
			}
		} else {
			const available = Math.max(0, contentHeight - totalSpacing);
			const sizes = this.#calculateSizes(available, contentWidth);
			const crossAvailable = contentWidth;

			let y = contentY;

			for (let i = 0; i < count; ++i) {
				const item = this.itemAt(i) as CBoxLayoutItem;
				const widget = item.widget();
				const height = sizes[i]!;

                if (widget !== null || item instanceof CSpacerItem)
                    CLayout.setAlignedItemGeometry(item, contentX, y, crossAvailable, height);

				y += height + spacing;
			}
		}
	}

    #bounds(widget: CWidget, horizontal: boolean, width?: number): { minimum: number; preferred: number; maximum: number } {
        return CLayout.layoutAxisBounds(widget, horizontal, false, width);
    }

    #calculateSizes(available: number, width?: number): number[] {
        const minimums: number[] = [], preferred: number[] = [], maximums: number[] = [];
        const weights: number[] = [], priorities: number[] = [];
        const horizontal = this.#m_direction === CBoxLayoutDirection.LeftToRight;
        const hasSpacer = this.#hasStretchSpacer();
        const hasExplicitStretch = this.items().some(item => {
            const policy = item.sizePolicy();
            return (item as CBoxLayoutItem).stretch() > 0
                || (horizontal ? policy.horizontalStretch() : policy.verticalStretch()) > 0;
        });
        const hasExpanding = this.items().some(item => {
            const policy = item.sizePolicy();
            const axis = horizontal ? policy?.horizontalPolicy() : policy?.verticalPolicy();
            return axis !== undefined && CSizePolicy.isExpanding(axis);
        });
        for (let i = 0; i < this.count(); ++i) {
            const item = this.itemAt(i) as CBoxLayoutItem;
            const widget = item.widget();
            const bounds = item instanceof CSpacerItem ? CLayout.layoutItemAxisBounds(item, horizontal)
                : widget === null ? { minimum: 0, preferred: 0, maximum: Number.MAX_SAFE_INTEGER }
                : this.#bounds(widget, horizontal, width === undefined ? undefined : CLayout.itemWidth(item, width));
            const policy = item instanceof CSpacerItem ? item.sizePolicy() : widget?.sizePolicy();
            const axisPolicy = horizontal ? policy?.horizontalPolicy() : policy?.verticalPolicy();
            const stretch = item.stretch() || (horizontal ? policy?.horizontalStretch() : policy?.verticalStretch()) || 0;
            minimums.push(bounds.minimum); preferred.push(bounds.preferred); maximums.push(CLayout.itemAxisAlignment(item, horizontal)
                || (stretch > 0 && axisPolicy === CSizePolicyType.Fixed)
                ? Number.MAX_SAFE_INTEGER : bounds.maximum);
            weights.push(stretch || 1);
            priorities.push(stretch > 0 ? 3
                : axisPolicy !== undefined && CSizePolicy.isExpanding(axisPolicy) ? 2 : hasSpacer ? 0 : hasExpanding || hasExplicitStretch ? 1 : 3);
        }
        const totalPreferred = preferred.reduce((a, b) => a + b, 0);
        const totalMinimum = minimums.reduce((a, b) => a + b, 0);
        if (available >= totalPreferred) {
            const sizes = [...preferred];
            let extra = available - totalPreferred;
            // Allocate to explicit stretch first, then expanding policies, then other growable items.
            for (const priority of [3, 2, 1]) {
                while (extra > 1e-9) {
                    const active = sizes.map((_, i) => i).filter(i =>
                        priorities[i] === priority && sizes[i]! < maximums[i]! - 1e-9);
                    if (active.length === 0) break;
                    const totalWeight = active.reduce((sum, i) => sum + weights[i]!, 0);
                    let distributed = 0;
                    for (const i of active) {
                        const amount = Math.min(extra * weights[i]! / totalWeight, maximums[i]! - sizes[i]!);
                        sizes[i]! += amount; distributed += amount;
                    }
                    if (distributed <= 1e-9) break;
                    extra -= distributed;
                }
            }
            return sizes;
        }
        if (available <= totalMinimum) return minimums;
        const capacity = totalPreferred - totalMinimum;
        return preferred.map((size, i) => size - (totalPreferred - available) * (size - minimums[i]!) / capacity);
    }

    #hasStretchSpacer(): boolean {
        for (let i = 0; i < this.count(); ++i) {
            const item = this.itemAt(i) as CBoxLayoutItem;
            if (item.widget() === null && item.stretch() > 0) return true;
            if (item instanceof CSpacerItem) {
                const policy = item.sizePolicy();
                if (CSizePolicy.isExpanding(this.#m_direction === CBoxLayoutDirection.LeftToRight
                    ? policy.horizontalPolicy() : policy.verticalPolicy())) return true;
            }
        }
        return false;
    }
}
