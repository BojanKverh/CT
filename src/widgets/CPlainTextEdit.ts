/** @module Widgets/CPlainTextEdit */
import { CTextEdit } from "./CTextEdit.js";

/**
 * A multiline plain-text editor sharing editing, selection, clipboard, scrolling and undo/redo with
 * {@link Widgets/CTextEdit!CTextEdit | CTextEdit}.
 *
 * Character-format setters have no effect. setPlainText(), insert() and paste preserve markup literally;
 * inherited setHtml() imports only its text. Use setFont() and setPalette() to style the entire widget.
 *
 * Use the inherited multiline editor when application content must remain plain text. It retains
 * selection, scrolling, clipboard, search/replace and undo/redo behavior while suppressing character
 * formatting.
 *
 * The inherited HTML entry points follow the plain-text policy rather than turning this control into a
 * rich-text editor. Programmatic document replacement still resets history, and read-only mode still
 * permits selection/copy. For formatted text use {@link Widgets/CTextEdit!CTextEdit | CTextEdit}; neither class is a general HTML page
 * renderer.
 */
export class CPlainTextEdit extends CTextEdit {
	protected override supportsRichText(): boolean {
		return false;
	}
}
