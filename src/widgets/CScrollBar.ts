/** @module Widgets/CScrollBar */
import { CSignal } from "../core/CSignal.js";
import { CWidget } from "./CWidget.js";
import type { CPainter } from "../painting/CPainter.js";
import { CMouseEvent, CMouseButton } from "../events/CMouseEvent.js";
import type { CKeyEvent } from "../events/CKeyEvent.js";
import { COrientation } from "../gui/COrientation.js";
import { CPushButton } from "../widgets/CPushButton.js";
import { CFocusPolicy } from "../gui/CFocusPolicy.js";
import { CStyleOptionScrollBar } from "../gui/CStyleOptionScrollBar.js";

/**
 * Range control whose thumb represents current scroll offset and page extent.
 *
 * Configure orientation, range, page step and current value to represent one scroll axis. The thumb size
 * reflects page extent relative to the range; dragging, end buttons and page actions update the bounded
 * value and emit valueChanged.
 *
 * Connect that value to the content offset when using a standalone bar. {@link Widgets/CScrollArea!CScrollArea | CScrollArea} performs this
 * synchronization automatically for its embedded bars. The bar does not own or clip the scrolled content,
 * and its displayed geometry should come from the control/style metrics rather than application guesses.
 */
export class CScrollBar extends CWidget {
	#m_minimum = 0;
	#m_maximum = 100;
	#m_value = 0;
	#m_singleStep = 1;
	#m_pageStep = 10;
    #m_dragging = false;
    #m_dragOffset = 0;
    #m_orientation : COrientation;
    #m_backwardButton = new CPushButton(this);
    #m_forwardButton = new CPushButton(this);

    /**
    * Emitted with the new numeric value after clamping and validation.
    * @group Signals
    */
    readonly valueChanged = new CSignal<[number]>();

