/** @module Widgets/CItemDelegate */
import { CSignal } from "../core/CSignal.js";
import { CObject } from "../core/CObject.js";
import { CEvent, CEventType } from "../events/CEvent.js";
import { CKeyEvent } from "../events/CKeyEvent.js";
import { CMouseButton, CMouseEvent } from "../events/CMouseEvent.js";
import { CRect } from "../geometry/CRect.js";
import { CAbstractItemModel } from "../models/CAbstractItemModel.js";
import { CModelIndex } from "../models/CModelIndex.js";
import { CPainter } from "../painting/CPainter.js";
import { CFocusPolicy } from "../gui/CFocusPolicy.js";
import { CStyleOptionCheckBox } from "../gui/CStyleOptionCheckBox.js";
import { CAbstractItemDelegate } from "./CAbstractItemDelegate.js";
import { CCheckBox } from "./CCheckBox.js";
import { CDateEdit } from "./CDateEdit.js";
import { CDoubleSpinBox } from "./CDoubleSpinBox.js";
import { CLineEdit } from "./CLineEdit.js";
import { CSpinBox } from "./CSpinBox.js";
import { CWidget } from "./CWidget.js";

class CItemDelegateLineEdit extends CLineEdit {
    /**
    * Emitted after the dialog's accept action completes.
    * @group Signals
    */
    readonly accepted = new CSignal<[]>();
    /**
    * Emitted when Escape cancels editor interaction; the delegate can close without committing.
    * @group Signals
    */
    readonly canceled = new CSignal<[]>();

	protected override keyPressEvent(event: CKeyEvent): void {
    	if (event.key() === "Enter") {
        	event.accept();
        	this.accepted.emit();
        	return;
    	}

    	if (event.key() === "Escape") {
        	event.accept();
        	this.canceled.emit();
        	return;
    	}

    	if (event.key() === "ArrowUp" || event.key() === "ArrowDown") {
        	event.accept();
        	return;
    	}

    	super.keyPressEvent(event);
	}
}

class CItemDelegateSpinBox extends CSpinBox {
    /**
    * Emitted after the dialog's accept action completes.
    * @group Signals
    */
    readonly accepted = new CSignal<[]>();
    /**
    * Emitted when Escape cancels editor interaction; the delegate can close without committing.
    * @group Signals
    */
    readonly canceled = new CSignal<[]>();

	protected override keyPressEvent(event: CKeyEvent): void {
		if (event.key() === "Enter") {
			super.keyPressEvent(event);
			this.accepted.emit();
			return;
		}

		if (event.key() === "Escape") {
			event.accept();
			this.canceled.emit();
			return;
		}

		super.keyPressEvent(event);
	}
}

class CItemDelegateDoubleSpinBox extends CDoubleSpinBox {
    /**
    * Emitted after the dialog's accept action completes.
    * @group Signals
    */
    readonly accepted = new CSignal<[]>();
    /**
    * Emitted when Escape cancels editor interaction; the delegate can close without committing.
    * @group Signals
    */
    readonly canceled = new CSignal<[]>();

	protected override keyPressEvent(event: CKeyEvent): void {
		if (event.key() === "Enter") {
			super.keyPressEvent(event);
			this.accepted.emit();
			return;
		}

		if (event.key() === "Escape") {
			event.accept();
			this.canceled.emit();
			return;
		}

		super.keyPressEvent(event);
	}
}

class CItemDelegateDateEdit extends CDateEdit {
    /**
    * Emitted after the dialog's accept action completes.
    * @group Signals
    */
    readonly accepted = new CSignal<[]>();
    /**
    * Emitted when Escape cancels editor interaction; the delegate can close without committing.
    * @group Signals
    */
    readonly canceled = new CSignal<[]>();

	override setFocus(): void {
		this.lineEdit().setFocus();
	}

	protected override keyPressEvent(event: CKeyEvent): void {
		if (event.key() === "Enter") {
			event.accept();
			this.accepted.emit();
			return;
		}

		if (event.key() === "Escape") {
			event.accept();
			this.canceled.emit();
			return;
		}

		super.keyPressEvent(event);
	}
}

/**
 * Default item delegate choosing an editor from the model value type.
 *
 * The standard delegate selects an editor from the model value type and transfers data through the
 * item-model contract. It supplies a useful default when cells contain ordinary text or numeric values and
 * no column-specific editor has been assigned.
 *
 * Assign specialized delegates for explicit numeric bounds, date/time formats, arithmetic expressions or
 * fixed-choice values. The view manages editor lifetime and focus, while the model validates writes. A
 * delegate's accepted edit is not confirmation that an asynchronous data source has saved the value.
 */
export class CItemDelegate extends CAbstractItemDelegate {
	#m_checkBox = new CCheckBox();

    /**
    * Initializes the control and its internal children in the supplied ownership hierarchy.
    * @param parent Owner of this object. Widget parents manage child lifetime and inherited state. Omit to use `null`.
    */
    constructor(parent: CObject | null = null) {
		super(parent);
		this.#m_checkBox.hide();
	}

	override destroy(): void {
		this.#m_checkBox.destroy();
		super.destroy();
	}

