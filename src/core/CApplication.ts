/** @module Core/CApplication */
import { CObject } from "./CObject.js";
import { CShortcut } from "./CShortcut.js";
import { CWidget } from "../widgets/CWidget.js";
import type { CPaintDevice } from "../painting/CPaintDevice.js";
import { CCanvasPaintDevice } from "../painting/CCanvasPaintDevice.js";
import { CPainter } from "../painting/CPainter.js";
import { CPoint } from "../geometry/CPoint.js";
import { CRect } from "../geometry/CRect.js";
import { CEventType } from "../events/CEvent.js";
import { CMouseButton, CMouseEvent } from "../events/CMouseEvent.js";
import { CKeyEvent } from "../events/CKeyEvent.js";
import { CFocusEvent } from "../events/CFocusEvent.js";
import { CWheelEvent } from "../events/CWheelEvent.js";
import { CPalette } from "../gui/CPalette.js";
import { CDefaultStyle } from "../gui/CDefaultStyle.js";
import type { CStyle } from "../gui/CStyle.js";
import type { CScrollArea } from "../widgets/CScrollArea.js";
import type { CPopupWidget } from "../widgets/CPopupWidget.js";
import type { CToolTipWidget } from "../widgets/CToolTipWidget.js";
import { CCursorShape } from "../gui/CCursorShape.js";
import { CTimer } from "./CTimer.js";
import { COrientation } from "../gui/COrientation.js";
import { CFocusPolicy } from "../gui/CFocusPolicy.js";
import { CContextMenuEvent, CContextMenuReason } from "../events/CContextMenuEvent.js";
import { CDrag } from "./CDrag.js";
import { CDragEnterEvent } from "../events/CDragEnterEvent.js";
import { CDragMoveEvent } from "../events/CDragMoveEvent.js";
import { CDragLeaveEvent } from "../events/CDragLeaveEvent.js";
import { CDropEvent } from "../events/CDropEvent.js";
import { CDropAction } from "../events/CDropAction.js";
import { CClipboard } from "./CClipboard.js";
import { CFont } from "../gui/CFont.js";

/**
 * Central Canvas Toolkit application object that owns the canvas integration, event dispatch, focus, popups, drag-and-drop and repaint scheduling.
 * Only one CApplication instance may exist at a time.
 */
type CClipboardSource = CWidget & {
    selectedText(): string;
    copy(text?: string): void;
    canCopy?(): boolean;
};

type CClipboardPasteTarget = CWidget & {
    paste(): void;
    isReadOnly?(): boolean;
    canPaste?(): boolean;
};

type CClipboardCutTarget = CWidget & {
    cutSelection(writeText: (text: string) => void): void;
};

type CClipboardEditor = CClipboardSource & CClipboardPasteTarget & {
    cut(): void;
    isReadOnly(): boolean;
};

// TypeScript's DOM declarations do not yet include this browser API.
type CNativeTextUpdate = Event & { text: string; updateRangeStart: number; updateRangeEnd: number };
type CNativeEditContext = EventTarget & {
    readonly text: string;
    readonly selectionStart: number;
    readonly selectionEnd: number;
    updateText(start: number, end: number, text: string): void;
    updateSelection(start: number, end: number): void;
};
type CEditCanvas = HTMLCanvasElement & { editContext?: CNativeEditContext | null };
type CNativeTextEditor = CWidget & {
    nativeTextState(): { text: string; start: number; end: number } | null;
    applyNativeTextUpdate(start: number, end: number, text: string): void;
};

type TabPosition = { widgets: CWidget[]; index: number };
type SavedFocus = { boundary: CWidget | null; widget: CWidget | null; position: TabPosition | null };
/** Paint device accepted by CApplication, with viewport resizing in logical pixels and a device pixel ratio. */
export type CApplicationPaintDevice = CPaintDevice & {
    /** Resize the backing surface; return true when the surface dimensions or pixel ratio changed. */
    resize(width: number, height: number, pixelRatio: number): boolean;
};

/**
 * Owns the canvas event loop, widget roots, focus and input dispatch. Construct it before widgets and call
 * run() to begin painting.
 *
 * Create the single application instance with the target canvas before constructing widgets, then call
 * run() to enable scheduled repainting. The application coordinates logical viewport sizing, paint-device
 * scaling, default style/font/palette, input dispatch and the window, popup and modal stacks.
 *
 * Canvas widgets share this dispatcher instead of registering their own DOM controls. External HTML
 * controls retain their input; ordinary Tab traversal can leave the canvas, while modal scopes retain
 * focus. Use destroy() to remove listeners and application state. run() enables repaint updates rather
 * than entering a blocking loop.
 */
export class CApplication extends CObject {
	static #m_instance: CApplication | null = null;

    #m_canvas: HTMLCanvasElement;
	#m_paintDevice: CApplicationPaintDevice;
    #nativeEditContext: CNativeEditContext | null = null;
    #nativeEditor: CNativeTextEditor | null = null;
    #applyingNativeText = false;

