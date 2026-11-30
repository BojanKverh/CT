/** @module Geometry/CPoint */
/**
 * Represents a two-dimensional point using Cartesian coordinates.
 *
 * Stores mutable numeric x/y coordinates without assuming a particular widget or canvas. Construct an
 * origin or an explicit point, read the components with x()/y(), and use move() or moveBy() to replace or
 * translate them. Fractional coordinates are retained.
 *
 * A point does not convert between coordinate systems. Use the relevant widget mapping methods when moving
 * between parent-relative and canvas coordinates, and create a separate CPoint when an independent value
 * is needed rather than sharing a mutable instance.
 */
export class CPoint {
    #m_x: number;
    #m_y: number;

    /**
    * Creates a point with the specified coordinates.
    *
    * @param x Initial horizontal coordinate.
    * @param y Initial vertical coordinate.
    */
    constructor(x = 0, y = 0) {
        this.#m_x = x;
        this.#m_y = y;
    }

    /**
    * Returns the horizontal coordinate.
    *
    * @returns The x-coordinate.
    */
    x(): number {
        return this.#m_x;
    }

    /**
    * Returns the vertical coordinate.
    *
    * @returns The y-coordinate.
    */
    y(): number {
        return this.#m_y;
    }

    /**
    * Moves the point to the specified coordinates.
    *
    * @param x New horizontal coordinate.
    * @param y New vertical coordinate.
    */
    move(x: number, y: number): void {
        this.#m_x = x;
        this.#m_y = y;
    }

    /**
    * Translates the point by the specified offsets.
    *
    * @param x Horizontal offset.
    * @param y Vertical offset.
    */
    moveBy(x: number, y: number): void {
        this.#m_x += x;
        this.#m_y += y;
    }
}
