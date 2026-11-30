/** @module Core/CUndoCommand */
/**
 * Reversible operation. push() executes redo() before storing the command. Once pushed, a command belongs
 * to its stack and must not be pushed again.
 *
 * Subclass this class to describe one reversible application change, implementing redo() and undo() and
 * optionally providing an action label. Pass a new command to {@link Core/CUndoStack!CUndoStack | CUndoStack}.push(); the stack calls
 * redo() itself, so callers must not apply the change a second time.
 *
 * Override id() and mergeWith() to coalesce compatible consecutive changes. A successful merge absorbs the
 * incoming command's already-applied effect into the retained command. Commands must be synchronous and
 * must not mutate the stack from their callbacks; their retained state must be sufficient to reverse and
 * reapply the operation.
 */
export class CUndoCommand {
    #m_text: string;

    /**
    * Initializes a synchronous undo command with an optional user-visible action label.
    */
    constructor(text = "") { this.#m_text = text; }

    /**
    * Returns the user-visible action label shown by undo and redo UI.
    */
    text(): string { return this.#m_text; }
    /**
    * Changes the label shown for this command in undo and redo UI.
    */
    setText(text: string): void { this.#m_text = text; }

    /**
    * Override to synchronously revert the operation previously applied by redo().
    */
    undo(): void {}
    /**
    * Override to synchronously apply the operation. CUndoStack calls this when pushing and redoing the command.
    */
    redo(): void {}

    /** -1 disables merging. Override together with mergeWith(). */
    id(): number { return -1; }

    /**
     * Tries to absorb command into this command so one undo/redo operation covers both changes.
     * The incoming command has already been redone; do not apply it again here.
     * Return true after updating the retained command to represent both operations.
     * Return false to keep the incoming command as a separate history entry; the base implementation returns false.
     * CUndoStack attempts merging only for matching command ids other than -1.
     */
    mergeWith(_command: CUndoCommand): boolean { return false; }
}