    #onNativeTextUpdate = (event: Event): void => {
        const canvas = this.canvas();
        const editor = this.#nativeEditor;
        if (editor === null || editor !== this.#m_focusWidget ||
            canvas.ownerDocument.activeElement !== canvas) return;
        const { text, updateRangeStart, updateRangeEnd } = event as CNativeTextUpdate;
        this.#applyingNativeText = true;
        try {
            editor.applyNativeTextUpdate(updateRangeStart, updateRangeEnd, text);
        } finally {
            this.#applyingNativeText = false;
            this.#syncNativeEditor();
        }
    };

    #syncNativeEditor(): void {
        const context = this.#nativeEditContext;
        if (context === null || this.#applyingNativeText) return;
        const canvas: CEditCanvas = this.canvas();
        const editor = this.#clipboardEditor() as CNativeTextEditor | null;
        const state = editor?.nativeTextState?.() ?? null;
        if (editor === null || state === null || editor !== this.#m_focusWidget) {
            if (canvas.editContext === context) canvas.editContext = null;
            this.#nativeEditor = null;
            if (context.text !== "") context.updateText(0, context.text.length, "");
            return;
        }

        if (this.#nativeEditor !== editor && canvas.editContext === context)
            canvas.editContext = null;
        this.#nativeEditor = editor;
        if (context.text !== state.text) context.updateText(0, context.text.length, state.text);
        if (context.selectionStart !== state.start || context.selectionEnd !== state.end)
            context.updateSelection(state.start, state.end);
        if (canvas.editContext !== context) canvas.editContext = context;
    }

    #focusCanvas(): void {
        const canvas = this.canvas();
        if (canvas.ownerDocument.activeElement !== canvas)
            canvas.focus?.({ preventScroll: true });
    }
    #m_canvasObserver: ResizeObserver | null = null;
    #syncCanvasSize = (): void => {
        const canvas = this.canvas();
        if (!canvas.hasAttribute?.("data-ct-auto-resize")) return;
        if (canvas.clientWidth > 0 && canvas.clientHeight > 0)
            this.resizeCanvas(canvas.clientWidth, canvas.clientHeight);
    };
	#m_topLevelWidgets = new Set<CWidget>();
	#m_mouseGrabber: CWidget | null = null;
	#m_hoverWidget: CWidget | null = null;
	#m_focusWidget: CWidget | null = null;
    #m_hiddenFocusTabPosition: TabPosition | null = null;
    #tabEntryDirection: boolean | null = null;
    #onCanvasFocus = (): void => {
        const forward = this.#tabEntryDirection;
        this.#tabEntryDirection = null;
        if (forward === null) return;
        this.setFocusWidget(null);
        this.#m_hiddenFocusTabPosition = null;
        this.focusNextWidget(forward, false);
    };
    // Weak keys do not retain destroyed widgets or their window hierarchies.
    #m_tabOrder = new WeakMap<CWidget, { root: CWidget; position: number }>();
	#m_updatesEnabled = false;
	#m_frameRequest: number | null = null;
	#m_font = new CFont();
    #m_palette = new CPalette();
    #m_style: CStyle = new CDefaultStyle();
    #m_popupWidgets: CPopupWidget[] = [];
    #m_popupFocus = new Map<CPopupWidget, CWidget | null>();
	#m_windowWidgets: CWidget[] = [];
	#m_modalWidgets: CWidget[] = [];
    #m_modalFocus = new Map<CWidget, SavedFocus>();
    #m_nonModalFocus = new Map<CWidget, SavedFocus>();
	#m_toolTipWidget: CToolTipWidget | null = null;
	#m_toolTipTarget: CWidget | null = null;
	#m_toolTipTimer = new CTimer(this);
	#m_mouseX = 0;
	#m_mouseY = 0;
	#m_clickCount = 1;
	#m_lastClick: { widget: CWidget; button: number; x: number; y: number;
		time: number; count: number } | null = null;
	#m_activeDrag: CDrag | null = null;
	#m_dragTarget: CWidget | null = null;
	#m_clipboard = new CClipboard(this);

    #m_touchPan: {
        pointerId: number;
        target: CWidget;
        area: CScrollArea;
        origin: CPoint;
        clientX: number;
        clientY: number;
        lastPosition: CPoint;
        outermost: CScrollArea;
        mode: "pending" | "horizontal" | "vertical" | "cancelled";
    } | null = null;

    static readonly #TOUCH_PAN_THRESHOLD = 8;

	static readonly #TOOL_TIP_DELAY = 700;
	static readonly #TOOL_TIP_OFFSET_X = 12;
	static readonly #TOOL_TIP_OFFSET_Y = 18;

	#onPointerDown = (event: PointerEvent): void => {
        this.#tabEntryDirection = null;
        if (event.pointerType === "touch") {
            if (event.isPrimary === false) return;
            if (this.#beginTouchPan(event)) return;
        }
		this.#dispatchMouseEvent(CEventType.MousePress, event);
        this.#focusCanvas();
	};

	#onDoubleClick = (event: MouseEvent): void => {
		this.#dispatchDoubleClick(event);
	};

	#onPointerUp = (event: PointerEvent): void => {
		this.#dismissToolTip();

        if (event.pointerType === "touch" && event.isPrimary === false) return;
        const pan = this.#m_touchPan;
        if (pan !== null && pan.pointerId === event.pointerId) {
            this.#moveTouchPan(event);
            this.#m_touchPan = null;
            const position = this.#canvasPosition(event);
            if (pan.mode === "pending" && this.#m_mouseGrabber === null
                && this.#touchTargetAt(position) === pan.target) {
                this.#dispatchMouseEvent(CEventType.MousePress, event);
                this.#focusCanvas();
            } else {
                this.#releasePointerCapture(event.pointerId);
                return;
            }
        }

		if (this.#m_activeDrag !== null) {
			this.#dispatchDrop(event);
			this.#releasePointer(event);
			return;
		}

		this.#dispatchMouseEvent(CEventType.MouseRelease, event);
	};

	#onPointerMove = (event: PointerEvent): void => {
        if (event.pointerType === "touch" && event.isPrimary === false) return;
        if (this.#m_touchPan !== null && this.#m_touchPan.pointerId === event.pointerId) {
            this.#moveTouchPan(event);
            return;
        }
		const position = this.#canvasPosition(event);
		this.#m_mouseX = position.x();
		this.#m_mouseY = position.y();

		if (this.#m_activeDrag !== null) {
			this.#dispatchDragMove(event);
			return;
		}

		this.#updateHoverWidget(event);
		this.#updateToolTipTarget();
		this.#dispatchMouseEvent(CEventType.MouseMove, event);
	};

	#onWheel = (event: WheelEvent) : void => {
		this.#dispatchWheelEvent(CEventType.Wheel, event);
	}
    #onCopy = (event: ClipboardEvent): void => { this.#dispatchClipboardEvent("copy", event); };
    #onCut = (event: ClipboardEvent): void => { this.#dispatchClipboardEvent("cut", event); };
    #onPaste = (event: ClipboardEvent): void => { this.#dispatchClipboardEvent("paste", event); };
    #onKeyDown = (event: KeyboardEvent): void => {
        this.#tabEntryDirection = event.key === "Tab" && !event.ctrlKey && !event.altKey && !event.metaKey
            ? !event.shiftKey : null;
		this.#dispatchKeyEvent(CEventType.KeyPress, event);
	};
	#onKeyUp = (event: KeyboardEvent): void => {
        if (event.key === "Tab") this.#tabEntryDirection = null;
		this.#dispatchKeyEvent(CEventType.KeyRelease, event);
	};

	#onPointerCancel = (event: PointerEvent): void => {
        if (event.pointerType === "touch" && event.isPrimary === false) return;
        if (this.#m_touchPan !== null && this.#m_touchPan.pointerId === event.pointerId) {
            this.#m_touchPan = null;
            this.#releasePointerCapture(event.pointerId);
            return;
        }
		if (this.#m_activeDrag !== null)
			this.cancelDrag();

		this.#releasePointer(event);
	};

    #externalFileTarget: CWidget | null = null;

    #setExternalFileTarget(target: CWidget | null): void {
        if (this.#externalFileTarget === target) return;
        this.#externalFileTarget?.externalFileDragChanged(false);
        this.#externalFileTarget = target;
        target?.externalFileDragChanged(true);
    }

    #externalFileTargetAt(event: DragEvent): CWidget | null {
        const boundary = this.#m_popupWidgets.at(-1) ?? this.topModalWidget();
        for (let widget = this.#touchTargetAt(this.#canvasPosition(event)); widget !== null; widget = widget.parent()) {
            if (widget.acceptsExternalFiles()) return widget;
            if (widget === boundary || this.isWindowWidget(widget)) break;
        }
        return null;
    }

    #onExternalFileOver = (event: DragEvent): void => {
        const transfer = event.dataTransfer;
        if (!transfer?.types.includes("Files")) return;

        // Suppress browser navigation even when the canvas has no eligible target.
        event.preventDefault();
        const target = this.#externalFileTargetAt(event);
        transfer.dropEffect = target === null ? "none" : "copy";
        this.#setExternalFileTarget(target);
    };

    #onExternalFileLeave = (): void => {
        this.#setExternalFileTarget(null);
    };

    #onExternalFileDrop = (event: DragEvent): void => {
        const transfer = event.dataTransfer;
        this.#setExternalFileTarget(null);
        if (!transfer || (!transfer.types.includes("Files") && transfer.files.length === 0)) return;

        event.preventDefault();
        const target = this.#externalFileTargetAt(event);
        target?.dropExternalFiles(Array.from(transfer.files));
    };

	#onContextMenu = (event: PointerEvent): void => {
		this.#dispatchContextMenuEvent(event);
	}

    /**
    * Creates the application for an HTML canvas element.
    * Adds tabindex="0" when no tabindex is configured; explicit tabindex values are preserved.
    * @param canvas Canvas used for rendering and pointer input.
    * @param paintDevice Optional paint device targeting the same canvas. Defaults to Canvas 2D.
    * @throws Error if another CApplication instance already exists.
    */
    constructor(canvas: HTMLCanvasElement, paintDevice?: CApplicationPaintDevice) {
		super();

		if (CApplication.#m_instance !== null)
			throw new Error("Only one CApplication instance can exist.");

		this.#m_canvas = canvas;
        if (canvas.hasAttribute?.("tabindex") === false) canvas.tabIndex = 0;
		this.#m_paintDevice = paintDevice ?? new CCanvasPaintDevice(canvas);
		CApplication.#m_instance = this;
        const EditContext = (globalThis as { EditContext?: new () => CNativeEditContext }).EditContext;
        if (typeof EditContext === "function" && "editContext" in canvas) {
            this.#nativeEditContext = new EditContext();
            this.#nativeEditContext.addEventListener("textupdate", this.#onNativeTextUpdate);
        }
		this.#m_toolTipTimer.setSingleShot(true);
		this.#m_toolTipTimer.timeout.connect(() => {
			void this.#showToolTip();
		});

		if (typeof ResizeObserver !== "undefined") {
            this.#m_canvasObserver = new ResizeObserver(this.#syncCanvasSize);
            this.#m_canvasObserver.observe(canvas);
        }
        if (typeof window !== "undefined") window.addEventListener("resize", this.#syncCanvasSize);

        canvas.addEventListener("focus", this.#onCanvasFocus);
        canvas.addEventListener("pointerdown", this.#onPointerDown);
		canvas.addEventListener("dblclick", this.#onDoubleClick);
		canvas.addEventListener("pointerup", this.#onPointerUp);
		canvas.addEventListener("pointermove", this.#onPointerMove);
		canvas.addEventListener("wheel", this.#onWheel);
		canvas.addEventListener("pointercancel", this.#onPointerCancel);
        canvas.addEventListener("dragenter", this.#onExternalFileOver);
        canvas.addEventListener("dragover", this.#onExternalFileOver);
        canvas.addEventListener("dragleave", this.#onExternalFileLeave);
        canvas.addEventListener("drop", this.#onExternalFileDrop);
        canvas.addEventListener("lostpointercapture", this.#onLostPointerCapture);
		canvas.addEventListener("contextmenu", this.#onContextMenu);

        if (typeof window !== "undefined") {
	        window.addEventListener("keydown", this.#onKeyDown);
	        window.addEventListener("keyup", this.#onKeyUp);
            window.addEventListener("copy", this.#onCopy);
            window.addEventListener("cut", this.#onCut);
            window.addEventListener("paste", this.#onPaste);
        }
	}

    /** Resizes the logical viewport and its high resolution bitmap.
    * Only top-level widgets already filling the old viewport follow its size.
    */
    resizeCanvas(width: number, height: number,
        pixelRatio = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1): void {
        const oldWidth = this.#m_paintDevice.width();
        const oldHeight = this.#m_paintDevice.height();
        if (!this.#m_paintDevice.resize(width, height, pixelRatio)) return;
        for (const widget of this.#m_topLevelWidgets) {
            if (widget.x() === 0 && widget.y() === 0 &&
                widget.width() === oldWidth && widget.height() === oldHeight)
                widget.setGeometry(0, 0, width, height);
        }
        this.requestRepaint();
    }

    /**
    * Destroys the application, removes browser event listeners and clears application-managed state.
    */
    override destroy(): void {
		if (CApplication.#m_instance !== this)
			return;

		this.stopUpdates();
        const nativeContext = this.#nativeEditContext;
        if (nativeContext !== null) {
            nativeContext.removeEventListener("textupdate", this.#onNativeTextUpdate);
            const canvas: CEditCanvas = this.canvas();
            if (canvas.editContext === nativeContext) canvas.editContext = null;
            this.#nativeEditContext = null;
            this.#nativeEditor = null;
        }
        this.#m_canvasObserver?.disconnect();
        this.#m_canvasObserver = null;
        if (typeof window !== "undefined") window.removeEventListener("resize", this.#syncCanvasSize);

		const canvas = this.canvas();
		canvas.removeEventListener("focus", this.#onCanvasFocus);
        canvas.removeEventListener("pointerdown", this.#onPointerDown);
		canvas.removeEventListener("dblclick", this.#onDoubleClick);
		canvas.removeEventListener("pointerup", this.#onPointerUp);
		canvas.removeEventListener("pointermove", this.#onPointerMove);
		canvas.removeEventListener("wheel", this.#onWheel);
		canvas.removeEventListener("pointercancel", this.#onPointerCancel);
        canvas.removeEventListener("dragenter", this.#onExternalFileOver);
        canvas.removeEventListener("dragover", this.#onExternalFileOver);
        canvas.removeEventListener("dragleave", this.#onExternalFileLeave);
        canvas.removeEventListener("drop", this.#onExternalFileDrop);
        this.#setExternalFileTarget(null);
        canvas.removeEventListener("lostpointercapture", this.#onLostPointerCapture);
        if (this.#m_touchPan !== null) {
            this.#releasePointerCapture(this.#m_touchPan.pointerId);
            this.#m_touchPan = null;
        }
		canvas.removeEventListener("contextmenu", this.#onContextMenu);

		if (typeof window !== "undefined") {
			window.removeEventListener("keydown", this.#onKeyDown);
			window.removeEventListener("keyup", this.#onKeyUp);
            window.removeEventListener("copy", this.#onCopy);
            window.removeEventListener("cut", this.#onCut);
            window.removeEventListener("paste", this.#onPaste);
		}

		this.#cancelToolTipTimer();
		this.#m_toolTipWidget?.hide();
		this.#m_toolTipWidget = null;
		this.#m_toolTipTarget = null;

        // Widgets use the application during destruction; keep the singleton alive
        // until their child objects (including timers) have been released.
        if (this.#m_activeDrag !== null) this.cancelDrag();
        this.setFocusWidget(null);
        this.#m_popupFocus.clear();
        this.#m_modalFocus.clear();
        this.#m_nonModalFocus.clear();
        const roots = new Set<CWidget>([
            ...this.#m_topLevelWidgets, ...this.#m_windowWidgets,
            ...this.#m_modalWidgets, ...this.#m_popupWidgets
        ]);
        for (const widget of roots) {
            if (widget.parent() === null) widget.destroy();
        }

		this.#m_topLevelWidgets.clear();
		this.#m_popupWidgets.length = 0;
        this.#m_popupFocus.clear();
		this.#m_windowWidgets.length = 0;
		this.#m_mouseGrabber = null;
		this.#m_hoverWidget = null;
        this.#m_focusWidget = null;
        this.#m_hiddenFocusTabPosition = null;
		this.#m_modalWidgets.length = 0;
		if (this.#m_activeDrag !== null)
			this.cancelDrag();
		CClipboard.destroy();
		super.destroy();
		CApplication.#m_instance = null;

	}

    /**
    * Returns the current application instance.
    * @returns Current application instance.
    * @throws Error if no CApplication has been created.
    */
    static instance(): CApplication {
		if (CApplication.#m_instance === null)
			throw new Error("CApplication has not been created.");

		return CApplication.#m_instance;
	}

    /**
    * Checks whether an application instance exists.
    * @returns `true` if a CApplication currently exists.
    */
    static exists(): boolean {
		return CApplication.#m_instance !== null;
	}

    /**
    * Returns the HTML canvas used by the application.
    * @returns Application canvas element.
    */
    canvas(): HTMLCanvasElement {
		return this.#m_canvas;
	}

    /**
    * Returns the paint device associated with the application canvas.
    * @returns Application paint device.
    */
    paintDevice(): CPaintDevice {
		return this.#m_paintDevice;
	}

    /**
    * Returns the registered top-level widgets.
    * @returns Snapshot of the top-level widget list.
    */
    topLevelWidgets(): readonly CWidget[] {
		return [...this.#m_topLevelWidgets];
	}

    /**
    * Returns the application default font.
    * @returns Independent copy of the current font.
    */
    font(): CFont {
		return new CFont(this.#m_font);
	}

    /**
    * Sets the application default font and schedules a repaint.
    * @param font Font to use as the application default.
    */
    setFont(font: CFont): void {
		if (this.#m_font.isEqual(font))
			return;

		this.#m_font = new CFont(font);
		this.requestRepaint();
	}

    /**
    * Returns the application palette.
    * @returns Current application palette.
    */
    palette(): CPalette {
	    return this.#m_palette;
    }

    /**
    * Sets the palette inherited by widgets without local overrides and repaints.
    * Reapplying the same instance also repaints, for example after CCssPalette.reload().
    * @param palette Palette to use.
    */
    setPalette(palette: CPalette): void {
	    this.#m_palette = palette;
	    this.requestRepaint();
    }

    /**
    * Returns the application style.
    * @returns Current application style.
    */
    style(): CStyle {
	    return this.#m_style;
    }

    /**
    * Sets the application style and schedules a repaint.
    * @param style Style to use.
    */
    setStyle(style: CStyle): void {
	    if (this.#m_style === style)
		    return;

    	this.#m_style = style;
	    this.requestRepaint();
    }

    /**
    * Registers a top-level widget.
    * @param widget Parentless widget to register.
    * @throws Error if the widget has a parent.
    */
    registerTopLevelWidget(widget: CWidget): void {
		if (widget.parent() !== null)
			throw new Error("A top-level widget cannot have a parent.");

		this.#m_topLevelWidgets.add(widget);
	}

    /**
    * Unregisters a top-level widget.
    * @param widget Widget to unregister.
    */
    unregisterTopLevelWidget(widget: CWidget): void {
		this.#m_topLevelWidgets.delete(widget);
	}

    /**
    * Returns whether repaint updates are enabled.
    * @returns `true` if updates are enabled.
    */
    updatesEnabled(): boolean {
		return this.#m_updatesEnabled;
	}

    /**
    * Returns the widget that currently owns keyboard focus.
    * @returns Focus widget, or `null` if none.
    */
    focusWidget(): CWidget | null {
		return this.#m_focusWidget;
	}

    /**
    * Changes the keyboard focus widget and dispatches focus-out/focus-in events.
    * @param widget Widget to focus, or `null` to clear focus.
    */
    setFocusWidget(widget: CWidget | null): void {
        if (widget !== null && !widget.isEnabled()) return;
        widget = widget?.focusTarget() ?? null;
        widget = widget?.inputBlocker() ?? widget;
        if (widget !== null && !widget.isEnabled()) return;
	    if (this.#m_focusWidget === widget)
		    return;

	    const oldWidget = this.#m_focusWidget;
	    this.#m_focusWidget = widget;
        if (widget !== null) this.#m_hiddenFocusTabPosition = null;

	    if (oldWidget !== null) {
		    const event = new CFocusEvent(CEventType.FocusOut);
		    oldWidget.event(event);
	    }

	    if (widget !== null) {
		    const event = new CFocusEvent(CEventType.FocusIn);
		    widget.event(event);
	    }
        this.#syncNativeEditor();
        const canvas = this.canvas();
        if (this.#nativeEditor !== null && canvas.ownerDocument.activeElement === canvas.ownerDocument.body)
            this.#focusCanvas();
    }

    /**
    * Enables repaint updates and requests a repaint.
    */
    run(): void {
		if (this.#m_updatesEnabled)
			return;

		this.#m_updatesEnabled = true;
        this.#syncCanvasSize();
		this.requestRepaint();
	}

    /**
    * Disables repaint updates and cancels any pending animation frame.
    */
    stopUpdates(): void {
		if (!this.#m_updatesEnabled)
			return;

		this.#m_updatesEnabled = false;

		if (this.#m_frameRequest !== null) {
			cancelAnimationFrame(this.#m_frameRequest);
			this.#m_frameRequest = null;
		}
	}

    /**
    * Schedules a repaint on the next animation frame when updates are enabled.
    */
    requestRepaint(): void {
        this.#syncNativeEditor();
		if (!this.#m_updatesEnabled)
			return;

		if (this.#m_frameRequest !== null)
			return;

		this.#m_frameRequest = requestAnimationFrame(() => {
			this.#m_frameRequest = null;
			this.#repaint();
		});
	}

    /**
    * Routes subsequent mouse events to a specific widget.
    * @param widget Widget that should grab mouse input.
    */
    grabMouse(widget: CWidget): void {
		this.#m_mouseGrabber = widget;
	}

    /**
    * Releases the current mouse grab.
    */
    releaseMouse(): void {
		this.#m_mouseGrabber = null;
	}

    /**
    * Returns the widget currently grabbing mouse input.
    * @returns Mouse grabber, or `null`.
    */
    mouseGrabber(): CWidget | null {
		return this.#m_mouseGrabber;
	}

    /**
    * Returns the widget currently under the pointer.
    * @returns Hovered widget, or `null`.
    */
    hoverWidget(): CWidget | null {
		return this.#m_hoverWidget;
	}

    /**
    * Closes all currently registered popup widgets.
    */
    closeAllPopups(): void
	{
		const popups = [...this.#m_popupWidgets];

		for (let i = popups.length - 1; i >= 0; --i)
			popups[i]!.close();
	}

    /**
    * Returns the registered popup widgets in stacking order.
    * @returns Snapshot of the popup widget list.
    */
    popupWidgets(): readonly CPopupWidget[] {
		return [...this.#m_popupWidgets];
	}

    /**
    * Registers a popup widget and moves it to the top of the popup stack.
    * @param widget Popup widget to register.
    */
    registerPopupWidget(widget: CPopupWidget): void {
		const index = this.#m_popupWidgets.indexOf(widget);
        if (index === -1) this.#m_popupFocus.set(widget, this.#m_focusWidget);

		if (index !== -1)
			this.#m_popupWidgets.splice(index, 1);

		this.#m_popupWidgets.push(widget);
		this.requestRepaint();
	}

    /**
    * Unregisters a popup widget.
    * @param widget Popup widget to unregister.
    */
    unregisterPopupWidget(widget: CPopupWidget): void {
		const index = this.#m_popupWidgets.indexOf(widget);

		if (index === -1)
			return;

		this.#m_popupWidgets.splice(index, 1);
        const previousFocus = this.#m_popupFocus.get(widget) ?? null;
        this.#m_popupFocus.delete(widget);
        if (this.#m_focusWidget !== null && this.#belongsToModal(this.#m_focusWidget, widget)) {
            this.setFocusWidget(previousFocus !== null && previousFocus.isVisible() && previousFocus.isEnabled()
                ? previousFocus : null);
        }
		this.requestRepaint();
	}

    /**
    * Registers a window widget and moves it to the top of the window stack.
    * @param widget Window widget to register.
    */
    registerWindowWidget(widget: CWidget): void {
		const index = this.#m_windowWidgets.indexOf(widget);

		if (index !== -1)
			this.#m_windowWidgets.splice(index, 1);

		this.#m_windowWidgets.push(widget);
		this.requestRepaint();
	}

    /**
    * Unregisters a window widget.
    * @param widget Window widget to unregister.
    */
    unregisterWindowWidget(widget: CWidget): void {
		const index = this.#m_windowWidgets.indexOf(widget);

		if (index === -1)
			return;

		this.#m_windowWidgets.splice(index, 1);
		this.requestRepaint();
	}

    /**
    * Checks whether a widget is registered as a window.
    * @param widget Widget to test.
    * @returns `true` if the widget is a registered window.
    */
    isWindowWidget(widget: CWidget): boolean {
		return this.#m_windowWidgets.includes(widget);
	}

    /**
    * Registers a modal widget after closing open popups.
    * @param widget Modal widget to register.
    */
    registerModalWidget(widget: CWidget): void
	{
		this.closeAllPopups();
		const index = this.#m_modalWidgets.indexOf(widget);

        if (this.topModalWidget() === widget) return;

        if (index !== -1) this.#removeModalFocus(widget);
        this.#m_modalFocus.set(widget, this.#saveFocus(widget));
		this.#m_modalWidgets.push(widget);
	}

    /** @internal Records focus before opening a non-modal dialog. */
    rememberNonModalFocus(dialog: CWidget): void {
        // Menu actions can open a dialog before the menu has dismissed itself.
        this.closeAllPopups();
        this.#m_nonModalFocus.set(dialog, this.#saveFocus(dialog));
    }

    /** @internal Discards the saved focus and optionally restores it after hiding the dialog. */
    restoreNonModalFocus(dialog: CWidget, hadFocus: boolean): void {
        const previous = this.#m_nonModalFocus.get(dialog);
        this.#m_nonModalFocus.delete(dialog);
        if (hadFocus && previous !== undefined && this.#m_focusWidget === null
            && previous.boundary === this.topModalWidget()) this.#restoreFocus(dialog, previous);
    }

    #saveFocus(widget: CWidget): SavedFocus {
        const boundary = this.topModalWidget();
        const focused = this.#m_focusWidget;
        const previous = focused !== null && (boundary === null || this.#belongsToModal(focused, boundary))
            && !this.#belongsToModal(focused, widget) ? focused : null;
        return {
            boundary, widget: previous,
            position: previous !== null ? this.#tabPosition(previous) : this.#m_hiddenFocusTabPosition
        };
    }

    /**
    * Unregisters a modal widget.
    * @param widget Modal widget to unregister.
    */
    unregisterModalWidget(widget: CWidget): void
	{
		const index = this.#m_modalWidgets.indexOf(widget);

		if (index === -1)
			return;

        const wasTop = this.topModalWidget() === widget;
        const previous = this.#removeModalFocus(widget);
        if (wasTop && previous !== undefined) this.#restoreFocus(widget, previous);
	}

    #restoreFocus(widget: CWidget, previous: SavedFocus): void {
        const boundary = this.topModalWidget();
        const target = previous.widget;
        if (previous.boundary === boundary && target !== null
            && (boundary === null || this.#belongsToModal(target, boundary))
            && target.canReceiveFocus() && !this.#belongsToModal(target, widget)) {
            target.setFocus();
        } else {
            this.#m_hiddenFocusTabPosition = previous.boundary === boundary ? previous.position : null;
            this.setFocusWidget(null);
        }
	}

    #removeModalFocus(widget: CWidget): SavedFocus | undefined {
        this.#m_modalWidgets.splice(this.#m_modalWidgets.indexOf(widget), 1);
        const previous = this.#m_modalFocus.get(widget);
        this.#m_modalFocus.delete(widget);
        if (previous !== undefined) {
            for (const [modal, saved] of this.#m_modalFocus) {
                if (saved.boundary === widget) this.#m_modalFocus.set(modal, previous);
            }
        }
        return previous;
    }

    /**
    * Returns the registered modal widgets.
    * @returns Snapshot of the modal widget stack.
    */
    modalWidgets(): readonly CWidget[]
	{
		return [...this.#m_modalWidgets];
	}

    /**
    * Returns the topmost modal widget.
    * @returns Top modal widget, or `null` when no modal widget is registered.
    */
    topModalWidget(): CWidget | null
	{
		if (this.#m_modalWidgets.length === 0)
			return null;

		return this.#m_modalWidgets[this.#m_modalWidgets.length - 1]!;
	}

    /**
    * Returns whether a tooltip is currently visible.
    * @returns `true` if a tooltip is visible.
    */
    toolTipVisible(): boolean
	{
		return this.#m_toolTipWidget?.isVisible() ?? false;
	}

    /**
    * Moves keyboard focus to the next or previous focusable widget.
    * @param forward `true` to move forward; `false` to move backward.
    * @param wrap Whether to continue at the opposite end of the sequence. Defaults to true for direct calls.
    * Keyboard Tab uses false outside modal dialogs and popups so the browser can move focus out of the canvas.
    * @returns `true` if focus was moved.
    */
    focusNextWidget(forward = true, wrap = true): boolean {
		const widgets = this.#focusableWidgets();

		if (widgets.length === 0)
			return false;

		const current = this.#m_focusWidget;
		let index = widgets.findIndex(widget => widget.focusTarget() === current);

		if (index < 0)
            index = this.#indexAfterHiddenFocus(widgets, forward, wrap);
        else {
            index += forward ? 1 : -1;
            if (wrap) index = (index + widgets.length) % widgets.length;
        }
        if (index < 0 || index >= widgets.length) return false;

        const widget = widgets[index]!;
        widget.setFocus();

        if (widget.focusTarget() === this.#m_focusWidget && !this.isWindowWidget(widget)) {
            for (let ancestor = widget.parent(); ancestor !== null; ancestor = ancestor.parent()) {
                ancestor.revealTabFocus(widget);
                if (this.isWindowWidget(ancestor)) break;
            }
        }

		return true;
	}

    /** @internal Keeps the current tab position when a focused subtree is about to be hidden. */
    rememberFocusBeforeHide(subtree: CWidget): void {
        const focused = this.#m_focusWidget;
        if (focused === null || !this.#belongsToModal(focused, subtree)) return;

        this.#m_hiddenFocusTabPosition = this.#tabPosition(focused);
    }

    #tabPosition(focused: CWidget): TabPosition | null {
        const widgets = this.#focusableWidgets();
        const index = widgets.findIndex(widget => widget.focusTarget() === focused);
        return index < 0 ? null : { widgets, index };
    }

    #indexAfterHiddenFocus(widgets: CWidget[], forward: boolean, wrap = true): number {
        const position = this.#m_hiddenFocusTabPosition;
        if (position !== null) {
            const step = forward ? 1 : -1;
            const available = new Map(widgets.map((widget, index) => [widget.focusTarget(), index]));
            const count = position.widgets.length;
            for (let offset = 1; offset < count; offset++) {
                const next = position.index + offset * step;
                if (!wrap && (next < 0 || next >= count)) return -1;
                const previousIndex = (next + count) % count;
                const index = available.get(position.widgets[previousIndex]!.focusTarget());
                if (index !== undefined) return index;
            }
        }
        if (position !== null && !wrap) return -1;
        return forward ? 0 : widgets.length - 1;
    }

    /** @internal Focus transfer shared by label clicks and Alt mnemonics. */
    focusLabelBuddy(label: CWidget, buddy: CWidget): boolean {
        if (!this.#canFocusLabelBuddy(label, buddy)) return false;
        const target = this.#labelBuddyFocusTarget(buddy)!;
        target.setFocus();
        return target.hasFocus();
    }

    #labelScope(widget: CWidget): CWidget {
        let scope = widget;
        while (scope.parent() !== null && !this.isWindowWidget(scope)
            && !this.#m_popupWidgets.includes(scope as CPopupWidget)) scope = scope.parent()!;
        return scope;
    }

    #labelBuddyFocusTarget(widget: CWidget): CWidget | null {
        if (!widget.isVisible() || !widget.isEnabled()) return null;
        if (widget.focusProxy() !== null)
            return widget.canReceiveFocus() ? widget.focusTarget() : null;
        if (widget.focusPolicy() !== CFocusPolicy.NoFocus)
            return widget.canReceiveFocus() ? widget : null;
        // Compatibility for composite controls not migrated to explicit proxies yet.
        for (const child of widget.children()) {
            if (!(child instanceof CWidget) || this.isWindowWidget(child)
                || this.#m_popupWidgets.includes(child as CPopupWidget)) continue;
            const target = this.#labelBuddyFocusTarget(child);
            if (target !== null) return target;
        }
        return null;
    }

    #canFocusLabelBuddy(label: CWidget, buddy: CWidget): boolean {
        const scope = this.#labelScope(label);
        const target = this.#labelBuddyFocusTarget(buddy);
        if (target === null || scope !== this.#labelScope(buddy) || scope !== this.#labelScope(target))
            return false;
        const boundary = this.#m_popupWidgets[this.#m_popupWidgets.length - 1] ?? this.topModalWidget();
        if (boundary !== null && (!this.#belongsToModal(label, boundary)
            || !this.#belongsToModal(buddy, boundary) || !this.#belongsToModal(target, boundary))) return false;
        for (const widget of [label, buddy]) {
            for (let current: CWidget | null = widget; current !== null; current = current.parent()) {
                if (!current.isVisible() || !current.isEnabled()) return false;
                if (current === scope) break;
            }
        }
        return true;
    }

    #dispatchLabelMnemonic(target: CWidget, event: CKeyEvent): boolean {
        if (!event.alt() || event.ctrl() || event.meta() || event.shift() || event.altGraph()
            || Array.from(event.key()).length !== 1) return false;
        const recorder = target as CWidget & { capturesShortcuts?: () => boolean };
        if (recorder.capturesShortcuts?.() === true) return false;
        const scope = this.#m_popupWidgets[this.#m_popupWidgets.length - 1]
            ?? this.topModalWidget() ?? this.#labelScope(target);
        type Label = CWidget & {
            mnemonic(): string; buddy(): CWidget | null; activateBuddy(): boolean;
        };
        const matches: Label[] = [];
        const key = event.key().normalize("NFC").toLowerCase();
        const visit = (widget: CWidget): void => {
            if (!widget.isVisible() || !widget.isEnabled()) return;
            if (widget !== scope && (this.isWindowWidget(widget)
                || this.#m_popupWidgets.includes(widget as CPopupWidget))) return;
            const label = widget as Partial<Label>;
            if (typeof label.mnemonic === "function" && typeof label.buddy === "function"
                && typeof label.activateBuddy === "function"
                && label.mnemonic().normalize("NFC").toLowerCase() === key) {
                const buddy = label.buddy();
                if (buddy !== null && this.#canFocusLabelBuddy(widget, buddy)) matches.push(widget as Label);
            }
            for (const child of widget.children()) if (child instanceof CWidget) visit(child);
        };
        visit(scope);
        if (matches.length === 0) return false;
        // Repeated mnemonics cycle between eligible buddies in visual tree order.
        const current = matches.findIndex(label =>
            this.#labelBuddyFocusTarget(label.buddy()!) === this.#m_focusWidget);
        const label = matches[(current + 1) % matches.length]!;
        if (!label.activateBuddy()) return false;
        event.accept();
        return true;
    }

    /** @internal Called by CWidget.setTabOrder(). */
    setTabOrder(first: CWidget, second: CWidget): void {
        if (first === second) return;
        const root = this.#tabOrderRoot(first);
        if (root !== this.#tabOrderRoot(second)) return;

        const widgets: CWidget[] = [];
        const visit = (widget: CWidget): void => {
            widgets.push(widget);
            for (const child of widget.children()) {
                if (child instanceof CWidget) visit(child);
            }
        };
        // Include hidden and NoFocus widgets so their configured position is
        // retained when they become eligible for keyboard focus later.
        visit(root);
        const ordered = this.#applyTabOrder(widgets);
        const firstIndex = ordered.indexOf(first);
        const secondIndex = ordered.indexOf(second);
        if (firstIndex < 0 || secondIndex < 0) return;
        ordered.splice(secondIndex, 1);
        ordered.splice(ordered.indexOf(first) + 1, 0, second);
        ordered.forEach((widget, position) => {
            this.#m_tabOrder.set(widget, { root, position });
        });
    }

    /**
    * Returns the active drag operation.
    * @returns Active drag, or `null`.
    */
    activeDrag(): CDrag | null {
		return this.#m_activeDrag;
	}

    /**
    * Returns the widget currently accepting the active toolkit drag, or null.
    */
    dragTarget(): CWidget | null {
		return this.#m_dragTarget;
	}

    /**
    * Registers an already active drag operation with the application.
    * @param drag Active drag operation to manage.
    */
    startDrag(drag: CDrag): void {
		if (!drag.isActive())
			return;

		if (this.#m_activeDrag !== null)
			this.cancelDrag();

		this.#m_activeDrag = drag;
		this.#m_dragTarget = null;
		this.#dismissToolTip();
	}

    /**
    * Cancels the active drag operation and notifies the current drag target.
    */
    cancelDrag(): void {
		if (this.#m_activeDrag === null)
			return;

		if (this.#m_dragTarget !== null) {
			const event = new CDragLeaveEvent();
			event.ignore();
			this.#m_dragTarget.event(event);
		}

		this.#m_activeDrag.cancel();
		this.#m_activeDrag = null;
		this.#m_dragTarget = null;
	}

    /**
    * Returns the application clipboard.
    * @returns Application clipboard instance.
    */
    clipboard(): CClipboard {
		return this.#m_clipboard;
	}

	#mouseButton(button: number): CMouseButton {
		switch (button) {
		case 0:
			return CMouseButton.LeftButton;

		case 1:
			return CMouseButton.MiddleButton;

		case 2:
			return CMouseButton.RightButton;

		default:
			return CMouseButton.NoButton;
		}
	}

	#canvasPosition(event: MouseEvent): CPoint {
		const canvas = this.canvas();
		const rect = canvas.getBoundingClientRect();

		return new CPoint(
			(event.clientX - rect.left - (canvas.clientLeft || 0)) * this.#m_paintDevice.width() / (canvas.clientWidth || rect.width || 1),
			(event.clientY - rect.top - (canvas.clientTop || 0)) * this.#m_paintDevice.height() / (canvas.clientHeight || rect.height || 1)
		);
	}

	#widgetAt(x: number, y: number): CWidget | null
	{
		for (let i = this.#m_popupWidgets.length - 1; i >= 0; --i) {
			const popup = this.#m_popupWidgets[i]!;

			const target = popup.widgetAt(
				x - popup.x(),
				y - popup.y()
			);

			if (target !== null)
				return target;
		}

		const modal = this.topModalWidget();
		if (modal !== null) {
			const pos = modal.mapFromCanvas(x, y);
			return modal.widgetAt(pos.x(), pos.y());
		}

		for (let i = this.#m_windowWidgets.length - 1; i >= 0; --i) {
			const windowWidget = this.#m_windowWidgets[i]!;
			if (!windowWidget.isVisible())
				continue;

			const pos = windowWidget.mapFromCanvas(x, y);
			const target = windowWidget.widgetAt(pos.x(), pos.y());

			if (target !== null)
				return target;
		}

		const widgets = [...this.#m_topLevelWidgets];

		for (let i = widgets.length - 1; i >= 0; --i) {
			const widget = widgets[i]!;

			const target = widget.widgetAt(
				x - widget.x(),
				y - widget.y()
			);

			if (target !== null)
				return target;
		}

		return null;
	}

    #touchTargetAt(position: CPoint, enabledFrom?: CWidget): CWidget | null {
        const target = this.#widgetAt(position.x(), position.y());
        if (target === null) return null;

        const modal = this.topModalWidget();
        const popup = this.#m_popupWidgets.at(-1);
        if ((modal !== null && !this.#belongsToModal(target, modal))
            || (popup !== undefined && !this.#belongsToModal(target, popup))) return null;

        for (let widget: CWidget | null = target; widget !== null; widget = widget.parent()) {
            if (!widget.isVisible() || widget.inputBlocker() !== null) return null;
        }
        return (enabledFrom ?? target).isEnabled() ? target : null;
    }

    #beginTouchPan(event: PointerEvent): boolean {
        if (this.#m_touchPan !== null || this.#m_mouseGrabber !== null || this.#m_activeDrag !== null) return false;

        const origin = this.#canvasPosition(event);
        const target = this.#touchTargetAt(origin);
        if (target === null) return false;

        const boundary = this.#m_popupWidgets.at(-1) ?? this.topModalWidget();
        for (let child = target; child !== boundary && !this.isWindowWidget(child);) {
            const parent = child.parent();
            if (parent === null) break;

            const area = parent.touchScrollAreaFor(child);
            if (area === false) return false;
            if (area !== null) {
                this.#m_touchPan = {
                    pointerId: event.pointerId, target, area, origin,
                    clientX: event.clientX, clientY: event.clientY,
                    lastPosition: origin, outermost: area, mode: "pending"
                };
                this.#dismissToolTip();
                this.canvas().setPointerCapture(event.pointerId);
                return true;
            }
            child = parent;
        }
        return false;
    }

    #moveTouchPan(event: PointerEvent): void {
        const pan = this.#m_touchPan;
        if (pan === null || pan.mode === "cancelled") return;

        const viewport = pan.outermost.viewport();
        const hit = this.#touchTargetAt(pan.origin, pan.mode === "pending" ? undefined : viewport);
        if (hit === null || !this.#belongsToModal(hit, viewport)
            || !pan.area.isVisible() || !pan.area.isEnabled()) {
            pan.mode = "cancelled";
            return;
        }

        if (pan.mode === "pending") {
            const dx = Math.abs(event.clientX - pan.clientX);
            const dy = Math.abs(event.clientY - pan.clientY);
            if (Math.max(dx, dy) < CApplication.#TOUCH_PAN_THRESHOLD) return;
            pan.mode = dy >= dx ? "vertical" : "horizontal";
            this.#m_lastClick = null;
        }

        const horizontal = pan.mode === "horizontal";
        const orientation = horizontal ? COrientation.Horizontal : COrientation.Vertical;
        const position = this.#canvasPosition(event);
        let remaining = horizontal
            ? pan.lastPosition.x() - position.x()
            : pan.lastPosition.y() - position.y();
        pan.lastPosition = position;

        const boundary = this.#m_popupWidgets.at(-1) ?? this.topModalWidget();
        if (boundary !== null && !this.#belongsToModal(pan.area, boundary)) {
            pan.mode = "cancelled";
            return;
        }
        let area: CScrollArea | null = pan.area;
        for (let child: CWidget | null = pan.area; child !== null; child = child.parent()) {
            if (area !== null && area.canTouchScroll(orientation)) {
                const before = horizontal ? area.scrollX() : area.scrollY();
                if (horizontal) area.setScrollX(before + remaining);
                else area.setScrollY(before + remaining);
                const moved = (horizontal ? area.scrollX() : area.scrollY()) - before;
                if (moved !== 0 && this.#belongsToModal(pan.outermost, area)) pan.outermost = area;
                remaining -= moved;
            }

            if (Math.abs(remaining) < 1e-9 || child === boundary || this.isWindowWidget(child)) break;
            const nextArea = child.parent()?.touchScrollAreaFor(child);
            if (nextArea === false) break;
            area = nextArea ?? null;
        }
    }

    #onLostPointerCapture = (event: PointerEvent): void => {
        if (this.#m_touchPan !== null && this.#m_touchPan.pointerId === event.pointerId)
            this.#m_touchPan = null;
    };

    #releasePointerCapture(pointerId: number): void {
        const canvas = this.canvas();
        if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
    }

	#dropTargetAt(x: number, y: number): CWidget | null {
		let target = this.#widgetAt(x, y);

		while (target !== null) {
			if (target.isEnabled() && target.acceptDrops())
				return target;

			target = target.parent();
		}

		return null;
	}

	#repaint(): void {
		const painter = new CPainter(this.#m_paintDevice);

		painter.clearRect(new CRect(
			0, 0, this.#m_paintDevice.width(),
			this.#m_paintDevice.height()
		));

		for (const widget of this.#m_topLevelWidgets)
			widget.render(painter);

		for (const windowWidget of this.#m_windowWidgets) {
			if (!windowWidget.isVisible())
				continue;

			const origin = windowWidget.mapToCanvas(0, 0);

			painter.save();
			try {
				painter.translate(
					origin.x() - windowWidget.x(),
					origin.y() - windowWidget.y()
				);
				windowWidget.render(painter);
			} finally {
				painter.restore();
			}
		}

		for (const popup of this.#m_popupWidgets)
			popup.render(painter);

		if (this.#m_toolTipWidget?.isVisible())
			this.#m_toolTipWidget.render(painter);
	}

	#dispatchMouseEvent(type: CEventType, pointerEvent: PointerEvent): void
	{
		const position = this.#canvasPosition(pointerEvent);
		if (type === CEventType.MousePress && this.#m_popupWidgets.length > 0) {
			const popupIndex = this.#popupAt(position.x(), position.y());

			if (popupIndex === -1) {
				this.#closeAllPopups();
				return;
			}

			this.#closePopupsAbove(popupIndex);
		}

		let target = this.#m_mouseGrabber;
		if (target === null)
			target = this.#widgetAt(position.x(), position.y());

        if (target !== null && !target.isEnabled() && type !== CEventType.MouseMove) {
            if (type === CEventType.MouseRelease) this.#releasePointer(pointerEvent);
            else this.#m_lastClick = null;
            return;
        }

		if (type === CEventType.MousePress && target !== null)
			this.#m_clickCount = this.#countMouseClicks(target, pointerEvent, position);
		if (type === CEventType.MouseMove && this.#m_lastClick !== null
			&& Math.hypot(position.x() - this.#m_lastClick.x,
				position.y() - this.#m_lastClick.y) > 5)
			this.#m_lastClick = null;
		const clickCount = type === CEventType.MousePress || type === CEventType.MouseRelease
			? this.#m_clickCount : 1;

		while (target !== null) {
			const oldFocus = this.#m_focusWidget;

			if (this.#sendMouseEvent(target, type, pointerEvent, clickCount)) {
				if (type === CEventType.MousePress) {
					if (this.#m_focusWidget === oldFocus && target.acceptsClickFocus())
						target.setFocus();

					this.grabMouse(target);
					this.canvas().setPointerCapture(pointerEvent.pointerId);
				}
				break;
			}

			target = target.parent();
		}

		if (type === CEventType.MouseRelease)
			this.#releasePointer(pointerEvent);

		if (type === CEventType.MouseMove) {
			if (this.#m_hoverWidget === null)
				this.#setCursor(CCursorShape.Arrow);
			else
				this.#setCursor(this.#m_hoverWidget.cursor());
		}
	}

	#dispatchDoubleClick(mouseEvent: MouseEvent): void {
		const position = this.#canvasPosition(mouseEvent);
		let target = this.#widgetAt(position.x(), position.y());
        if (target !== null && !target.isEnabled()) return;
		this.#m_clickCount = Math.max(2, mouseEvent.detail || 2);
		if (target !== null)
			this.#m_lastClick = { widget: target, button: mouseEvent.button,
				x: position.x(), y: position.y(), time: Date.now(), count: this.#m_clickCount };

		while (target !== null) {
			if (this.#sendMouseEvent(
				target, CEventType.MouseDoubleClick, mouseEvent, this.#m_clickCount
			))
				break;

			target = target.parent();
		}
	}

	#dispatchWheelEvent(type: CEventType, wheelEvent: WheelEvent): void {
		let target = this.#m_hoverWidget;
		if (target === null)
			return;

		while (target !== null) {
			if (this.#sendWheelEvent(target, type, wheelEvent)) {
				if (type === CEventType.Wheel && (target.focusPolicy() & CFocusPolicy.WheelFocus)
						=== CFocusPolicy.WheelFocus)
					target.setFocus();
				break;
			}
			target = target.parent();
		}
	}

    #keyboardBoundary(): CWidget | null {
        const focus = this.#m_focusWidget;
        for (let i = this.#m_popupWidgets.length - 1; i >= 0; --i) {
            const popup = this.#m_popupWidgets[i]!;
            if (focus !== null && this.#belongsToModal(focus, popup)) return popup;
            // A non-focusing popup shares keyboard input only with its original owner.
            if (popup.takesKeyboardFocus() || focus === null || this.#m_popupFocus.get(popup) !== focus)
                return popup;
        }
        return this.topModalWidget();
    }

	#dispatchKeyEvent(type: CEventType, keyboardEvent: KeyboardEvent): void {
        if (this.#isExternalDomEvent(keyboardEvent)) return;
        if (this.#nativeEditor !== null && keyboardEvent.target === this.canvas() &&
            (keyboardEvent.isComposing || keyboardEvent.key === "Process" || keyboardEvent.key === "Dead")) return;
		if (type === CEventType.KeyPress && keyboardEvent.key === "Escape" &&
			this.#m_popupWidgets.length > 0) {
			const popup = this.#m_popupWidgets[this.#m_popupWidgets.length - 1]!;
			popup.close();
			keyboardEvent.preventDefault();
			return;
		}

        const boundary = this.#keyboardBoundary();
        const focus = this.#m_focusWidget;
        let target = (focus !== null && focus.isVisible() && focus.isEnabled()
            && (boundary === null || this.#belongsToModal(focus, boundary)) ? focus : null)
            ?? boundary;
        if (target === null) {
            // A window action remains available even when an editor clears focus.
            const windows = [...this.#m_topLevelWidgets, ...this.#m_windowWidgets];
            for (let i = windows.length - 1; i >= 0; --i) {
                const candidate = windows[i]!;
                if (candidate.isVisible() && candidate.isEnabled()) { target = candidate; break; }
            }
        }
		if (target === null)
			return;

		const requestsContextMenu = keyboardEvent.key === "ContextMenu"
			|| (keyboardEvent.key === "F10" && keyboardEvent.shiftKey);
		if (type === CEventType.KeyPress && requestsContextMenu
			&& !keyboardEvent.ctrlKey && !keyboardEvent.altKey && !keyboardEvent.metaKey
			&& this.#dispatchKeyboardContextMenuEvent(target)) {
			if (typeof keyboardEvent.preventDefault === "function")
				keyboardEvent.preventDefault();
			return;
		}

		const altGraph = typeof keyboardEvent.getModifierState === "function"? 
			keyboardEvent.getModifierState("AltGraph") : false;
		const event = new CKeyEvent(type, keyboardEvent.key,
			keyboardEvent.ctrlKey, keyboardEvent.shiftKey,
			keyboardEvent.altKey, keyboardEvent.metaKey, keyboardEvent.code, 
			altGraph);

		if (type === CEventType.KeyPress && (this.#dispatchShortcut(target, event)
            || this.#dispatchLabelMnemonic(target, event))) {
			keyboardEvent.preventDefault?.();
			return;
		}

        // Let the browser produce a ClipboardEvent with the real system data.
        // Preventing keydown here would suppress the subsequent paste/copy event.
        const key = keyboardEvent.key.toLowerCase();
        if (type === CEventType.KeyPress && typeof ClipboardEvent !== "undefined" &&
            (event.ctrl() || event.meta()) && !event.alt() && !event.altGraph() &&
            (!event.shift() || key === "v") && ["c", "x", "v"].includes(key) &&
            (key === "c" ? this.#clipboardEditor("copy") :
                key === "v" ? this.#clipboardEditor("paste") : this.#clipboardEditor("cut")) !== null) return;

		while (target !== null) {
			if (target.event(event))
				break;

			// A non-modal child window must not activate its owner's default button.
            const stopAtWindow: boolean = this.isWindowWidget(target)
    			&& (event.key() === "Enter" || event.key() === "Return");
            target = target === boundary || stopAtWindow ? null : target.parent();
		}

		if (event.isAccepted()) {
			if (typeof keyboardEvent.preventDefault === "function")
				keyboardEvent.preventDefault();
			return;
		}

        if (type === CEventType.KeyPress && keyboardEvent.key === "Tab"
            && !keyboardEvent.ctrlKey && !keyboardEvent.altKey && !keyboardEvent.metaKey) {
            if (this.focusNextWidget(!keyboardEvent.shiftKey, boundary !== null) || boundary !== null) {
                keyboardEvent.preventDefault();
            } else {
                // Leave the DOM default Tab action intact at the canvas boundary.
                this.setFocusWidget(null);
                this.#m_hiddenFocusTabPosition = null;
            }
        }
	}

    #isExternalDomEvent(event: Event): boolean {
        const canvas = this.canvas();
        const composed = event.composedPath?.();
        const path = composed?.length ? composed : [event.target];
        if (path.includes(canvas)) return false;

        // Native editors may be hidden by shadow-root event retargeting. A focused
        // external host also protects controls inside a closed shadow root.
        const document = canvas.ownerDocument;
        const active = document.activeElement;
        if (active != null && active !== canvas && active !== document.body
            && active !== document.documentElement) return true;

        return path.some(target => this.#isDomEditor(target)
            || (target != null && (target as Element).nodeType === 1
                && target !== document.body && target !== document.documentElement));
    }

    #isDomEditor(target: EventTarget | null): boolean {
        let element = target as HTMLElement | null;
        while (element != null) {
            if (["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName)
                || element.isContentEditable === true) return true;
            const editable = element.getAttribute?.("contenteditable");
            if (editable === "false") return false;
            if (editable === "" || editable === "true" || editable === "plaintext-only") return true;
            element = element.parentElement;
        }
        return false;
    }

    #clipboardEditor(): CClipboardEditor | null;
    #clipboardEditor(mode: "copy"): CClipboardSource | null;
    #clipboardEditor(mode: "paste"): CClipboardPasteTarget | null;
    #clipboardEditor(mode: "cut"): CClipboardEditor | CClipboardCutTarget | null;
    #clipboardEditor(mode: "copy" | "paste" | "cut" | "edit" = "edit"): CClipboardSource | CClipboardPasteTarget | CClipboardCutTarget | null {
        let widget = this.#m_focusWidget;
        const boundary = this.#keyboardBoundary();
        if (widget === null || (boundary !== null && boundary !== undefined && !this.#belongsToModal(widget, boundary))) return null;
        // Validate the whole ancestry before touching the clipboard.
        for (let owner: CWidget | null = widget; owner !== null; owner = owner.parent()) {
            if (!owner.isVisible() || !owner.isEnabled()) return null;
            if (owner === boundary) break;
        }
        while (widget !== null) {
            if (widget.inputBlocker() !== null) return null;
            const candidate = widget as Partial<CClipboardEditor & CClipboardCutTarget>;
            if (mode === "cut" && typeof candidate.cutSelection === "function")
                return widget as CClipboardCutTarget;
            if (mode === "paste" && typeof candidate.paste === "function")
                return widget as CClipboardPasteTarget;
            if (mode !== "paste" && typeof candidate.selectedText === "function" && typeof candidate.copy === "function" &&
                (mode === "copy" || (typeof candidate.cut === "function" && typeof candidate.paste === "function" &&
                    typeof candidate.isReadOnly === "function"))) return widget as CClipboardSource;
            if (widget === boundary) break;
            widget = widget.parent();
        }
        return null;
    }

    #dispatchClipboardEvent(kind: "copy" | "cut" | "paste", event: ClipboardEvent): void {
        if (event.defaultPrevented || this.#isExternalDomEvent(event)) return;
        const data = event.clipboardData;
        if (data == null) return;
        if (kind === "paste") {
            const target = this.#clipboardEditor("paste");
            if (target === null || target.isReadOnly?.() || target.canPaste?.() === false) return;
            // WebKit may expose plain text while reporting no MIME types.
            // Empty data must not insert cached text or erase the current selection.
            const text = data.getData("text/plain");
            if (text === "") return;
            this.#m_clipboard.withNativeClipboard(() => {
                this.#m_clipboard.setText(text);
                target.paste();
            });
        } else {
            const editor = kind === "cut" ? this.#clipboardEditor("cut") : null;
            if (editor !== null && "cutSelection" in editor) {
                let text: string | undefined;
                editor.cutSelection(value => {
                    data.setData("text/plain", value);
                    text = value;
                });
                if (text !== undefined) {
                    const cutText = text;
                    this.#m_clipboard.withNativeClipboard(() => this.#m_clipboard.setText(cutText));
                }
                event.preventDefault();
                return;
            }
            const source = kind === "copy" ? this.#clipboardEditor("copy") : editor;
            if (source === null || editor?.isReadOnly()) return;
            const canCopy = source.canCopy?.();
            if (canCopy === false) {
                event.preventDefault();
                return;
            }
            const text = source.selectedText();
            if (text.length === 0 && canCopy !== true) return;
            data.setData("text/plain", text);
            this.#m_clipboard.withNativeClipboard(() => {
                if (kind === "cut") editor?.cut(); else source.copy(text);
            });
        }
        event.preventDefault();
    }

	#dispatchShortcut(focused: CWidget, event: CKeyEvent): boolean {
		const recorder = focused as CWidget & { capturesShortcuts?: () => boolean };
		if (recorder.capturesShortcuts?.() === true) return false;
		const boundary = this.#keyboardBoundary();
		if (boundary && !this.#belongsToModal(focused, boundary)) return false;
		const path: CWidget[] = [];
		let current: CWidget | null = focused;
		while (current !== null) {
			if (!current.isVisible() || !current.isEnabled()) return false;
			path.push(current);
			if (current === boundary) break;
			current = current.parent();
		}
		for (const owner of path) {
            if (owner.inputBlocker() !== null) continue;
			const matches = (owner as CObject).children().filter((child): child is CShortcut =>
				child instanceof CShortcut && child.matches(event));
			if (matches.length === 0) continue;
			event.accept();
			if (matches.length === 1) matches[0]!.activated.emit();
			else for (const shortcut of matches) shortcut.activatedAmbiguously.emit();
			return true;
		}
		return false;
	}

	#updateHoverWidget(pointerEvent: PointerEvent): void {
		const position = this.#canvasPosition(pointerEvent);
		const widget = this.#widgetAt(position.x(), position.y());

		if (widget === this.#m_hoverWidget)
			return;

		const oldWidget = this.#m_hoverWidget;
		this.#m_hoverWidget = widget;
		if (this.#m_hoverWidget === null)
			this.#setCursor(CCursorShape.Arrow);
		else
			this.#setCursor(this.#m_hoverWidget.cursor());

		if (oldWidget !== null)
			this.#sendMouseEvent(
				oldWidget, CEventType.MouseLeave, pointerEvent
			);

		if (widget !== null)
			this.#sendMouseEvent(
				widget, CEventType.MouseEnter, pointerEvent
			);
	}

    /** Pointer events commonly have detail=0, so keep a fallback click sequence. */
    #countMouseClicks(widget: CWidget, event: MouseEvent, position: CPoint): number {
		const time = Date.now();
		const previous = this.#m_lastClick;
		const continues = previous !== null && previous.widget === widget
			&& previous.button === event.button && time - previous.time <= 500
			&& Math.hypot(position.x() - previous.x, position.y() - previous.y) <= 5;
		const count = Number.isFinite(event.detail) && event.detail > 0
			? Math.trunc(event.detail)
			: continues && previous.count < 3 ? previous.count + 1 : 1;
		this.#m_lastClick = { widget, button: event.button, x: position.x(), y: position.y(),
			time, count };
		return count;
	}

	#sendMouseEvent(widget: CWidget, type: CEventType, mouseEvent: MouseEvent,
		clickCount = 1): boolean {
		const position = this.#canvasPosition(mouseEvent);
		const localPosition = widget.mapFromCanvas(
			position.x(), position.y()
		);

		const event = new CMouseEvent(type, localPosition.x(), localPosition.y(),
				this.#mouseButton(mouseEvent.button), mouseEvent.shiftKey, clickCount, mouseEvent.ctrlKey);

		return widget.event(event);
	}

	#sendWheelEvent(widget: CWidget, type: CEventType, wheelEvent: WheelEvent): boolean {
		const position = this.#canvasPosition(wheelEvent);
        const localPosition = widget.mapFromCanvas(position.x(), position.y());
        const event = new CWheelEvent(wheelEvent.deltaX, wheelEvent.deltaY,
            localPosition.x(), localPosition.y(), wheelEvent.shiftKey);
		return widget.event(event);
	}

	#belongsToModal(widget: CWidget, modal: CWidget): boolean
	{
		let current: CWidget | null = widget;

		while (current !== null) {
			if (current === modal)
				return true;

			current = current.parent();
		}

		return false;
	}

	#popupAt(x: number, y: number): number {
		for (let i = this.#m_popupWidgets.length - 1; i >= 0; --i) {
			const popup = this.#m_popupWidgets[i]!;
			const target = popup.widgetAt(x - popup.x(), y - popup.y());

			if (target !== null)
				return i;
		}

		return -1;
	}

	#closePopupsAbove(index: number): void {
		const popups = [...this.#m_popupWidgets];

		for (let i = popups.length - 1; i > index; --i)
			popups[i]!.close();
	}

	#closeAllPopups(): void {
		const popups = [...this.#m_popupWidgets];

		for (let i = popups.length - 1; i >= 0; --i)
			popups[i]!.close();
	}

	#updateToolTipTarget(): void
	{
		let target = this.#m_hoverWidget;

		while (target !== null && target.toolTip().length === 0)
			target = target.parent();

		if (target === this.#m_toolTipTarget)
			return;

		this.#cancelToolTipTimer();
		this.#hideToolTip();

		this.#m_toolTipTarget = target;

		if (target === null)
			return;

		this.#m_toolTipTimer.start(CApplication.#TOOL_TIP_DELAY);
	}

	async #ensureToolTipWidget(): Promise<CToolTipWidget>
	{
		if (this.#m_toolTipWidget !== null)
			return this.#m_toolTipWidget;

		const { CToolTipWidget } = await import("../widgets/CToolTipWidget.js");
		const widget = new CToolTipWidget();

		this.unregisterTopLevelWidget(widget);
		widget.hide();

		this.#m_toolTipWidget = widget;

		return widget;
	}

	async #showToolTip(): Promise<void>
	{
		let target = this.#m_toolTipTarget;
		if (target === null || target.toolTip().length === 0)
			return;

		const toolTipWidget = await this.#ensureToolTipWidget();
		target = this.#m_toolTipTarget;

		if (target === null || target.toolTip().length === 0)
			return;

		toolTipWidget.setText(target.toolTip());
		let x = this.#m_mouseX + CApplication.#TOOL_TIP_OFFSET_X;
		let y = this.#m_mouseY + CApplication.#TOOL_TIP_OFFSET_Y;
		const canvas = this.#m_paintDevice;

		if (x + toolTipWidget.width() > canvas.width())
			x = canvas.width() - toolTipWidget.width();
		if (y + toolTipWidget.height() > canvas.height())
			y = this.#m_mouseY - toolTipWidget.height() - 8;

		x = Math.max(0, x);
		y = Math.max(0, y);

		toolTipWidget.move(x, y);
		toolTipWidget.show();

		this.requestRepaint();
	}

	#hideToolTip(): void
	{
		if (!this.#m_toolTipWidget?.isVisible())
			return;

		this.#m_toolTipWidget.hide();
		this.requestRepaint();
	}

	#cancelToolTipTimer(): void
	{
		this.#m_toolTipTimer.stop();
	}

	#dismissToolTip(): void
	{
		this.#cancelToolTipTimer();
		this.#hideToolTip();
		this.#m_toolTipTarget = null;
	}

	#setCursor(crsr: CCursorShape): void {
		let shape = "";
		switch (crsr) {
			case CCursorShape.Arrow:
				shape = "default";
				break;
			case CCursorShape.SplitH:
				shape = "col-resize";
				break;
			case CCursorShape.SplitV:
				shape = "row-resize";
				break;
			case CCursorShape.PointingHand:
				shape = "pointer";
				break;
			case CCursorShape.IBeam:
				shape = "text";
				break;
			case CCursorShape.Cross:
				shape = "crosshair";
				break;
			case CCursorShape.SizeFDiag:
				shape = "nwse-resize";
				break;
			case CCursorShape.Grab:
				shape = "grab";
				break;
			case CCursorShape.Grabbing:
				shape = "grabbing";
				break;
			case CCursorShape.Disabled:
				shape = "not-allowed";
				break;
		}

		if (shape.length > 0)
			this.canvas().style.cursor = shape;
	}

    #tabOrderRoot(widget: CWidget): CWidget {
        let root = widget;
        while (root.parent() !== null) root = root.parent()!;
        return root;
    }

    #applyTabOrder(widgets: CWidget[]): CWidget[] {
        const result = [...widgets];
        const groups = new Map<CWidget, number[]>();
        for (let i = 0; i < widgets.length; ++i) {
            const widget = widgets[i]!;
            const entry = this.#m_tabOrder.get(widget);
            // Reparented widgets do not carry their old hierarchy's order.
            if (!entry || entry.root !== this.#tabOrderRoot(widget)) continue;
            const slots = groups.get(entry.root) ?? [];
            slots.push(i);
            groups.set(entry.root, slots);
        }
        for (const slots of groups.values()) {
            const ordered = slots.map(i => widgets[i]!).sort((a, b) =>
                this.#m_tabOrder.get(a)!.position - this.#m_tabOrder.get(b)!.position);
            slots.forEach((slot, i) => { result[slot] = ordered[i]!; });
        }
        return result;
    }

    #focusableWidgets(): CWidget[] {
        const result: CWidget[] = [];
        const visited = new Set<CWidget>();
        const boundary = this.#m_popupWidgets[this.#m_popupWidgets.length - 1]
            ?? this.topModalWidget();
        const visit = (widget: CWidget): void => {
            if (visited.has(widget) || !widget.isVisible() || !widget.isEnabled()) return;
            visited.add(widget);
            if (widget.acceptsTabFocus() && widget.canReceiveFocus()) result.push(widget);
            for (const child of widget.children()) {
                if (child instanceof CWidget) visit(child);
            }
        };
        if (boundary !== null) {
            visit(boundary);
        } else {
            for (const widget of this.#m_topLevelWidgets) visit(widget);
            // Parentless non-modal dialogs are registered as windows only.
            for (const widget of this.#m_windowWidgets) visit(widget);
        }
        const representatives = new Map<CWidget, CWidget>();
        for (const widget of result) {
            const target = widget.focusTarget();
            if (!widget.canReceiveFocus() || this.#labelScope(widget) !== this.#labelScope(target)
                || (boundary !== null && !this.#belongsToModal(target, boundary))) continue;
            const existing = representatives.get(target);
            // Prefer the logical composite over its internal input, before
            // applying custom tab order. This keeps setTabOrder(combo, next) useful.
            if (existing === undefined || (existing.focusProxy() === null && widget.focusProxy() !== null))
                representatives.set(target, widget);
        }
        return this.#applyTabOrder(result.filter(widget =>
            representatives.get(widget.focusTarget()) === widget));
    }

    /** Opens a keyboard context menu at the focused widget's centre. */
    #dispatchKeyboardContextMenuEvent(focused: CWidget): boolean {
		if (!focused.isEnabled() || !focused.isVisible())
			return false;

		const position = focused.mapToCanvas(
			Math.max(0, Math.floor(focused.width() / 2)),
			Math.max(0, Math.floor(focused.height() / 2)));
		let target: CWidget | null = focused;
		while (target !== null) {
			const event = new CContextMenuEvent(CContextMenuReason.Keyboard,
				target.mapFromCanvas(position.x(), position.y()), position);
			if (target.event(event))
				return true;
			target = target.parent();
		}
		return false;
	}

	#dispatchContextMenuEvent(domEvent: PointerEvent): void {
		const position = this.#canvasPosition(domEvent);
		let target = this.#widgetAt(position.x(), position.y());

		while (target !== null) {
			const localPosition = target.mapFromCanvas(
				position.x(), position.y());

			const event = new CContextMenuEvent(
				CContextMenuReason.Mouse,
				localPosition,
				position
			);

			if (target.event(event)) {
				domEvent.preventDefault();
				return;
			}

			target = target.parent();
		}
	}

	#releasePointer(event: PointerEvent): void {
		this.releaseMouse();

		this.#releasePointerCapture(event.pointerId);
	}

	#proposedDragAction(): CDropAction {
		const drag = this.#m_activeDrag;

		if (drag === null)
			return CDropAction.IgnoreAction;

		if (drag.defaultAction() !== CDropAction.IgnoreAction)
			return drag.defaultAction();

		const actions = drag.supportedActions();

		if ((actions & CDropAction.CopyAction) !== 0)
			return CDropAction.CopyAction;

		if ((actions & CDropAction.MoveAction) !== 0)
			return CDropAction.MoveAction;

		if ((actions & CDropAction.LinkAction) !== 0)
			return CDropAction.LinkAction;

		return CDropAction.IgnoreAction;
	}

	#sendDragEnterEvent(widget: CWidget, position: CPoint): boolean {
		const drag = this.#m_activeDrag;

		if (drag === null || drag.mimeData() === null)
			return false;

		const localPosition = widget.mapFromCanvas(
			position.x(), position.y());

		const event = new CDragEnterEvent(localPosition,
			drag.mimeData()!, drag.supportedActions(),
			this.#proposedDragAction());

		event.ignore();
		widget.event(event);

		return event.isAccepted();
	}

	#sendDragMoveEvent(widget: CWidget, position: CPoint): boolean {
		const drag = this.#m_activeDrag;

		if (drag === null || drag.mimeData() === null)
			return false;

		const localPosition = widget.mapFromCanvas(
			position.x(), position.y());

		const event = new CDragMoveEvent(localPosition,
			drag.mimeData()!, drag.supportedActions(),
			this.#proposedDragAction());

		event.ignore();
		widget.event(event);

		return event.isAccepted();
	}

	#dispatchDragMove(pointerEvent: PointerEvent): void {
		const position = this.#canvasPosition(pointerEvent);
		let target = this.#dropTargetAt(position.x(), position.y());

		if (target !== this.#m_dragTarget) {
			if (this.#m_dragTarget !== null) {
				const leaveEvent = new CDragLeaveEvent();
				leaveEvent.ignore();
				this.#m_dragTarget.event(leaveEvent);
			}

			this.#m_dragTarget = null;

			if (target !== null &&
				this.#sendDragEnterEvent(target, position))
				this.#m_dragTarget = target;

			return;
		}

		if (target !== null)
			this.#sendDragMoveEvent(target, position);
	}

	#dispatchDrop(pointerEvent: PointerEvent): void {
		const drag = this.#m_activeDrag;

		if (drag === null)
			return;

		let action = CDropAction.IgnoreAction;

		if (this.#m_dragTarget !== null && drag.mimeData() !== null) {
			const position = this.#canvasPosition(pointerEvent);
			const localPosition = this.#m_dragTarget.mapFromCanvas(
				position.x(), position.y());

			const event = new CDropEvent(localPosition,
				drag.mimeData()!, drag.supportedActions(),
				this.#proposedDragAction());

			event.ignore();
			this.#m_dragTarget.event(event);

			if (event.isAccepted())
				action = event.dropAction();
		}

		drag.finish(action);
		this.#m_activeDrag = null;
		this.#m_dragTarget = null;
	}
}
