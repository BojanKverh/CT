/** @module Painting/CCanvasPaintDevice */
import { CPaintDevice } from "./CPaintDevice.js";
import { CCanvasPaintEngine } from "./CCanvasPaintEngine.js";

/**
 * Paint device backed by an HTML canvas element.
 *
 * Wrap an HTMLCanvasElement to use the toolkit's Canvas 2D paint engine. width()/height() report logical
 * CSS-pixel dimensions; resize() synchronizes the bitmap for the requested device-pixel ratio without
 * changing the canvas's CSS size.
 *
 * {@link Core/CApplication!CApplication | CApplication} normally manages this device and viewport synchronization. Custom drawing code
 * should use its {@link Painting/CPainter!CPainter | CPainter} rather than manipulate the underlying context, because the engine
 * maintains drawing state and coordinate scaling for the logical surface.
 */
export class CCanvasPaintDevice extends CPaintDevice {
    #m_canvas: HTMLCanvasElement;
    #m_width: number;
    #m_height: number;
    #m_paintEngine: CCanvasPaintEngine;

    /** Creates a paint device for the specified canvas. */
    constructor(canvas: HTMLCanvasElement) {
        super();

        const context = canvas.getContext("2d");

        if (context === null)
            throw new Error("Unable to create 2D canvas rendering context.");

        this.#m_canvas = canvas;
        this.#m_width = canvas.width;
        this.#m_height = canvas.height;
        this.#m_paintEngine = new CCanvasPaintEngine(context);
    }

    /** Returns the logical canvas width in CSS pixels. */
    width(): number {
        return this.#m_width;
    }

    /** Returns the logical canvas height in CSS pixels. */
    height(): number {
        return this.#m_height;
    }

    /** Synchronizes the backing bitmap without changing the CSS size. */
    resize(width: number, height: number, pixelRatio = 1): boolean {
        if (![width, height, pixelRatio].every(Number.isFinite) ||
            width <= 0 || height <= 0 || pixelRatio <= 0)
            throw new RangeError("Canvas dimensions and pixel ratio must be positive and finite.");
        const bitmapWidth = Math.max(1, Math.round(width * pixelRatio));
        const bitmapHeight = Math.max(1, Math.round(height * pixelRatio));
        if (!Number.isSafeInteger(bitmapWidth) || !Number.isSafeInteger(bitmapHeight))
            throw new RangeError("Canvas bitmap dimensions are too large.");
        const changed = this.#m_width !== width || this.#m_height !== height ||
            this.#m_canvas.width !== bitmapWidth || this.#m_canvas.height !== bitmapHeight;
        if (!changed) return false;
        this.#m_width = width;
        this.#m_height = height;
        if (this.#m_canvas.width !== bitmapWidth) this.#m_canvas.width = bitmapWidth;
        if (this.#m_canvas.height !== bitmapHeight) this.#m_canvas.height = bitmapHeight;
        const context = this.#m_canvas.getContext("2d")!;
        context.setTransform(bitmapWidth / width, 0, 0, bitmapHeight / height, 0, 0);
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = "high";
        return true;
    }

    /** Returns the underlying HTML canvas element. */
    canvas(): HTMLCanvasElement {
        return this.#m_canvas;
    }

    /** Returns the canvas paint engine used by this device. */
    paintEngine(): CCanvasPaintEngine {
        return this.#m_paintEngine;
    }
}