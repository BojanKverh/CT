/** @module Painting/CPaintDevice */
import type { CPaintEngine } from "./CPaintEngine.js";

/**
 * Abstract target that can be painted through a {@link Painting/CPaintEngine!CPaintEngine | CPaintEngine}.
 *
 * Implement this abstraction when rendering should target a surface other than the default browser canvas.
 * The device supplies logical dimensions and a {@link Painting/CPaintEngine!CPaintEngine | CPaintEngine}; {@link Painting/CPainter!CPainter | CPainter} forwards operations
 * to that engine without knowing the underlying backend.
 *
 * Keep coordinate units consistent between the dimensions and the engine. Application-level custom devices
 * must also satisfy the resize contract accepted by {@link Core/CApplication!CApplication | CApplication}. A device describes the drawing
 * target; it does not own widget layout, input dispatch or a repaint loop.
 */
export abstract class CPaintDevice {
    /** Returns the device width in pixels. */
    abstract width(): number;
    /** Returns the device height in pixels. */
    abstract height(): number;

    /** Returns the paint engine used to render onto this device. */
    abstract paintEngine(): CPaintEngine;
}