/** @module Core/CSignal */
/**
 * Function type used as a slot connected to a signal.
 * @typeParam TArgs Tuple containing the signal argument types.
 */
export type CSlot<TArgs extends unknown[]> = (...args: TArgs) => void;

/**
 * Type-safe signal that invokes connected slots when emitted.
 *
 * Connect a callback with connect() and emit the typed argument tuple with emit(). Connections are stored
 * by function identity: connecting the same function twice produces one callback, while two separately
 * created arrow functions are distinct slots. connect() returns a disconnect function suitable for
 * subscription cleanup.
 *
 * Delivery is synchronous and uses a snapshot of the connections taken at the start of emission.
 * Disconnecting a slot during delivery affects later emissions; an exception propagates to the caller and
 * stops the remaining callbacks. Async callbacks are not awaited. Disconnect listeners when their lifetime
 * is shorter than the signal's lifetime.
 *
 * @typeParam TArgs Tuple containing the signal argument types.
 */
export class CSignal<TArgs extends unknown[] = []> {
    #m_slots = new Set<CSlot<TArgs>>();

    /**
    * Connects a slot to the signal.
    * @param slot Slot to invoke when the signal is emitted.
    * @returns A function that disconnects the slot.
    */
    connect(slot: CSlot<TArgs>): () => void {
    	this.#m_slots.add(slot);
	    return () => {
		    this.#m_slots.delete(slot);
	    };
    }

    /**
    * Disconnects a slot from the signal.
    * @param slot Previously connected slot.
    */
    disconnect(slot: CSlot<TArgs>): void {
        this.#m_slots.delete(slot);
    }

    /** Returns whether the signal has connected slots. */
    hasConnections(): boolean {
        return this.#m_slots.size > 0;
    }

    /**
    * Emits the signal and invokes all currently connected slots.
    * @param args Arguments passed to each connected slot.
    */
    emit(...args: TArgs): void {
        const slots = [...this.#m_slots];

        for (const slot of slots)
            slot(...args);
    }
}