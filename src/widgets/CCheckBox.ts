/** @module Widgets/CCheckBox */
import { CMouseButton, CMouseEvent } from "../events/CMouseEvent.js";
import { CKeyEvent } from "../events/CKeyEvent.js";
import type { CPainter } from "../painting/CPainter.js";
import { CAbstractButton } from "./CAbstractButton.js";
import { CWidget } from "./CWidget.js";
import { CStyleOptionCheckBox } from "../gui/CStyleOptionCheckBox.js";

/**
 * Checkable boolean control emitting toggled when its state changes.
 *
 * Use this boolean control for independent options that can be enabled or disabled separately. Assign text
 * through the inherited button API, read/set the checked state, and connect toggled when application state
 * should follow either user or programmatic changes.
 *
 * Pointer activation and Space operate the check state while the inherited clicked signal describes
 * activation. It is a two-state checkbox, not a tri-state model. For mutually exclusive choices use radio
 * buttons with {@link Widgets/CButtonGroup!CButtonGroup | CButtonGroup} rather than coordinating unrelated checkbox handlers manually.
 */
export class CCheckBox extends CAbstractButton {

    /**
    * Initializes the control and its internal children in the supplied ownership hierarchy.
    * @param parent Owner of this object. Widget parents manage child lifetime and inherited state. Omit to use `null`.
    */
    constructor(parent: CWidget | null = null) {
		super(parent);
		this.setCheckable(true);
	}

	protected override paintEvent(painter: CPainter): void {
		const option = new CStyleOptionCheckBox();
		option.initFromCheckBox(this);

		this.style().drawCheckBox(painter, option);
	}

	protected override mousePressEvent(event: CMouseEvent): void {
		if (event.button() !== CMouseButton.LeftButton) {
			event.ignore();
			return;
		}

		event.accept();
	}

	protected override mouseReleaseEvent(event: CMouseEvent): void {
		if (event.button() !== CMouseButton.LeftButton) {
			event.ignore();
			return;
		}

		if (!this.rect().contains(event.pos())) {
			event.ignore();
			return;
		}

		this.toggle();
		this.clicked.emit();
		event.accept();
	}

	protected override keyPressEvent(event: CKeyEvent): void {
		if (event.key() !== " ") {
			event.ignore();
			return;
		}

		this.toggle();
		this.clicked.emit();
		event.accept();
	}
}
