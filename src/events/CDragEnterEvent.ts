/** @module Events/CDragEnterEvent */
import { CDragMoveEvent } from "./CDragMoveEvent.js";
import { CDropAction } from "./CDropAction.js";
import { CEventType } from "./CEvent.js";
import { CPoint } from "../geometry/CPoint.js";
import { CMimeData } from "../core/CMimeData.js";

/**
 * Event delivered when a drag operation enters a widget.
 *
 * Delivered to a potential drop target when a toolkit drag first enters it. Inherited {@link Events/CDropEvent!CDropEvent | CDropEvent}
 * accessors expose the payload, possible actions and proposed action so the target can decide whether it
 * accepts this data.
 *
 * Enable drops on the target and inspect the MIME payload in dragEnterEvent(). Accept an appropriate
 * action to participate, or ignore unsupported data. Entering a target is only negotiation; defer the
 * actual data mutation to the final drop handler.
 */
export class CDragEnterEvent extends CDragMoveEvent {
    /** Creates a drag-enter event.
    * @param pos Position relative to the receiving widget.
    * @param mimeData Data carried by the drag operation.
    * @param possibleActions Actions supported by the drag source.
    * @param proposedAction Action proposed by the drag source.
    */
    constructor(pos: CPoint, mimeData: CMimeData,
		possibleActions: CDropAction, proposedAction: CDropAction) {
		super(pos, mimeData, possibleActions, proposedAction, CEventType.DragEnter);
	}
}