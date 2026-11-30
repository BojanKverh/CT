/** @module Events/CEvent */
/** Defines the event types delivered by Canvas Toolkit. */
export enum CEventType {
    /** Mouse button press event. */
    MousePress,
    /** Mouse button release event. */
    MouseRelease,
    /** Mouse button double-click event. */
    MouseDoubleClick,
    /** Mouse movement event. */
    MouseMove,
    /** Pointer entered a widget. */
    MouseEnter,
    /** Pointer left a widget. */
    MouseLeave,
    /** Widget gained keyboard focus. */
    FocusIn,
    /** Widget lost keyboard focus. */
    FocusOut,
    /** Keyboard key press event. */
    KeyPress,
    /** Keyboard key release event. */
    KeyRelease,
    /** Mouse wheel or trackpad scrolling event. */
    Wheel,
    /** Context-menu request event. */
    ContextMenu,
    /** Drag-and-drop drop event. */
    Drop,
    /** Drag entered a widget. */
    DragEnter,
    /** Drag moved within a widget. */
    DragMove,
    /** Drag left a widget. */
    DragLeave
}

/**
 * Base class for all Canvas Toolkit events.
 *
 * Each event carries a CEventType discriminator and an accepted flag used by widget dispatch. Specialized
 * subclasses add input data; override the corresponding widget handler to react to them rather than
 * attaching independent browser listeners to each canvas control.
 *
 * Events initially count as accepted. accept() marks a handled event and ignore() allows the dispatch path
 * to continue where supported. This toolkit flag is distinct from a native DOM event: {@link Core/CApplication!CApplication | CApplication}
 * decides when a handled input requires preventing the browser's default action.
 */
export class CEvent {
    #m_type: CEventType;
    #m_accepted = true;

    /** Creates an event of the specified type.
    * @param type Event type.
    */
    constructor(type: CEventType) { this.#m_type = type; }

    /**
    * Returns the dispatch discriminator used to choose a widget event handler.
    */
    type(): CEventType { return this.#m_type; }

    /**
    * Reports whether event propagation should stop at the current receiver.
    */
    isAccepted(): boolean { return this.#m_accepted; }

    /** Marks the event as accepted. */
    accept(): void { this.#m_accepted = true; }

    /** Marks the event as ignored. */
    ignore(): void { this.#m_accepted = false; }
}
