/** @module Dialogs/CColorDialog */
import { CSignal } from "../core/CSignal.js";
import { CColor } from "../gui/CColor.js";
import { CVBoxLayout } from "../layouts/CVBoxLayout.js";
import { CHBoxLayout } from "../layouts/CHBoxLayout.js";
import { CGridLayout } from "../layouts/CGridLayout.js";
import { CPushButton } from "../widgets/CPushButton.js";
import { CFormLayout } from "../layouts/CFormLayout.js";
import { CLineEdit } from "../widgets/CLineEdit.js";
import { CSpinBox } from "../widgets/CSpinBox.js";
import { CWidget } from "../widgets/CWidget.js";
import { CFrameShadow, CFrameShape } from "../gui/CFrameStyle.js";
import { CFrame } from "../widgets/CFrame.js";
import { CDialog } from "./CDialog.js";
import { CLabel } from "../widgets/CLabel.js";
import { CDialogButtonBox, CStandardButton } from "./CDialogButtonBox.js";
import { CPaletteColorRole } from "../gui/CPalette.js";

/**
 * Dialog for interactively selecting an RGB color.
 *
 * Presents editable RGB color controls and a working selected color. currentColorChanged supports live
 * preview, while colorSelected identifies an accepted choice; currentColor() returns a copy so callers do
 * not mutate the working value accidentally.
 *
 * Use the dialog/convenience helper for asynchronous interaction rather than a blocking native color call.
 * A preview handler should keep enough application state to undo a preview if the user cancels. This
 * dialog edits RGB values rather than providing a general color-management workflow.
 */
export class CColorDialog extends CDialog
{
    /** Default preferred logical width. */
    static readonly DefaultWidth = 300;
    /** Default preferred logical height. */
    static readonly DefaultHeight = 360;
    /** Default logical inset around contents. */
    static readonly Margin = 12;
    /** Default logical gap between adjacent items. */
    static readonly Spacing = 6;

    /**
    * Emitted whenever the current color changes.
    * @group Signals
    */
    readonly currentColorChanged = new CSignal<[CColor]>();
    /**
    * Emitted when the current color is accepted.
    * @group Signals
    */
    readonly colorSelected = new CSignal<[CColor]>();

	#m_color: CColor;

	#m_redSpinBox: CSpinBox;
	#m_greenSpinBox: CSpinBox;
	#m_blueSpinBox: CSpinBox;
	#m_hexEdit: CLineEdit;
    #m_display: CLabel;
	#m_staticColors = new Array<CColor>;

	#m_buttonBox: CDialogButtonBox;

	#m_updating = false;

    /**
    * Creates a color selection dialog.
    *
    * @param color Initial color.
    * @param parent Optional parent widget.
    */
    constructor(
		color = new CColor(0, 0, 0),
		parent: CWidget | null = null
	) {
		super(parent);

		this.#m_staticColors.push(new CColor(255, 255, 255));
		this.#m_staticColors.push(new CColor(0, 0, 0));
		this.#m_staticColors.push(new CColor(255, 0, 0));
		this.#m_staticColors.push(new CColor(0, 255, 0));
		this.#m_staticColors.push(new CColor(0, 0, 255));
		this.#m_staticColors.push(new CColor(255, 255, 0));
		this.#m_staticColors.push(new CColor(255, 0, 255));
		this.#m_staticColors.push(new CColor(0, 255, 255));
		this.#m_staticColors.push(new CColor(255, 128, 0));
		this.#m_staticColors.push(new CColor(255, 0, 128));
		this.#m_staticColors.push(new CColor(128, 0, 255));
		this.#m_staticColors.push(new CColor(0, 128, 255));

        this.#m_color = new CColor(color.red(), color.green(), color.blue(), color.alpha());

		this.#m_redSpinBox = this.#createSpinBox(color.red());
		this.#m_greenSpinBox = this.#createSpinBox(color.green());
		this.#m_blueSpinBox = this.#createSpinBox(color.blue());

		this.#m_hexEdit = new CLineEdit(this);
        this.#m_hexEdit.setMaximumSize(80, 30);

		this.#m_buttonBox = new CDialogButtonBox(CStandardButton.Ok | CStandardButton.Cancel, this);

		const layout = new CVBoxLayout();

		layout.setContentsMargins(CColorDialog.Margin, CColorDialog.Margin,
			CColorDialog.Margin, CColorDialog.Margin);

		layout.setSpacing(CColorDialog.Spacing);

		const grid = new CGridLayout();
		for (let i = 0; i < 12; ++i) {
			const r = Math.floor(i / 6);
			const c = i - r * 6;
			const frame = new CFrame(this);
			frame.setFixedSize(40, 40);
			frame.setFrameShadow(CFrameShadow.Sunken);
			frame.setFrameShape(CFrameShape.Panel);
			const button = new CPushButton(frame);
			let pal = button.palette();
			const clr = this.#m_staticColors[i];
			if (clr !== undefined)
				pal.setColor(CPaletteColorRole.Button, clr);
			button.setPalette(pal);
			const rect = frame.contentsRect();
			button.setGeometry(rect.x(), rect.y(), rect.width(), rect.height());
			button.clicked.connect(() => {
				const clr = this.#m_staticColors[i];
				if (clr !== undefined)
					this.setCurrentColor(clr);
			});
			grid.addWidget(frame, r, c);
		}

		layout.addLayout(grid);

        const hbox = new CHBoxLayout();

        const form = new CFormLayout;
        form.addRow("Red:", this.#m_redSpinBox);
        form.addRow("Green:", this.#m_greenSpinBox);
        form.addRow("Blue:", this.#m_blueSpinBox);
        form.addRow("Hex:", this.#m_hexEdit);
        hbox.addLayout(form);
		const frame = new CFrame(this);
		frame.setFrameShadow(CFrameShadow.Sunken);
		frame.setFrameShape(CFrameShape.Box);
		frame.setFixedSize(80, 80);
		const rect = frame.contentsRect();
        this.#m_display = new CLabel(frame);
        this.#m_display.setGeometry(rect.x(), rect.y(), rect.width(), rect.height());
        hbox.addWidget(frame);

        layout.addLayout(hbox);
		layout.addStretch(1);
		layout.addWidget(this.#m_buttonBox);

		this.setLayout(layout);

		this.#m_redSpinBox.valueChanged.connect(() =>
		{
			this.#updateFromRgb();
		});

		this.#m_greenSpinBox.valueChanged.connect(() =>
		{
			this.#updateFromRgb();
		});

		this.#m_blueSpinBox.valueChanged.connect(() =>
		{
			this.#updateFromRgb();
		});

		this.#m_hexEdit.textChanged.connect(text =>
		{
			this.#updateFromHex(text);
		});

		this.#m_buttonBox.accepted.connect(() =>
		{
			this.colorSelected.emit(this.#m_color);
			this.accept();
		});

		this.#m_buttonBox.rejected.connect(() =>
		{
			this.reject();
		});

		this.resize(CColorDialog.DefaultWidth, CColorDialog.DefaultHeight);
        this.#setColor(this.#m_color);
		this.setWindowTitle("Pick color");
	}

