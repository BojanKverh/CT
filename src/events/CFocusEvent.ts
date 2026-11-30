/** @module Events/CFocusEvent */
import { CEvent, CEventType } from "./CEvent.js";

/**
 * Event describing a change in keyboard focus.
 *
 * Delivered to a widget when toolkit keyboard focus enters or leaves it. Its inherited type()
 * distinguishes FocusIn from FocusOut; it does not carry text or a pointer position.
 *
 * Override focusInEvent() and focusOutEvent() for control-specific state such as caret visibility or an
 * editing indicator. Requesting focus belongs to the widget/application focus APIs; constructing a focus
 * event does not itself transfer focus or change the browser's active element.
 */
export class CFocusEvent extends CEvent {
    /** Creates a focus event.
    * @param type Focus event type, normally CEventType.FocusIn or CEventType.FocusOut.
    */
    constructor(type: CEventType) {
		super(type);
	}
}