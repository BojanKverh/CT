/** @module Geometry/CSize */
/**
 * Represents a two-dimensional size defined by width and height.
 *
 * Stores a mutable width and height pair for preferred sizes, viewport dimensions and other geometric
 * values. Construction defaults both components to zero; resize() replaces both components and the
 * accessors return the stored numbers.
 *
 * The value object does not enforce widget layout constraints or choose a pixel scale. Minimum/maximum
 * clamping belongs to the control or layout consuming it. Use a new CSize when subsequent changes must not
 * affect another holder of the same instance.
 */
export class CSize {
    #m_width: number;
    #m_height: number;

    /**
    * Creates a size with the specified dimensions.
    *
    * @param width Initial width.
    * @param height Initial height.
    */
    constructor(width = 0, height = 0) {
        this.#m_width = width;
        this.#m_height = height;
    }

    /**
    * Returns the horizontal extent retained by this value object.
    */
    width(): number {
        return this.#m_width;
    }

    /**
    * Returns the vertical extent retained by this value object.
    */
    height(): number {
        return this.#m_height;
    }

    /**
    * Changes the size to the specified dimensions.
    *
    * @param width New width.
    * @param height New height.
    */
    resize(width: number, height: number): void {
        this.#m_width = width;
        this.#m_height = height;
    }
}