    /**
    * Returns a copy of the currently selected color.
    *
    * @returns Current color.
    */
    currentColor(): CColor {
	    return new CColor(this.#m_color.red(), this.#m_color.green(), this.#m_color.blue(), 
            this.#m_color.alpha());
	}

    /**
    * Updates the working color shown by the dialog and its controls.
    */
    setCurrentColor(color: CColor): void {
		if (this.#m_color.equals(color))
			return;

		this.#setColor(color);
		this.currentColorChanged.emit(this.currentColor());
	}

    /**
    * Shows a modal color dialog.
    *
    * @param initial Initial color.
    * @param parent Optional parent widget.
    * @returns A promise resolving to the selected color, or `null` if rejected.
    */
    static getColor(
		initial: CColor,
		parent: CWidget | null = null
	): Promise<CColor | null>
	{
		return new Promise(resolve =>
		{
			const dialog = new CColorDialog(
				initial,
				parent
			);

			dialog.accepted.connect(() =>
			{
				resolve(dialog.currentColor());
			});

			dialog.rejected.connect(() =>
			{
				resolve(null);
			});

			dialog.exec();
		});
	}

	#createSpinBox(value: number): CSpinBox {
		const spinBox = new CSpinBox(this);

		spinBox.setRange(0, 255);
		spinBox.setValue(value);
        spinBox.setMinimumSize(60, 30);

		return spinBox;
	}

	#updateFromRgb(): void {
		if (this.#m_updating)
			return;

		const color = new CColor(
			this.#m_redSpinBox.value(),
			this.#m_greenSpinBox.value(),
			this.#m_blueSpinBox.value()
		);

        this.#setColor(color);
		this.currentColorChanged.emit(color);
	}

	#updateFromHex(text: string): void {
		if (this.#m_updating)
			return;

		const color = CColorDialog.#fromHex(text);

		if (color === null)
			return;

        this.#setColor(color);
		this.currentColorChanged.emit(color);
	}

	#setColor(color: CColor): void {
		this.#m_updating = true;

		this.#m_color = new CColor(color.red(), color.green(), color.blue(), color.alpha());

        if (color.red() !== this.#m_redSpinBox.value())
		    this.#m_redSpinBox.setValue(color.red());
        if (color.green() !== this.#m_greenSpinBox.value())
		    this.#m_greenSpinBox.setValue(color.green());
        if (color.blue() !== this.#m_blueSpinBox.value())
		    this.#m_blueSpinBox.setValue(color.blue());
        if (color.toHex() !== this.#m_hexEdit.text())
		    this.#m_hexEdit.setText(color.toHex());

        let pal = this.#m_display.palette();
        pal.setColor(CPaletteColorRole.Base, color);
        this.#m_display.setPalette(pal);

		this.#m_updating = false;
	}

    static #fromHex(text: string): CColor | null {
		if (!/^#[0-9a-fA-F]{6}$/.test(text))
			return null;

		return new CColor(
			parseInt(text.substring(1, 3), 16),
			parseInt(text.substring(3, 5), 16),
			parseInt(text.substring(5, 7), 16)
		);
	}
}