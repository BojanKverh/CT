// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { CApplication } from "../../src/core/CApplication.js";
import { CShortcut } from "../../src/core/CShortcut.js";
import { CFocusPolicy } from "../../src/gui/CFocusPolicy.js";
import { CTagEdit } from "../../src/widgets/CTagEdit.js";
import { CCompleter } from "../../src/widgets/CCompleter.js";
import { CPopupWidget } from "../../src/widgets/CPopupWidget.js";
import { CDialog } from "../../src/dialogs/CDialog.js";
import { CLineEdit } from "../../src/widgets/CLineEdit.js";
import { createTestCanvas } from "../helpers/createTestCanvas.js";

let canvas: HTMLCanvasElement;
let editor: CLineEdit;
beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(createTestCanvas().getContext("2d"));
    canvas = document.createElement("canvas");
    document.body.append(canvas);
    new CApplication(canvas);
    editor = new CLineEdit();
    editor.setText("Original");
    editor.setFocus();
    canvas.focus();
});
afterEach(() => {
    editor.destroy();
    if (CApplication.exists()) CApplication.instance().destroy();
    document.body.replaceChildren();
    vi.restoreAllMocks();
});

function key(target: EventTarget, type: "keydown" | "keyup", value: string, ctrlKey = false): KeyboardEvent {
    const event = new KeyboardEvent(type, { key: value, ctrlKey, bubbles: true, cancelable: true, composed: true });
    target.dispatchEvent(event);
    return event;
}

describe("keyboard input alongside native HTML controls", () => {
    test.each(["input", "textarea", "select", "contenteditable", "nested editable", "shadow input"])(
        "leaves all keyboard events in %s to the browser", kind => {
            let target: HTMLElement;
            if (kind === "contenteditable" || kind === "nested editable") {
                const container = document.createElement("div");
                container.setAttribute("contenteditable", "true");
                document.body.append(container);
                target = kind === "nested editable" ? container.appendChild(document.createElement("span")) : container;
                container.focus();
            } else if (kind === "shadow input") {
                const host = document.createElement("div");
                document.body.append(host);
                target = host.attachShadow({ mode: "open" }).appendChild(document.createElement("input"));
                target.focus();
            } else {
                target = document.createElement(kind);
                document.body.append(target);
                target.focus();
            }
            const dispatched = vi.spyOn(editor, "event");
            for (const value of ["a", "b", "c", "Backspace", "ArrowLeft", " ", "Tab", "Escape", "Enter"]) {
                expect(key(target, "keydown", value).defaultPrevented).toBe(false);
                expect(key(target, "keyup", value).defaultPrevented).toBe(false);
            }
            expect(editor.text()).toBe("Original");
            expect(dispatched).not.toHaveBeenCalled();
        }
    );

    test("does not activate canvas shortcuts while typing in an HTML input", () => {
        const shortcut = new CShortcut("Ctrl+K", editor);
        const activated = vi.fn();
        shortcut.activated.connect(activated);
        const input = document.createElement("input");
        document.body.append(input);
        input.focus();
        expect(key(input, "keydown", "k", true).defaultPrevented).toBe(false);
        expect(activated).not.toHaveBeenCalled();
    });

    test("resumes canvas editing and shortcuts when DOM focus returns to the canvas", () => {
        const input = document.createElement("input");
        document.body.append(input);
        input.focus();
        key(input, "keydown", "z");
        expect(editor.text()).toBe("Original");
        canvas.focus();
        editor.setText("");
        expect(key(canvas, "keydown", "a").defaultPrevented).toBe(true);
        expect(editor.text()).toBe("a");
        const shortcut = new CShortcut("Ctrl+K", editor);
        const activated = vi.fn();
        shortcut.activated.connect(activated);
        expect(key(canvas, "keydown", "k", true).defaultPrevented).toBe(true);
        expect(activated).toHaveBeenCalledOnce();
    });
});

