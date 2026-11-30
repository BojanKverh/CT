/** @module Events/CDragLeaveEvent */
import { CEvent, CEventType } from "./CEvent.js";

/**
 * Event delivered when a drag operation leaves a widget.
 *
 * Signals that a toolkit drag has left a target. Unlike a move or drop event, this notification contains
 * no MIME payload or drop position.
 *
 * Handle it to clear insertion markers, hover highlights and other temporary drag feedback. Leaving a
 * widget is not evidence that a drop succeeded somewhere else; inspect the drag operation's outcome when
 * source-side cleanup depends on the selected action.
 */
export class CDragLeaveEvent extends CEvent {
    /** Creates a drag-leave event. */
    constructor() {
		super(CEventType.DragLeave);
	}
}