/** @module GUI/CStyleOptionKeySequenceEdit */
import { CStyleOption } from "./CStyleOption.js";
import type { CKeySequenceEdit } from "../widgets/CKeySequenceEdit.js";

/**
 * Contains style information used to render a key sequence edit.
 *
 * Provides the formatted key-sequence text and the usual widget paint context for {@link Widgets/CKeySequenceEdit!CKeySequenceEdit | CKeySequenceEdit}. initFromKeySequenceEdit() captures the sequence currently retained by the control.
 *
 * The option is intended for drawing the recorder's surface; it does not register a shortcut or capture
 * keyboard events. Use {@link Core/CShortcut!CShortcut | CShortcut} or {@link Core/CAction!CAction | CAction} for activation and let the editor manage
 * recording and sequence-change signals.
 */
export class CStyleOptionKeySequenceEdit extends CStyleOption {
    /**
    * Formatted keyboard shortcut shown in the editor, or an empty string when unset.
    */
    keySequence = "";

    /**
    * Copies the paint options from other, or initializes default appearance when other is null.
    */
    constructor(other: CStyleOptionKeySequenceEdit | null = null) {
		super(other);

		if (other)
			this.keySequence = other.keySequence;
	}

    /**
    * Initializes this style option from the specified key sequence edit.
    *
    * @param edit Edit.
    */
    initFromKeySequenceEdit(edit: CKeySequenceEdit): void {
		this.initFrom(edit);

		this.keySequence = edit.keySequence();
	}
}