describe("clipboard ownership in native DOM controls", () => {
    function clipboard(target: EventTarget, kind: "copy" | "cut" | "paste") {
        const event = new Event(kind, { bubbles: true, cancelable: true, composed: true });
        const getData = vi.fn(() => "HTML text");
        const setData = vi.fn();
        Object.defineProperty(event, "clipboardData", { value: { types: ["text/plain"], getData, setData } });
        target.dispatchEvent(event);
        return { event, getData, setData };
    }

    test.each(["input", "textarea", "contenteditable", "nested editable", "shadow input", "closed shadow input"])(
        "does not access clipboard data or CT selection for %s", kind => {
            let target: HTMLElement;
            if (kind.includes("shadow")) {
                const host = document.createElement("div");
                document.body.append(host);
                target = host.attachShadow({ mode: kind.startsWith("closed") ? "closed" : "open" })
                    .appendChild(document.createElement("input"));
            } else if (kind.includes("editable")) {
                const container = document.createElement("div");
                container.setAttribute("contenteditable", "true");
                document.body.append(container);
                target = kind.startsWith("nested") ? container.appendChild(document.createElement("span")) : container;
            } else {
                target = document.createElement(kind);
                document.body.append(target);
            }
            editor.setSelection(0, 4);
            const internal = CApplication.instance().clipboard();
            internal.withNativeClipboard(() => internal.setText("CT clipboard"));
            (target.parentElement?.isContentEditable ? target.parentElement : target).focus();
            for (const kind of ["copy", "cut", "paste"] as const) {
                const { event, getData, setData } = clipboard(target, kind);
                expect(event.defaultPrevented).toBe(false);
                expect(getData).not.toHaveBeenCalled();
                expect(setData).not.toHaveBeenCalled();
                expect(editor.text()).toBe("Original");
                expect(editor.selectionStart()).toBe(0);
                expect(editor.selectionEnd()).toBe(4);
                expect(internal.text()).toBe("CT clipboard");
            }
        }
    );

    test("body-targeted WebKit paste accepts text with an empty MIME list", () => {
        canvas.focus();
        editor.setCursorPosition(0);
        const event = new Event("paste", { bubbles: true, cancelable: true });
        const getData = vi.fn(() => "FROMHTML");
        Object.defineProperty(event, "clipboardData", { value: { types: [], getData } });
        document.body.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
        expect(getData).toHaveBeenCalledWith("text/plain");
        expect(editor.text()).toBe("FROMHTMLOriginal");
    });

    test("canvas copy, cut and paste still work after returning from an HTML input", () => {
        const input = document.createElement("input");
        document.body.append(input);
        input.focus();
        clipboard(input, "paste");
        canvas.focus();
        editor.setText("Original");
        editor.setSelection(0, 4);
        const copy = clipboard(canvas, "copy");
        expect(copy.event.defaultPrevented).toBe(true);
        expect(copy.setData).toHaveBeenCalledWith("text/plain", "Orig");
        const cut = clipboard(canvas, "cut");
        expect(cut.event.defaultPrevented).toBe(true);
        expect(editor.text()).toBe("inal");
        const paste = clipboard(canvas, "paste");
        expect(paste.event.defaultPrevented).toBe(true);
        expect(editor.text()).toBe("HTML textinal");
    });
});

describe("keyboard ownership of HTML buttons and links", () => {
    test.each(["button", "a", "closed shadow input"])("leaves %s keyboard interaction outside CT", kind => {
        let target: HTMLElement;
        if (kind === "closed shadow input") {
            const host = document.createElement("div");
            document.body.append(host);
            target = host.attachShadow({ mode: "closed" }).appendChild(document.createElement("input"));
        } else {
            target = document.createElement(kind);
            if (target instanceof HTMLAnchorElement) target.href = "#native-link";
            document.body.append(target);
        }
        target.focus();
        const shortcut = new CShortcut("Ctrl+K", editor);
        const activated = vi.fn();
        shortcut.activated.connect(activated);
        for (const value of ["a", "Backspace", "Enter", " ", "Tab", "ArrowLeft"]) {
            expect(key(target, "keydown", value).defaultPrevented).toBe(false);
            expect(key(target, "keyup", value).defaultPrevented).toBe(false);
        }
        expect(key(target, "keydown", "k", true).defaultPrevented).toBe(false);
        expect(editor.text()).toBe("Original");
        expect(activated).not.toHaveBeenCalled();
    });
});