	override paint(
		painter: CPainter,
		rect: CRect,
		index: CModelIndex,
		widget: CWidget
	): boolean {
		const value = index.model()?.data(index);

		if (typeof value !== "boolean")
			return false;

		const checkRect = this.#checkRect(rect);
		this.#m_checkBox.setGeometry(
			0,
			0,
			checkRect.width(),
			checkRect.height()
		);
		this.#m_checkBox.setChecked(value);
		this.#m_checkBox.setEnabled(index.model()?.isEditable(index) ?? false);

		const option = new CStyleOptionCheckBox();
		option.initFromCheckBox(this.#m_checkBox);
		painter.save();
		painter.translate(checkRect.x(), checkRect.y());
		widget.style().drawCheckBox(painter, option);
		painter.restore();

		return true;
	}

	override editorEvent(
		event: CEvent,
		model: CAbstractItemModel,
		index: CModelIndex,
		rect: CRect
	): boolean {
		const value = model.data(index);

		if (typeof value !== "boolean" || !model.isEditable(index))
			return false;

		const mouseToggle = event instanceof CMouseEvent
			&& event.type() === CEventType.MousePress
			&& event.button() === CMouseButton.LeftButton
			&& this.#checkRect(rect).contains(event.pos());
		const keyToggle = event instanceof CKeyEvent
			&& event.type() === CEventType.KeyPress
			&& event.key() === " ";

		if (!mouseToggle && !keyToggle)
			return false;

		if (!model.setItemData(index, !value))
			return false;

		event.accept();
		return true;
	}

	override createEditor(
		parent: CWidget,
		index: CModelIndex
	): CWidget | null {
		const value = index.model()?.data(index);

		if (typeof value === "boolean")
			return null;

		let editor: CItemDelegateLineEdit
			| CItemDelegateSpinBox
			| CItemDelegateDoubleSpinBox
			| CItemDelegateDateEdit;

		if (value instanceof Date && !Number.isNaN(value.getTime())) {
			editor = new CItemDelegateDateEdit(parent);
			editor.setFocusPolicy(CFocusPolicy.StrongFocus);
		} else if (typeof value === "number" && Number.isFinite(value)) {
			if (Number.isInteger(value)) {
				editor = new CItemDelegateSpinBox(parent);
				editor.setRange(
					Number.MIN_SAFE_INTEGER,
					Number.MAX_SAFE_INTEGER
				);
			} else {
				editor = new CItemDelegateDoubleSpinBox(parent);
				editor.setDecimals(Math.max(2, this.#decimalPlaces(value)));
				editor.setRange(-Number.MAX_VALUE, Number.MAX_VALUE);
			}
			editor.setFocusPolicy(CFocusPolicy.StrongFocus);
		} else {
			editor = new CItemDelegateLineEdit(parent);
		}

		editor.accepted.connect(() => {
			this.commitData.emit(editor);
			this.closeEditor.emit(editor);
		});

		editor.canceled.connect(() => {
			this.closeEditor.emit(editor);
		});

		if (editor instanceof CLineEdit) {
			editor.editingFinished.connect(() => {
				this.commitData.emit(editor);
				this.closeEditor.emit(editor);
			});
		}

		return editor;
	}

	override setEditorData(
		editor: CWidget,
		index: CModelIndex
	): void {
		const value = index.model()?.data(index);

		if (editor instanceof CDateEdit) {
			if (value instanceof Date && !Number.isNaN(value.getTime()))
				editor.setDate(value);
			return;
		}

		if (editor instanceof CSpinBox) {
			if (typeof value === "number" && Number.isFinite(value))
				editor.setValue(Math.trunc(value));
			return;
		}

		if (editor instanceof CDoubleSpinBox) {
			if (typeof value === "number" && Number.isFinite(value))
				editor.setValue(value);
			return;
		}

		if (editor instanceof CLineEdit) {
			editor.setText(
				value === null || value === undefined ? "" : String(value)
			);
		}
	}

	override setModelData(
		editor: CWidget,
		model: CAbstractItemModel,
		index: CModelIndex
	): void {
		if (editor instanceof CDateEdit)
			model.setItemData(index, editor.date());
		else if (editor instanceof CSpinBox)
			model.setItemData(index, editor.value());
		else if (editor instanceof CDoubleSpinBox)
			model.setItemData(index, editor.value());
		else if (editor instanceof CLineEdit)
			model.setItemData(index, editor.text());
	}

	#decimalPlaces(value: number): number {
		const [coefficient, exponentText] = value.toString().toLowerCase().split("e");
		const exponent = Number(exponentText ?? 0);
		const fractionLength = coefficient?.split(".")[1]?.length ?? 0;
		return Math.max(0, Math.min(100, fractionLength - exponent));
	}

	#checkRect(rect: CRect): CRect {
		const size = Math.max(
			0,
			Math.min(14, rect.width() - 4, rect.height() - 4)
		);

		return new CRect(
			rect.x() + (rect.width() - size) / 2,
			rect.y() + (rect.height() - size) / 2,
			size,
			size
		);
	}
}
