/** @module GUI/CStyleOptionRatingWidget */
import { CRect } from "../geometry/CRect.js";
import { CStyleOption } from "./CStyleOption.js";

/**
 * Geometry and rating state passed to the style renderer.
 *
 * Separates the committed rating from the hover-preview value and supplies the rectangle of each star. A
 * custom renderer can show what will be chosen without changing the stored rating.
 *
 * The readOnly flag describes whether the control permits editing. Star rectangles are copied when copying
 * the option. Click/keyboard handling and value signals stay in {@link Widgets/CRatingWidget!CRatingWidget | CRatingWidget}; drawing the
 * preview must not commit it.
 */
export class CStyleOptionRatingWidget extends CStyleOption {
    /**
    * Numeric position within the configured range used for painting.
    */
    value = 0;
    /** Transient rating value shown during pointer preview. */
    previewValue = 0;
    /** Whether interaction may change the displayed value. */
    readOnly = false;
    /** Local rectangles occupied by the individual rating stars. */
    starRects: CRect[] = [];
    /**
    * Copies the paint options from other, or initializes the default appearance when other is null.
    */
    constructor(other: CStyleOptionRatingWidget | null = null) {
        super(other);
        if (other === null) return;
        this.value = other.value; this.previewValue = other.previewValue; this.readOnly = other.readOnly;
        this.starRects = other.starRects.map(r => new CRect(r.x(), r.y(), r.width(), r.height()));
    }
}