describe("pointer focus without EditContext", () => {
    test.each(["focusable wrapper", "external input"])("a canvas click takes DOM focus back from %s", kind => {
        expect("editContext" in canvas).toBe(false);
        editor.setGeometry(0, 0, 200, 35);
        const wrapper = document.createElement("div");
        wrapper.tabIndex = 0;
        document.body.append(wrapper);
        wrapper.append(canvas);
        const external = kind === "focusable wrapper" ? wrapper : document.body.appendChild(document.createElement("input"));
        external.focus();
        expect(document.activeElement).toBe(external);
        Object.assign(canvas, { setPointerCapture: vi.fn(), hasPointerCapture: () => false });
        const down = new MouseEvent("pointerdown", { bubbles: true, button: 0, clientX: 10, clientY: 10 });
        Object.defineProperties(down, { pointerId: { value: 1 }, pointerType: { value: "mouse" } });
        canvas.dispatchEvent(down);
        expect(document.activeElement).toBe(canvas);
        expect(canvas.getAttribute("tabindex")).toBe("0");
        editor.setText("");
        key(canvas, "keydown", "a");
        expect(editor.text()).toBe("a");
    });

    test("preserves an explicitly configured canvas tabindex", () => {
        editor.destroy();
        CApplication.instance().destroy();
        canvas.tabIndex = -1;
        new CApplication(canvas);
        editor = new CLineEdit();
        expect(canvas.getAttribute("tabindex")).toBe("-1");
    });
});

