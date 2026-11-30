/** @module Core/CMimeData */
import { CObject } from "./CObject.js";

/**
 * Container for data represented by MIME type.
 *
 * Use this payload container to offer several representations of the same clipboard or drag data.
 * setText()/text() are conveniences for text/plain; setData()/data() work with binary values under
 * explicit MIME-type keys.
 *
 * Binary data is copied when stored and retrieved, so a caller cannot modify retained bytes through an
 * exposed buffer. formats() enumerates available representations. The container itself does not access the
 * system clipboard, serialize application objects or start a drag.
 */
export class CMimeData extends CObject {
	#m_data = new Map<string, Uint8Array>();

    /**
    * Creates an empty MIME data container.
    * @param parent Parent object, or `null` for no parent.
    */
    constructor(parent: CObject | null = null) {
		super(parent);
	}

    /**
    * Returns all MIME types currently stored.
    * @returns Array of MIME type strings.
    */
    formats(): string[] {
		return [...this.#m_data.keys()];
	}

    /**
    * Checks whether data exists for a MIME type.
    * @param mimeType MIME type to test.
    * @returns `true` if the format is present.
    */
    hasFormat(mimeType: string): boolean {
		return this.#m_data.has(mimeType);
	}

    /**
    * Returns a copy of the data stored for a MIME type.
    * @param mimeType MIME type to retrieve.
    * @returns Stored bytes, or an empty array if the format is absent.
    */
    data(mimeType: string): Uint8Array {
		const data = this.#m_data.get(mimeType);

		if (data === undefined)
			return new Uint8Array();

		return data.slice();
	}

    /**
    * Stores binary data for a MIME type.
    * @param mimeType MIME type under which the data is stored.
    * @param data Binary data to copy into the container.
    */
    setData(mimeType: string, data: Uint8Array): void {
		if (mimeType.length === 0)
			return;

		this.#m_data.set(mimeType, data.slice());
	}

    /**
    * Removes data for a MIME type.
    * @param mimeType MIME type to remove.
    */
    removeFormat(mimeType: string): void {
		this.#m_data.delete(mimeType);
	}

    /**
    * Removes all stored MIME data.
    */
    clear(): void {
		this.#m_data.clear();
	}

    /**
    * Checks whether plain-text data is available.
    * @returns `true` if `text/plain` data is present.
    */
    hasText(): boolean {
		return this.hasFormat("text/plain");
	}

    /**
    * Returns the stored plain text.
    * @returns Decoded plain text, or an empty string if unavailable.
    */
    text(): string {
		const data = this.#m_data.get("text/plain");

		if (data === undefined)
			return "";

		return new TextDecoder().decode(data);
	}

    /**
    * Stores plain text using the `text/plain` MIME type.
    * @param text Text to store.
    */
    setText(text: string): void {
		this.setData("text/plain", new TextEncoder().encode(text));
	}
}