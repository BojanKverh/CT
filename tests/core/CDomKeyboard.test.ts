// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { CApplication } from "../../src/core/CApplication.js";
import { CShortcut } from "../../src/core/CShortcut.js";
import { CLineEdit } from "../../src/widgets/CLineEdit.js";
import { createTestCanvas } from "../helpers/createTestCanvas.js";

let canvas: HTMLCanvasElement;
let editor: CLineEdit;
beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(createTestCanvas().getContext("2d"));
    canvas = document.createElement("canvas");
    canvas.tabIndex = 0;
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