describe("Tab handoff between canvas and native HTML", () => {
    function tab(target: EventTarget, forward: boolean): KeyboardEvent {
        const event = new KeyboardEvent("keydown", { key: "Tab", shiftKey: !forward,
            bubbles: true, cancelable: true, composed: true });
        target.dispatchEvent(event);
        return event;
    }

    test.each([true, false])("hands focus to HTML at the edge and re-enters from the correct end (forward=%s)", forward => {
        const second = new CLineEdit(editor);
        const first = forward ? editor : second;
        const last = forward ? second : editor;
        first.setFocus();
        expect(tab(canvas, forward).defaultPrevented).toBe(true);
        expect(CApplication.instance().focusWidget()).toBe(last);
        expect(tab(canvas, forward).defaultPrevented).toBe(false);
        expect(CApplication.instance().focusWidget()).toBeNull();
        // jsdom does not execute the browser default Tab action: simulate only
        // its DOM focus moves, while all CT routing uses real bubbling events.
        const external = document.createElement("input");
        document.body.append(external);
        external.focus();
        expect(tab(external, !forward).defaultPrevented).toBe(false);
        canvas.focus();
        expect(CApplication.instance().focusWidget()).toBe(last);
    });

    test("a single CT control does not trap Tab in either direction", () => {
        expect(tab(canvas, true).defaultPrevented).toBe(false);
        editor.setFocus();
        expect(tab(canvas, false).defaultPrevented).toBe(false);
    });

    test("Tab entry skips unavailable controls and respects direction", () => {
        const hidden = new CLineEdit(editor); hidden.hide();
        const disabled = new CLineEdit(editor); disabled.setEnabled(false);
        const last = new CLineEdit(editor);
        const external = document.createElement("input"); document.body.append(external);
        external.focus(); tab(external, true); canvas.focus();
        expect(CApplication.instance().focusWidget()).toBe(editor);
        external.focus(); tab(external, false); canvas.focus();
        expect(CApplication.instance().focusWidget()).toBe(last);
    });

    test.each([true, false])("hiding the edge control still permits exiting (forward=%s)", forward => {
        editor.setFocusPolicy(CFocusPolicy.NoFocus);
        const first = new CLineEdit(editor);
        const last = new CLineEdit(editor);
        const hidden = forward ? last : first;
        hidden.setFocus(); hidden.hide();
        expect(tab(canvas, forward).defaultPrevented).toBe(false);
        expect(CApplication.instance().focusWidget()).toBeNull();
    });

    test("direct focus traversal can request or suppress wrapping", () => {
        const app = CApplication.instance();
        const second = new CLineEdit(editor);
        second.setFocus();
        expect(app.focusNextWidget(true, false)).toBe(false);
        expect(app.focusWidget()).toBe(second);
        expect(app.focusNextWidget()).toBe(true);
        expect(app.focusWidget()).toBe(editor);
        expect(app.focusNextWidget(false, false)).toBe(false);
        expect(app.focusWidget()).toBe(editor);
    });

    test("non-keyboard canvas focus retains the chosen CT control", () => {
        const second = new CLineEdit(editor);
        second.setFocus();
        const external = document.createElement("input"); document.body.append(external);
        external.focus();
        canvas.focus();
        expect(CApplication.instance().focusWidget()).toBe(second);
    });
});

 describe("keyboard input while completion suggestions are open", () => {
    test("keeps typing, deletion and completion navigation in the editor", () => {
        editor.setText("");
        const completion = new CCompleter(["Credit notes", "Croatia"]);
        editor.setCompleter(completion);
        key(canvas, "keydown", "C");
        expect(completion.popup().isOpen()).toBe(true);
        key(canvas, "keydown", "r");
        key(canvas, "keydown", "o");
        expect(editor.text()).toBe("Cro");
        key(canvas, "keydown", "Backspace");
        expect(editor.text()).toBe("Cr");
        key(canvas, "keydown", "ArrowDown");
        key(canvas, "keydown", "Enter");
        expect(editor.text()).toMatch(/^Cr(edit notes|oatia)$/);
        expect(completion.popup().isOpen()).toBe(false);
        completion.destroy();
    });

    test("allows native paste into the owner while suggestions are open", () => {
        editor.setText("C");
        const completion = new CCompleter(["Credit", "Croatia"]);
        editor.setCompleter(completion); completion.complete();
        const paste = new Event("paste", { bubbles: true, cancelable: true });
        Object.defineProperty(paste, "clipboardData", { value: { types: ["text/plain"], getData: () => "r" } });
        canvas.dispatchEvent(paste);
        expect(editor.text()).toBe("Cr");
        expect(paste.defaultPrevented).toBe(true);
        completion.destroy();
    });

    test("a focusing popup still blocks typing into the underlying editor", () => {
        const popup = new CPopupWidget(); popup.open();
        key(canvas, "keydown", "x");
        expect(editor.text()).toBe("Original");
        popup.close(); popup.destroy();
    });

    test("a non-focusing popup cannot bypass a modal dialog", () => {
        const modal = new CDialog(); modal.exec();
        editor.setFocus();
        const popup = new CPopupWidget(); popup.open(false);
        key(canvas, "keydown", "x");
        expect(editor.text()).toBe("Original");
        popup.close(); popup.destroy(); modal.destroy();
    });
});

 test("tag completion in a modal dialog keeps accepting text and commits the chosen tag", () => {
    const dialog = new CDialog(); dialog.setMinimumSize(400, 240);
    const tags = new CTagEdit(dialog);
    const completion = new CCompleter(["Credit notes", "Croatia"]);
    tags.setCompleter(completion);
    dialog.exec(); tags.lineEdit().setFocus();
    for (const character of "Cro") key(canvas, "keydown", character);
    expect(tags.lineEdit().text()).toBe("Cro");
    expect(completion.popup().isOpen()).toBe(true);
    key(canvas, "keydown", "ArrowDown"); key(canvas, "keydown", "Enter");
    expect(tags.tags()).toEqual(["Croatia"]);
    expect(tags.lineEdit().text()).toBe("");
    completion.destroy(); dialog.destroy();
});
