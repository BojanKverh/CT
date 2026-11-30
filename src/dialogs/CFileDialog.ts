/** @module Dialogs/CFileDialog */
/**
 * Provides browser-native file selection helpers.
 *
 * Use the static helpers to request one or several local File objects through the browser's native file
 * picker. Supply the supported selection options and await the result instead of reading arbitrary
 * filesystem paths.
 *
 * Browser permissions and user cancellation govern access; the helper does not upload selected data or
 * remember a general directory permission. For a retained, removable file collection with native
 * drag-and-drop support, use {@link Widgets/CUploadWidget!CUploadWidget | CUploadWidget} and keep the subsequent processing action in
 * application code.
 */
export class CFileDialog
{
    /**
    * Opens a native file picker for selecting one file.
    *
    * @param accept Optional HTML file-type accept filter.
    * @returns A promise resolving to the selected file, or `null` if canceled.
    */
    static getOpenFile(
		accept = ""
	): Promise<File | null>
	{
		return new Promise(resolve =>
		{
			const input = CFileDialog.#createInput(
				accept,
				false
			);

			input.addEventListener("change", () =>
			{
				const file = input.files?.item(0) ?? null;

				input.remove();
				resolve(file);
			});

			input.addEventListener("cancel", () =>
			{
				input.remove();
				resolve(null);
			});

			CFileDialog.#open(input);
		});
	}

    /**
    * Opens a native file picker for selecting multiple files.
    *
    * @param accept Optional HTML file-type accept filter.
    * @returns A promise resolving to the selected files, or an empty array if canceled.
    */
    static getOpenFiles(
		accept = ""
	): Promise<File[]>
	{
		return new Promise(resolve =>
		{
			const input = CFileDialog.#createInput(
				accept,
				true
			);

			input.addEventListener("change", () =>
			{
				const files = input.files === null
					? []
					: Array.from(input.files);

				input.remove();
				resolve(files);
			});

			input.addEventListener("cancel", () =>
			{
				input.remove();
				resolve([]);
			});

			CFileDialog.#open(input);
		});
	}

	static #createInput(
		accept: string,
		multiple: boolean
	): HTMLInputElement
	{
		const input = document.createElement("input");

		input.type = "file";
		input.accept = accept;
		input.multiple = multiple;
		input.style.display = "none";

		return input;
	}

	static #open(input: HTMLInputElement): void
	{
		document.body.appendChild(input);
		input.click();
	}
}