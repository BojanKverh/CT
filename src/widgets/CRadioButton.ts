/** @module Widgets/CRadioButton */
import { CEventType } from "../events/CEvent.js";
import { CKeyEvent } from "../events/CKeyEvent.js";
import { CMouseButton, CMouseEvent } from "../events/CMouseEvent.js";
import type { CPainter } from "../painting/CPainter.js";
import { CWidget } from "./CWidget.js";
import { CAbstractButton } from "./CAbstractButton.js";
import { CStyleOptionRadioButton} from "../gui/CStyleOptionRadioButton.js";

/**
 * Checkable option control used for exclusive choices.
 *
 * Use a radio button to present one option in an exclusive choice. It supplies the radio indicator and
 * caption with the common checked state, activation and toggled signals inherited from
 * {@link Widgets/CAbstractButton!CAbstractButton | CAbstractButton}.
 *
 * Register related buttons with {@link Widgets/CButtonGroup!CButtonGroup | CButtonGroup} and use its exclusive policy to enforce the choice
 * relationship. The visual radio indicator alone is not a data-binding or persistence mechanism. Use
 * independent checkboxes or toggle switches when several options may be selected at once.
 */
export class CRadioButton extends CAbstractButton {

    /**
    * Initializes the control and its internal children in the supplied ownership hierarchy.
    * @param text Initial plain-text caption or cell contents. Omit to use `""`.
    * @param parent Owner of this object. Widget parents manage child lifetime and inherited state. Omit to use `null`.
    */
    constructor(text = "", parent: CWidget | null = null) {
		super(parent);
		this.setCheckable(true);
		this.setText(text);
	}

	protected override mousePressEvent(event: CMouseEvent): void {
		if (event.button() !== CMouseButton.LeftButton) {
			event.ignore();
			return;
		}

		event.accept();
	}

	protected override mouseReleaseEvent(event: CMouseEvent): void {
		if (event.button() !== CMouseButton.LeftButton || !this.rect().contains(event.pos())) {
			event.ignore();
			return;
		}

		if (!this.isChecked())
			this.setChecked(true);

		this.clicked.emit();
		event.accept();
	}

	protected override keyPressEvent(event: CKeyEvent): void {
		if (event.type() !== CEventType.KeyPress) {
			super.keyPressEvent(event);
			return;
		}

		if (event.key() === " ") {
			if (!this.isChecked())
				this.setChecked(true);

			this.clicked.emit();
			event.accept();
			return;
		}

		super.keyPressEvent(event);
	}

	protected override paintEvent(painter: CPainter): void {
		const option = new CStyleOptionRadioButton();
		option.initFromRadioButton(this);

		this.style().drawRadioButton(painter, option);
	}
}