    /**
    * Initializes the control and its internal children in the supplied ownership hierarchy.
    * @param orientation Axis used for layout and interaction.
    * @param parent Owner of this object. Widget parents manage child lifetime and inherited state. Omit to use `null`.
    */
    constructor(orientation: COrientation, parent: CWidget | null = null) {
		super(parent);
        this.#m_orientation = orientation;

        this.#m_backwardButton.setText(this.#m_orientation === COrientation.Horizontal? "◀" : "▲");
		this.#m_backwardButton.setRadius(0);
        this.#m_forwardButton.setText(this.#m_orientation === COrientation.Horizontal? "▶" : "▼");
        this.#m_forwardButton.setRadius(0);
        this.#m_backwardButton.setAutoRepeat(400, 60);
        this.#m_forwardButton.setAutoRepeat(400, 60);

        this.#m_backwardButton.clicked.connect(() => {
            this.stepBackward();
        });
        this.#m_forwardButton.clicked.connect(() => {
            this.stepForward();
        });
		this.#m_backwardButton.setFocusPolicy(CFocusPolicy.ClickFocus);
		this.#m_forwardButton.setFocusPolicy(CFocusPolicy.ClickFocus);
		this.setFocusPolicy(CFocusPolicy.StrongFocus);
	}

    /**
    * Returns the axis used for thumb position and pointer input.
    */
    orientation() : COrientation {
        return this.#m_orientation;
    }

    /**
    * Lower permitted value.
    * The initial value is `0`.
    */
    minimum(): number {
		return this.#m_minimum;
	}

    /**
    * Upper permitted value.
    * The initial value is `100`.
    */
    maximum(): number {
		return this.#m_maximum;
	}

    /**
    * Current numeric value.
    * The initial value is `0`.
    */
    value(): number {
		return this.#m_value;
	}

    /**
    * Increment used for a single keyboard or step-button action.
    * The initial value is `1`.
    */
    singleStep(): number {
		return this.#m_singleStep;
	}

    /**
    * Increment represented by one page operation.
    * The initial value is `10`.
    */
    pageStep(): number {
		return this.#m_pageStep;
	}

    /**
    * Updates the lower range bound and adjusts the current value through setRange().
    */
    setMinimum(minimum: number): void {
		this.setRange(minimum, this.#m_maximum);
	}

    /**
    * Updates the upper range bound and adjusts the current value through setRange().
    */
    setMaximum(maximum: number): void {
		this.setRange(this.#m_minimum, maximum);
	}

    /**
    * Sets the inclusive numeric bounds and re-clamps the current value. If minimum exceeds maximum, maximum becomes minimum.
    */
    setRange(minimum: number, maximum: number): void {
		if (minimum > maximum)
			maximum = minimum;

		this.#m_minimum = minimum;
		this.#m_maximum = maximum;

		this.setValue(this.#m_value);
		this.update();
	}

    /**
    * Clamps the requested value to the inclusive range and emits valueChanged only when the stored value changes.
    */
    setValue(value: number): void {
		const clamped = Math.max(
			this.#m_minimum,
			Math.min(value, this.#m_maximum)
		);

		if (clamped === this.#m_value)
			return;

		this.#m_value = clamped;

		this.valueChanged.emit(this.#m_value);
		this.update();
	}

    /**
    * Sets the increment for a single step, clamping negative steps to zero.
    */
    setSingleStep(step: number): void {
		this.#m_singleStep = Math.max(0, step);
	}

    /**
    * Sets the page increment, clamping negative steps to zero.
    */
    setPageStep(step: number): void {
		this.#m_pageStep = Math.max(0, step);
	}

    /** Performs step backward. */
    stepBackward(): void {
		this.setValue(this.#m_value - this.#m_singleStep);
	}

    /** Performs step forward. */
    stepForward(): void {
		this.setValue(this.#m_value + this.#m_singleStep);
	}

    /**
    * Subtracts one pageStep() through the bounded value setter.
    */
    pageBackward(): void {
		this.setValue(this.#m_value - this.#m_pageStep);
	}

    /**
    * Adds one pageStep() through the bounded value setter.
    */
    pageForward(): void {
		this.setValue(this.#m_value + this.#m_pageStep);
	}

    /**
    * Returns the logical coordinate where the thumb travel track begins.
    */
    trackStart(): number {
	    return this.buttonSize();
    }

    /**
    * Returns the logical extent reserved for each end button.
    */
    buttonSize(): number {
	    return this.#m_orientation === COrientation.Horizontal? this.height() : this.width();
    }

    /**
    * Returns the logical length available to the track.
    */
    trackLength(): number {
	    const totalLength = this.#m_orientation === COrientation.Horizontal? this.width() : this.height();
	    return Math.max(0, totalLength - 2 * this.buttonSize());
    }

    /**
    * Returns the thumb's length derived from page step and value range.
    */
    thumbLength(): number {
	    const range = this.#m_maximum - this.#m_minimum;
	    const pageStep = this.#m_pageStep;
	    const trackLength = this.trackLength();

	    const ratio = range + pageStep === 0 ? 1 : pageStep / (range + pageStep);

	    return Math.min(trackLength, Math.max(16, trackLength * ratio));
    }

    /**
    * Returns the current thumb position along the control axis.
    */
    thumbStart(): number {
	    const range = this.#m_maximum - this.#m_minimum;
	    const travel = Math.max(0, this.trackLength() - this.thumbLength());
	    const ratio = range === 0? 0 : (this.#m_value - this.#m_minimum) / range;
	    return this.trackStart() + travel * ratio;
    }

    override setGeometry(x: number, y: number, width: number, height: number) : void {
        super.setGeometry(x, y, width, height);
        const size = this.buttonSize();
        if (this.#m_orientation === COrientation.Horizontal) {
            this.#m_backwardButton.setGeometry(1, 1, size - 2, this.height() - 2);
            this.#m_forwardButton.setGeometry(this.width() - size, 1, size - 2, this.height() - 2);
        } else {
            this.#m_backwardButton.setGeometry(1, 1, this.width() - 2, size - 2);
            this.#m_forwardButton.setGeometry(1, this.height() - size, this.width() - 2, size - 2);
        }
    }

    protected override mousePressEvent(event: CMouseEvent): void {
		if (event.button() !== CMouseButton.LeftButton) {
			event.ignore();
			return;
		}

        const position = this.#eventPosition(event);
		if (position < this.thumbStart()) {
			this.pageBackward();
			event.accept();
			return;
		}

		if (position > this.thumbStart() + this.thumbLength()) {
			this.pageForward();
			event.accept();
			return;
		}

		this.#m_dragging = true;
		this.#m_dragOffset = position - this.thumbStart();

		event.accept();
	}

	protected override mouseMoveEvent(event: CMouseEvent): void {
		if (!this.#m_dragging) {
			event.ignore();
			return;
		}
        const position = this.#eventPosition(event);
		this.#setValueFromThumbPosition(position - this.#m_dragOffset);
		event.accept();
	}

    protected override mouseReleaseEvent(event: CMouseEvent): void {
		if (event.button() !== CMouseButton.LeftButton || !this.#m_dragging) {
			event.ignore();
			return;
		}
        const position = this.#eventPosition(event);
		this.#setValueFromThumbPosition(position - this.#m_dragOffset);
		this.#m_dragging = false;
		event.accept();
	}

    protected override keyPressEvent(event: CKeyEvent): void {
	    switch (event.key()) {
	    case "ArrowLeft":
            if (this.#m_orientation === COrientation.Horizontal) {
		        this.stepBackward();
		        event.accept();
		        return;
            }
            break;

	    case "ArrowRight":
            if (this.#m_orientation === COrientation.Horizontal) {
		        this.stepForward();
		        event.accept();
		        return;
            }
            break;

        case "ArrowUp":
	        if (this.#m_orientation === COrientation.Vertical) {
		        this.stepBackward();
		        event.accept();
		        return;
	        }
	        break;

        case "ArrowDown":
	        if (this.#m_orientation === COrientation.Vertical) {
		        this.stepForward();
		        event.accept();
		        return;
	        }
	        break;

	    case "PageUp":
		    this.pageBackward();
		    event.accept();
		    return;

	    case "PageDown":
		    this.pageForward();
		    event.accept();
		    return;

	    case "Home":
		    this.setValue(this.#m_minimum);
		    event.accept();
		    return;

	    case "End":
		    this.setValue(this.#m_maximum);
		    event.accept();
		    return;
	    }

	    super.keyPressEvent(event);
    }

    protected override paintEvent(painter: CPainter): void {
		const option = new CStyleOptionScrollBar();
		option.initFromScrollBar(this);

		this.style().drawScrollBar(painter, option);
	}

    #setValueFromThumbPosition(position: number): void {
	    const travel = Math.max(0, this.trackLength() - this.thumbLength());
    	if (travel === 0) {
	    	this.setValue(this.#m_minimum);
		    return;
	    }

	    const thumbStart = Math.max(this.trackStart(), Math.min(position, this.trackStart() + travel));
	    const ratio = (thumbStart - this.trackStart()) / travel;
	    const value = this.#m_minimum + ratio * (this.#m_maximum - this.#m_minimum);
	    this.setValue(Math.round(value));
    }

    #eventPosition(event: CMouseEvent): number {
	    return this.#m_orientation === COrientation.Horizontal? event.x() : event.y();
    }
}