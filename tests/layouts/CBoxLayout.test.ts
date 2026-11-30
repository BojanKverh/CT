import { vi } from "vitest";
import { CAlignment } from "../../src/core/CAlignment.js";
import { CSpacerItem } from "../../src/layouts/CSpacerItem.js";
import { CSizePolicy, CSizePolicyType } from "../../src/geometry/CSizePolicy.js";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { CApplication } from "../../src/core/CApplication.js";
import {
	CBoxLayout,
	CBoxLayoutDirection
} from "../../src/layouts/CBoxLayout.js";
import { CWidget } from "../../src/widgets/CWidget.js";
import { createTestCanvas } from "../helpers/createTestCanvas.js";
import { createTestWindow } from "../helpers/createTestWindow.js";
import { CSize } from "../../src/geometry/CSize.js"
import { CVBoxLayout } from "../../src/layouts/CVBoxLayout.js";
import { CHBoxLayout } from "../../src/layouts/CHBoxLayout.js";

class HintWidget extends CWidget {
	constructor(
		private readonly hintWidth: number,
		private readonly hintHeight: number
	) {
		super();
	}

	override sizeHint(): CSize {
		return new CSize(this.hintWidth, this.hintHeight);
	}
}

describe("CBoxLayout", () => {
    test.each([CBoxLayoutDirection.LeftToRight, CBoxLayoutDirection.TopToBottom])(
        "fixed stretched control reserves extra space without enlarging its siblings (%s)", direction => {
            const root = new CWidget(); root.resize(600, 600);
            const layout = new CBoxLayout(direction); layout.setContentsMargins(0, 0, 0, 0); layout.setSpacing(0);
            const before = new HintWidget(40, 40), fixed = new HintWidget(30, 30), after = new HintWidget(50, 50);
            fixed.setSizePolicy(CSizePolicyType.Fixed, CSizePolicyType.Fixed);
            layout.addWidget(before); layout.addWidget(fixed, 1); layout.addWidget(after); root.setLayout(layout);
            const extent = (widget: CWidget): number => direction === CBoxLayoutDirection.LeftToRight ? widget.width() : widget.height();
            const position = (widget: CWidget): number => direction === CBoxLayoutDirection.LeftToRight ? widget.x() : widget.y();
            expect([extent(before), extent(fixed), extent(after)]).toEqual([40, 30, 50]);
            expect(position(after)).toBe(550);
        });

    test.each([CBoxLayoutDirection.LeftToRight, CBoxLayoutDirection.TopToBottom])(
        "allocates surplus to explicit stretch before unstretched siblings (%s)", direction => {
            const parent = new CWidget(); parent.resize(600, 600);
            const layout = new CBoxLayout(direction); layout.setContentsMargins(0, 0, 0, 0); layout.setSpacing(0);
            const first = new HintWidget(50, 50), center = new HintWidget(100, 100), last = new HintWidget(30, 30);
            layout.addWidget(first); layout.addWidget(center, 1); layout.addWidget(last);
            parent.setLayout(layout);
            const extent = (widget: CWidget): number => direction === CBoxLayoutDirection.LeftToRight ? widget.width() : widget.height();
            expect([extent(first), extent(center), extent(last)]).toEqual([50, 520, 30]);
            center.setMaximumSize(200, 200);
            layout.update();
            expect(extent(center)).toBe(200);
            expect(extent(first) + extent(center) + extent(last)).toBe(600);
        });

	const spacing: number = 6;
	const margin: number = 6;
	beforeEach(() => {
		Object.defineProperty(globalThis, "window", {
			value: createTestWindow(),
			writable: true,
			configurable: true
		});

		new CApplication(createTestCanvas());
	});

	afterEach(() => {
		if (CApplication.exists())
			CApplication.instance().destroy();
	});

	test("stores layout direction", () => {
		const horizontal = new CBoxLayout(
			CBoxLayoutDirection.LeftToRight
		);

		const vertical = new CBoxLayout(
			CBoxLayoutDirection.TopToBottom
		);

		expect(horizontal.direction()).toBe(
			CBoxLayoutDirection.LeftToRight
		);
		expect(vertical.direction()).toBe(
			CBoxLayoutDirection.TopToBottom
		);
	});

	test("does nothing without parent widget", () => {
		const layout = new CBoxLayout(
			CBoxLayoutDirection.LeftToRight
		);

		const widget = new CWidget();
		layout.addWidget(widget);

		expect(() => layout.update()).not.toThrow();
	});

	test("does nothing with empty layout", () => {
		const parent = new CWidget();
		parent.resize(300, 100);

		const layout = new CBoxLayout(
			CBoxLayoutDirection.LeftToRight
		);

		parent.setLayout(layout);

		expect(() => layout.update()).not.toThrow();
	});

	test("lays out widgets horizontally", () => {
		const parent = new CWidget();
		parent.resize(300, 100);

		const layout = new CBoxLayout(
			CBoxLayoutDirection.LeftToRight
		);

		parent.setLayout(layout);

		const widget1 = new CWidget();
		const widget2 = new CWidget();
		const widget3 = new CWidget();

		layout.addWidget(widget1);
		layout.addWidget(widget2);
		layout.addWidget(widget3);

		const width = (300 - 2 * margin - 2 * spacing) / 3;

		expect(widget1.geometry().x()).toBe(margin);
		expect(widget1.geometry().y()).toBe(margin);
		expect(widget1.geometry().width()).toBeCloseTo(width);
		expect(widget1.geometry().height()).toBe(100 - 2 * margin);

		expect(widget2.geometry().x()).toBeCloseTo(margin + width + spacing);
		expect(widget2.geometry().y()).toBe(margin);
		expect(widget2.geometry().width()).toBeCloseTo(width);
		expect(widget2.geometry().height()).toBe(100 - 2 * margin);

		expect(widget3.geometry().x()).toBeCloseTo(margin + 2 * (width + spacing));
		expect(widget3.geometry().y()).toBe(margin);
		expect(widget3.geometry().width()).toBeCloseTo(width);
		expect(widget3.geometry().height()).toBe(100 - 2 * margin);
});

	test("lays out widgets vertically", () => {
		const parent = new CWidget();
		parent.resize(100, 300);

		const layout = new CBoxLayout(
			CBoxLayoutDirection.TopToBottom
		);

		parent.setLayout(layout);

		const widget1 = new CWidget();
		const widget2 = new CWidget();
		const widget3 = new CWidget();

		layout.addWidget(widget1);
		layout.addWidget(widget2);
		layout.addWidget(widget3);

		const height = (300 - 2 * margin - 2 * spacing) / 3;

		expect(widget1.geometry().x()).toBe(margin);
		expect(widget1.geometry().y()).toBe(margin);
		expect(widget1.geometry().width()).toBe(100 - 2 * margin);
		expect(widget1.geometry().height()).toBeCloseTo(height);

		expect(widget2.geometry().y()).toBeCloseTo(margin + height + spacing);
		expect(widget2.geometry().height()).toBeCloseTo(height);

		expect(widget3.geometry().y()).toBeCloseTo(margin + 2 * (height + spacing));
		expect(widget3.geometry().height()).toBeCloseTo(height);
});

	test("applies spacing horizontally", () => {
		const parent = new CWidget();
		parent.resize(320, 100);

		const layout = new CBoxLayout(
			CBoxLayoutDirection.LeftToRight
		);

		parent.setLayout(layout);
		layout.setSpacing(10);

		const widget1 = new CWidget();
		const widget2 = new CWidget();
		const widget3 = new CWidget();

		layout.addWidget(widget1);
		layout.addWidget(widget2);
		layout.addWidget(widget3);

		const width = (320 - 2 * margin - 2 * 10) / 3;

		expect(widget1.geometry().x()).toBe(margin);
		expect(widget1.geometry().width()).toBe(width);
		expect(widget2.geometry().x()).toBe(margin + width + 10);
		expect(widget2.geometry().width()).toBe(width);
		expect(widget3.geometry().x()).toBe(margin + 2 * (width + 10));
		expect(widget3.geometry().width()).toBe(width);
});

	test("applies spacing vertically", () => {
		const parent = new CWidget();
		parent.resize(100, 320);

		const layout = new CBoxLayout(
			CBoxLayoutDirection.TopToBottom
		);

		parent.setLayout(layout);
		layout.setSpacing(10);

		const widget1 = new CWidget();
		const widget2 = new CWidget();
		const widget3 = new CWidget();

		layout.addWidget(widget1);
		layout.addWidget(widget2);
		layout.addWidget(widget3);

		const height = (320 - 2 * margin - 2 * 10) / 3;

		expect(widget1.geometry().y()).toBe(margin);
		expect(widget1.geometry().height()).toBe(height);
		expect(widget2.geometry().y()).toBe(margin + height + 10);
		expect(widget2.geometry().height()).toBe(height);
		expect(widget3.geometry().y()).toBe(margin + 2 * (height + 10));
		expect(widget3.geometry().height()).toBe(height);
});

	test("relayouts widgets when spacing changes", () => {
		const parent = new CWidget();
		parent.resize(300, 100);

		const layout = new CBoxLayout(
			CBoxLayoutDirection.LeftToRight
		);

		parent.setLayout(layout);

		const widget1 = new CWidget();
		const widget2 = new CWidget();

		layout.addWidget(widget1);
		layout.addWidget(widget2);

		layout.setSpacing(20);

		const width = (300 - 2 * margin - 20) / 2;

		expect(widget1.geometry().width()).toBe(width);
		expect(widget2.geometry().x()).toBe(margin + width + 20);
		expect(widget2.geometry().width()).toBe(width);
});

	test("relayouts widgets when parent is resized", () => {
		const parent = new CWidget();
		parent.resize(200, 100);

		const layout = new CBoxLayout(
			CBoxLayoutDirection.LeftToRight
		);

		parent.setLayout(layout);

		const widget1 = new CWidget();
		const widget2 = new CWidget();

		layout.addWidget(widget1);
		layout.addWidget(widget2);

		let width = (200 - 2 * margin - spacing) / 2;

		expect(widget1.geometry().width()).toBe(width);
		expect(widget2.geometry().x()).toBe(margin + width + spacing);

		parent.resize(400, 100);
		width = (400 - 2 * margin - spacing) / 2;

		expect(widget1.geometry().width()).toBe(width);
		expect(widget2.geometry().x()).toBe(margin + width + spacing);
		expect(widget2.geometry().width()).toBe(width);
});

	test("supports fractional widget sizes", () => {
		const parent = new CWidget();
		parent.resize(100, 40);

		const layout = new CBoxLayout(
			CBoxLayoutDirection.LeftToRight
		);

		parent.setLayout(layout);

		const widget1 = new CWidget();
		const widget2 = new CWidget();
		const widget3 = new CWidget();

		layout.addWidget(widget1);
		layout.addWidget(widget2);
		layout.addWidget(widget3);

		const width = (100 - 2 * margin - 2 * spacing) / 3;

		expect(widget1.geometry().width()).toBeCloseTo(width);
		expect(widget2.geometry().x()).toBeCloseTo(margin + width + spacing);
		expect(widget3.geometry().x()).toBeCloseTo(margin + 2 * (width + spacing));
});

	test("applies spacing inside contents margins", () => {
		const parent = new CWidget();
		parent.resize(340, 100);

		const layout = new CBoxLayout(
			CBoxLayoutDirection.LeftToRight
		);

		layout.setContentsMargins(10, 10, 10, 10);
		layout.setSpacing(20);
		parent.setLayout(layout);

		const widget1 = new CWidget();
		const widget2 = new CWidget();

		layout.addWidget(widget1);
		layout.addWidget(widget2);

		expect(widget1.x()).toBe(10);
		expect(widget1.width()).toBe(150);

		expect(widget2.x()).toBe(180);
		expect(widget2.width()).toBe(150);

		expect(widget1.y()).toBe(10);
		expect(widget1.height()).toBe(80);

		expect(widget2.y()).toBe(10);
		expect(widget2.height()).toBe(80);
	});

	test("applies horizontal stretch factors", () => {
		const parent = new CWidget();
		parent.resize(400, 100);

		const layout = new CBoxLayout(
			CBoxLayoutDirection.LeftToRight
		);

		parent.setLayout(layout);

		const widget1 = new CWidget();
		const widget2 = new CWidget();
		const widget3 = new CWidget();

		layout.addWidget(widget1, 1);
		layout.addWidget(widget2, 2);
		layout.addWidget(widget3, 1);

		const available = 400 - 2 * margin - 2 * spacing;

		expect(widget1.x()).toBe(margin);
		expect(widget1.width()).toBe(available / 4);
		expect(widget2.x()).toBe(margin + available / 4 + spacing);
		expect(widget2.width()).toBe(available / 2);
		expect(widget3.x()).toBe(margin + 3 * available / 4 + 2 * spacing);
		expect(widget3.width()).toBe(available / 4);
});

	test("applies vertical stretch factors", () => {
		const parent = new CWidget();
		parent.resize(100, 400);

		const layout = new CBoxLayout(
			CBoxLayoutDirection.TopToBottom
		);

		parent.setLayout(layout);

		const widget1 = new CWidget();
		const widget2 = new CWidget();
		const widget3 = new CWidget();

		layout.addWidget(widget1, 1);
		layout.addWidget(widget2, 2);
		layout.addWidget(widget3, 1);

		const available = 400 - 2 * margin - 2 * spacing;

		expect(widget1.y()).toBe(margin);
		expect(widget1.height()).toBe(available / 4);
		expect(widget2.y()).toBe(margin + available / 4 + spacing);
		expect(widget2.height()).toBe(available / 2);
		expect(widget3.y()).toBe(margin + 3 * available / 4 + 2 * spacing);
		expect(widget3.height()).toBe(available / 4);
});

	test("uses equal sizes when stretch is zero", () => {
		const parent = new CWidget();
		parent.resize(300, 100);

		const layout = new CBoxLayout(
			CBoxLayoutDirection.LeftToRight
		);

		parent.setLayout(layout);

		const widget1 = new CWidget();
		const widget2 = new CWidget();
		const widget3 = new CWidget();

		layout.addWidget(widget1, 0);
		layout.addWidget(widget2, 0);
		layout.addWidget(widget3, 0);

		const width = (300 - 2 * margin - 2 * spacing) / 3;

		expect(widget1.width()).toBe(width);
		expect(widget2.width()).toBe(width);
		expect(widget3.width()).toBe(width);
});

	test("combines stretch factors with spacing", () => {
		const parent = new CWidget();
		parent.resize(420, 100);

		const layout = new CBoxLayout(
			CBoxLayoutDirection.LeftToRight
		);

		layout.setSpacing(10);
		parent.setLayout(layout);

		const widget1 = new CWidget();
		const widget2 = new CWidget();
		const widget3 = new CWidget();

		layout.addWidget(widget1, 1);
		layout.addWidget(widget2, 2);
		layout.addWidget(widget3, 1);

		const available = 420 - 2 * margin - 2 * 10;

		expect(widget1.width()).toBe(available / 4);
		expect(widget1.x()).toBe(margin);
		expect(widget2.width()).toBe(available / 2);
		expect(widget2.x()).toBe(margin + available / 4 + 10);
		expect(widget3.width()).toBe(available / 4);
		expect(widget3.x()).toBe(margin + 3 * available / 4 + 20);
});

	test("combines stretch factors with contents margins", () => {
		const parent = new CWidget();
		parent.resize(440, 100);

		const layout = new CBoxLayout(
			CBoxLayoutDirection.LeftToRight
		);

		layout.setContentsMargins(20, 10, 20, 10);
		parent.setLayout(layout);

		const widget1 = new CWidget();
		const widget2 = new CWidget();
		const widget3 = new CWidget();

		layout.addWidget(widget1, 1);
		layout.addWidget(widget2, 2);
		layout.addWidget(widget3, 1);

		const available = 440 - 20 - 20 - 2 * spacing;

		expect(widget1.x()).toBe(20);
		expect(widget1.width()).toBe(available / 4);
		expect(widget2.x()).toBe(20 + available / 4 + spacing);
		expect(widget2.width()).toBe(available / 2);
		expect(widget3.x()).toBe(20 + 3 * available / 4 + 2 * spacing);
		expect(widget3.width()).toBe(available / 4);
		expect(widget1.y()).toBe(10);
		expect(widget1.height()).toBe(80);
});

    test("uses preferred sizes and distributes extra space by stretch", () => {
	    const parent = new CWidget();
	    parent.resize(500, 100);
    	const layout = new CBoxLayout(
	    	CBoxLayoutDirection.LeftToRight
	    );

    	parent.setLayout(layout);
    	const widget1 = new HintWidget(100, 40);
	    const widget2 = new HintWidget(150, 40);
    	layout.addWidget(widget1, 1);
	    layout.addWidget(widget2, 2);
		const available = 500 - 2 * margin - spacing;
		const extra = available - 100 - 150;

		expect(widget1.width()).toBeCloseTo(100 + extra / 3);
		expect(widget2.width()).toBeCloseTo(150 + 2 * extra / 3);
		expect(widget1.x()).toBe(margin);
		expect(widget2.x()).toBeCloseTo(margin + widget1.width() + spacing);
});

    test("shrinks preferred sizes toward minimum sizes", () => {
	    const parent = new CWidget();
	    parent.resize(200, 100);
	    const layout = new CBoxLayout(
		    CBoxLayoutDirection.LeftToRight
	    );
    	parent.setLayout(layout);
    	const widget1 = new HintWidget(100, 40);
	    const widget2 = new HintWidget(150, 40);
    	widget1.setMinimumSize(50, 0);
	    widget2.setMinimumSize(80, 0);
    	layout.addWidget(widget1);
	    layout.addWidget(widget2);
		const available = 200 - 2 * margin - spacing;
		const shrink = (250 - available) / ((100 - 50) + (150 - 80));
		const expected1 = 100 - (100 - 50) * shrink;
		const expected2 = 150 - (150 - 80) * shrink;

		expect(widget1.width()).toBeCloseTo(expected1);
		expect(widget2.width()).toBeCloseTo(expected2);
		expect(widget1.width()).toBeGreaterThanOrEqual(50);
		expect(widget2.width()).toBeGreaterThanOrEqual(80);
	});

	test("does not expand widget beyond maximum width", () => {
		const parent = new CWidget();
		const child = new CWidget(parent);
		const layout = new CHBoxLayout();

		parent.resize(300, 100);
		parent.setLayout(layout);

		child.setMinimumSize(50, 20);
		child.setMaximumSize(100, 50);

		layout.addWidget(child);
		layout.update();

		expect(child.width()).toBe(100);
		expect(child.height()).toBe(50);
	});

	test("gives remaining space to stretch after maximum width", () => {
		const parent = new CWidget();
		const child = new CWidget(parent);
		const layout = new CHBoxLayout();

		parent.resize(300, 100);
		parent.setLayout(layout);

		child.setMinimumSize(50, 20);
		child.setMaximumSize(100, 50);

		layout.addWidget(child);
		layout.addStretch(1);
		layout.update();

		expect(child.width()).toBe(50);
		expect(child.height()).toBe(50);
	});

	test("respects different maximum widths", () => {
		const parent = new CWidget();
		const first = new CWidget(parent);
		const second = new CWidget(parent);
		const layout = new CHBoxLayout();

		parent.resize(500, 100);
		parent.setLayout(layout);

		first.setMinimumSize(50, 20);
		first.setMaximumSize(100, 50);

		second.setMinimumSize(50, 20);
		second.setMaximumSize(150, 50);

		layout.addWidget(first);
		layout.addWidget(second);
		layout.addStretch(1);
		layout.update();

		expect(first.width()).toBe(50);
		expect(second.width()).toBe(50);
	});

	test("does not expand widget beyond maximum height", () => {
		const parent = new CWidget();
		const child = new CWidget(parent);
		const layout = new CVBoxLayout();

		parent.resize(100, 300);
		parent.setLayout(layout);

		child.setMinimumSize(20, 50);
		child.setMaximumSize(50, 100);

		layout.addWidget(child);
		layout.update();

		expect(child.width()).toBe(50);
		expect(child.height()).toBe(100);
	});

	test("respects minimum and maximum size together", () => {
		const parent = new CWidget();
		const child = new CWidget(parent);
		const layout = new CHBoxLayout();

		parent.resize(80, 100);
		parent.setLayout(layout);

		child.setMinimumSize(60, 30);
		child.setMaximumSize(100, 50);

		layout.addWidget(child);
		layout.update();

		expect(child.width()).toBe(68);
		expect(child.height()).toBe(50);
	});

});
describe("CBoxLayout size policies", () => {
    beforeEach(() => {
        Object.defineProperty(globalThis, "window", { value: createTestWindow(), writable: true, configurable: true });
        new CApplication(createTestCanvas());
    });
    afterEach(() => { if (CApplication.exists()) CApplication.instance().destroy(); });
    function setup(vertical = false, width = 300, height = 100) {
        const root = new CWidget(); root.resize(width, height);
        const layout = new CBoxLayout(vertical ? CBoxLayoutDirection.TopToBottom : CBoxLayoutDirection.LeftToRight);
        layout.setContentsMargins(0, 0, 0, 0); layout.setSpacing(0); root.setLayout(layout);
        const a = new HintWidget(50, 20), b = new HintWidget(50, 20);
        layout.addWidget(a); layout.addWidget(b); return { root, layout, a, b };
    }
    test("Preferred preserves equal growth and fills the cross axis", () => {
        const { a, b } = setup(); expect(a.width()).toBe(150); expect(b.width()).toBe(150); expect(a.height()).toBe(100);
    });
    test("Fixed preserves the hint on both axes", () => {
        const { a, b } = setup(); a.setSizePolicy(CSizePolicyType.Fixed, CSizePolicyType.Fixed);
        expect(a.width()).toBe(50); expect(a.height()).toBe(20); expect(b.width()).toBe(250);
    });
    test("Expanding receives extra space before Preferred", () => {
        const { a, b } = setup(); b.setSizePolicy(CSizePolicyType.Expanding, CSizePolicyType.Preferred);
        expect(a.width()).toBe(50); expect(b.width()).toBe(250);
    });
    test("a capped expanding item passes remaining space to Preferred", () => {
        const { a, b } = setup(); b.setMaximumSize(100, 100);
        b.setSizePolicy(CSizePolicyType.Expanding, CSizePolicyType.Preferred);
        expect(a.width()).toBe(200); expect(b.width()).toBe(100);
    });
    test("Minimum does not shrink below its hint", () => {
        const { root, a, b } = setup(); a.setSizePolicy(CSizePolicyType.Minimum, CSizePolicyType.Preferred);
        root.resize(60, 100); expect(a.width()).toBe(50); expect(b.width()).toBe(10);
    });
    test("Maximum shrinks but does not grow past its hint", () => {
        const { root, a, b } = setup(); a.setSizePolicy(CSizePolicyType.Maximum, CSizePolicyType.Preferred);
        expect(a.width()).toBe(50); expect(b.width()).toBe(250);
        root.resize(60, 100); expect(a.width()).toBe(30); expect(b.width()).toBe(30);
    });
    test("MinimumExpanding takes extra space but will not shrink below its hint", () => {
        const { root, a, b } = setup(); a.setSizePolicy(CSizePolicyType.MinimumExpanding, CSizePolicyType.Preferred);
        expect(a.width()).toBe(250); expect(b.width()).toBe(50);
        root.resize(60, 100); expect(a.width()).toBe(50); expect(b.width()).toBe(10);
    });
    test("Ignored removes its hint contribution while honoring an explicit minimum", () => {
        const { layout, a } = setup(); a.setMinimumSize(10, 5);
        a.setSizePolicy(CSizePolicyType.Ignored, CSizePolicyType.Ignored);
        expect(layout.sizeHint().width()).toBe(60); expect(layout.sizeHint().height()).toBe(20);
    });
    test("explicit bounds override Fixed hint", () => {
        const { a } = setup(); a.setMinimumSize(80, 30);
        a.setSizePolicy(CSizePolicyType.Fixed, CSizePolicyType.Fixed);
        expect(a.width()).toBe(80); expect(a.height()).toBe(30);
        a.setMaximumSize(90, 40); expect(a.width()).toBe(80);
    });
    test("explicit stretch grows the cell while preserving the Fixed widget size", () => {
        const { layout, a, b } = setup(); layout.clear();
        a.setSizePolicy(CSizePolicyType.Fixed, CSizePolicyType.Fixed);
        layout.addWidget(a, 10); layout.addWidget(b, 1);
        expect(a.width()).toBe(50); expect(b.width()).toBeCloseTo(50 + 200 / 11);
        expect(b.x()).toBeCloseTo(a.x() + 50 + 200 * 10 / 11);
    });
    test("policy stretch distributes extra space proportionally", () => {
        const { a, b } = setup();
        const pa = new CSizePolicy(); pa.setHorizontalStretch(1);
        const pb = new CSizePolicy(); pb.setHorizontalStretch(3);
        a.setSizePolicy(pa); b.setSizePolicy(pb);
        expect(a.width()).toBe(100); expect(b.width()).toBe(200);
    });
    test("vertical layout uses vertical policy and horizontal cross policy", () => {
        const { a, b } = setup(true, 100, 200);
        a.setSizePolicy(CSizePolicyType.Fixed, CSizePolicyType.Expanding);
        expect(a.width()).toBe(50); expect(a.height()).toBe(180); expect(b.height()).toBe(20);
    });
    test("Fixed items overflow a too-small container instead of violating their size", () => {
        const { root, a, b } = setup();
        a.setSizePolicy(CSizePolicyType.Fixed, CSizePolicyType.Fixed);
        b.setSizePolicy(CSizePolicyType.Fixed, CSizePolicyType.Fixed);
        root.resize(40, 10); expect(a.width()).toBe(50); expect(b.width()).toBe(50); expect(a.height()).toBe(20);
    });
    test("fixed cross axis ignores resizing while the growable neighbor fills it", () => {
        const { root, a, b } = setup(); a.setSizePolicy(CSizePolicyType.Preferred, CSizePolicyType.Fixed);
        root.resize(400, 150); expect(a.height()).toBe(20); expect(b.height()).toBe(150);
    });
    test("explicit stretch takes surplus before a default-policy sibling", () => {
        const { layout, a, b } = setup(); layout.clear(); layout.addWidget(a, 3); layout.addWidget(b);
        expect(a.width()).toBe(250); expect(b.width()).toBe(50);
    });
});


// A deterministic width-dependent widget isolates layout allocation from font metrics.
class WidthDependentWidget extends CWidget {
    override hasHeightForWidth(): boolean { return true; }
    override heightForWidth(width: number): number { return Math.ceil(200 / Math.max(1, width)) * 20; }
    override sizeHint(): CSize { return new CSize(200, 20); }
}

describe("CBoxLayout width-dependent height", () => {

    beforeEach(() => { new CApplication(createTestCanvas()); });
    afterEach(() => { if (CApplication.exists()) CApplication.instance().destroy(); });

    function setupWidthDependent() {
        const root = new CWidget(); root.resize(100, 200);
        const layout = new CBoxLayout(CBoxLayoutDirection.TopToBottom);
        layout.setContentsMargins(0, 0, 0, 0); layout.setSpacing(0);
        const first = new WidthDependentWidget(), second = new WidthDependentWidget();
        layout.addWidget(first); layout.addWidget(second);
        root.setLayout(layout);
        return { root, layout, first, second };
    }
    test("preferred height responds to width without changing geometry", () => {
        const { layout, first } = setupWidthDependent();
        const oldWidth = first.width(), oldHeight = first.height();
        expect(layout.heightForWidth(100)).toBe(80);
        expect(layout.heightForWidth(200)).toBe(40);
        expect(first.width()).toBe(oldWidth); expect(first.height()).toBe(oldHeight);
    });
    test("container widgets delegate height queries to their layout", () => {
        const { root } = setupWidthDependent();
        expect(root.hasHeightForWidth()).toBe(true);
        expect(root.heightForWidth(100)).toBe(80);
    });
    test("Fixed vertical policy follows height for actual width", () => {
        const { root, first, second } = setupWidthDependent();
        first.setSizePolicy(CSizePolicyType.Preferred, CSizePolicyType.Fixed);
        second.setSizePolicy(CSizePolicyType.Preferred, CSizePolicyType.Fixed);
        root.layout()!.update();
        expect(first.height()).toBe(40); expect(second.y()).toBe(40);
        root.resize(200,200);
        expect(first.height()).toBe(20); expect(second.y()).toBe(20);
    });
    test("margins and row spacing are counted once", () => {
        const { layout } = setupWidthDependent();
        layout.setContentsMargins(5, 7, 5, 9); layout.setSpacing(3);
        expect(layout.heightForWidth(110)).toBe(99);
    });

    test("horizontal boxes calculate height after allocating widths", () => {
        const layout = new CBoxLayout(CBoxLayoutDirection.LeftToRight);
        layout.setContentsMargins(0,0,0,0); layout.setSpacing(0);
        layout.addWidget(new WidthDependentWidget()); layout.addWidget(new WidthDependentWidget());
        expect(layout.heightForWidth(200)).toBe(40);
        expect(layout.heightForWidth(400)).toBe(20);
    });
});


describe("CBoxLayout spacer items", () => {

    beforeEach(() => { new CApplication(createTestCanvas()); });
    afterEach(() => { if (CApplication.exists()) CApplication.instance().destroy(); });

    function makeBox(direction = CBoxLayoutDirection.LeftToRight) {
        const root = new CWidget(); root.resize(200,100);
        const layout = new CBoxLayout(direction); layout.setContentsMargins(0,0,0,0); layout.setSpacing(0);
        root.setLayout(layout); return { root, layout };
    }
    test("addSpacing inserts a fixed horizontal gap", () => {
        const { layout } = makeBox();
        const a = new CWidget(), b = new CWidget(); a.setFixedSize(30,10); b.setFixedSize(30,10);
        layout.addWidget(a); layout.addSpacing(20); layout.addWidget(b);
        expect(b.x()).toBe(50); expect(layout.count()).toBe(3);
        expect(layout.widgetAt(1)).toBeNull(); expect(layout.sizeHint().width()).toBe(80);
    });
    test("addSpacing inserts a fixed vertical gap", () => {
        const { layout } = makeBox(CBoxLayoutDirection.TopToBottom);
        const a = new CWidget(), b = new CWidget(); a.setFixedSize(10,20); b.setFixedSize(10,20);
        layout.addWidget(a); layout.addSpacing(15); layout.addWidget(b);
        expect(b.y()).toBe(35); expect(layout.sizeHint().height()).toBe(55);
    });
    test("expanding spacer receives space without enlarging a preferred widget", () => {
        const { root, layout } = makeBox();
        const field = new HintWidget(50,20); layout.addWidget(field);
        const spacer = new CSpacerItem(0,0,CSizePolicyType.Expanding,CSizePolicyType.Minimum);
        layout.addSpacerItem(spacer);
        expect(field.width()).toBe(50); expect(spacer.geometry().width()).toBe(150);
        expect(root.children().length).toBe(1);
    });
    test("fixed and expanding spacers coexist with legacy stretch", () => {
        const { layout } = makeBox();
        const spacer = new CSpacerItem(20,10,CSizePolicyType.Fixed,CSizePolicyType.Fixed);
        layout.addSpacerItem(spacer); layout.addStretch(1);
        expect(spacer.geometry().width()).toBe(20); expect(spacer.geometry().height()).toBe(10);
    });
    test("a spacer can be changed and explicitly relaid out", () => {
        const { layout } = makeBox();
        const spacer = new CSpacerItem(20,10,CSizePolicyType.Fixed,CSizePolicyType.Fixed); layout.addSpacerItem(spacer);
        spacer.changeSize(40,30,CSizePolicyType.Fixed,CSizePolicyType.Fixed); layout.update();
        expect(spacer.geometry().width()).toBe(40); expect(layout.sizeHint().height()).toBe(30);
    });
    test("adding the same spacer twice is ignored", () => {
        const { layout } = makeBox(); const spacer = new CSpacerItem(20,10);
        layout.addSpacerItem(spacer); layout.addSpacerItem(spacer); expect(layout.count()).toBe(1);
    });
    test("Fixed spacer does not shrink in an undersized container", () => {
        const { root, layout } = makeBox(); root.resize(10,10);
        const spacer = new CSpacerItem(30,20,CSizePolicyType.Fixed,CSizePolicyType.Fixed); layout.addSpacerItem(spacer);
        expect(spacer.geometry().width()).toBe(30); expect(spacer.geometry().height()).toBe(20);
    });
    test("spacer height participates in heightForWidth", () => {
        const { layout } = makeBox(CBoxLayoutDirection.TopToBottom);
        layout.addWidget(new WidthDependentWidget()); layout.addSpacing(15);
        expect(layout.heightForWidth(100)).toBe(55);
    });
});


describe("CBoxLayout widget alignment", () => {

    beforeEach(() => { new CApplication(createTestCanvas()); });
    afterEach(() => { if (CApplication.exists()) CApplication.instance().destroy(); });

    function alignedBox(direction = CBoxLayoutDirection.LeftToRight) {
        const root = new CWidget(); root.resize(200,100);
        const layout = new CBoxLayout(direction); layout.setContentsMargins(0,0,0,0); layout.setSpacing(0);
        root.setLayout(layout); const field = new HintWidget(50,20);
        return { root, layout, field };
    }
    test("no alignment retains normal filling", () => {
        const { layout, field } = alignedBox(); layout.addWidget(field);
        expect(field.width()).toBe(200); expect(field.height()).toBe(100);
    });
    test("Right aligns the hint width and leaves height unconstrained", () => {
        const { layout, field } = alignedBox(); layout.addWidget(field,0,CAlignment.Right);
        expect(field.x()).toBe(150); expect(field.width()).toBe(50); expect(field.height()).toBe(100);
    });
    test("Center aligns the preferred size on both axes", () => {
        const { layout, field } = alignedBox(); layout.addWidget(field,0,CAlignment.Center);
        expect(field.x()).toBe(75); expect(field.y()).toBe(40);
        expect(field.width()).toBe(50); expect(field.height()).toBe(20);
    });
    test("Bottom aligns height without limiting width", () => {
        const { layout, field } = alignedBox(); layout.addWidget(field,0,CAlignment.Bottom);
        expect(field.x()).toBe(0); expect(field.y()).toBe(80); expect(field.width()).toBe(200);
    });
    test("vertical boxes support Right and Bottom", () => {
        const { layout, field } = alignedBox(CBoxLayoutDirection.TopToBottom);
        layout.addWidget(field,0,CAlignment.Right | CAlignment.Bottom);
        expect(field.x()).toBe(150); expect(field.y()).toBe(80);
    });
    test("Left and Top retain preferred dimensions at the leading edges", () => {
        const { layout, field } = alignedBox(); layout.addWidget(field,0,CAlignment.Left | CAlignment.Top);
        expect(field.x()).toBe(0); expect(field.y()).toBe(0);
        expect(field.width()).toBe(50); expect(field.height()).toBe(20);
    });
    test("a Fixed widget aligns inside a larger slot", () => {
        const { layout, field } = alignedBox(); field.setSizePolicy(CSizePolicyType.Fixed,CSizePolicyType.Fixed);
        layout.addWidget(field,0,CAlignment.Center);
        expect(field.x()).toBe(75); expect(field.y()).toBe(40); expect(field.width()).toBe(50);
    });
    test("setAlignment updates and zero restores filling", () => {
        const { layout, field } = alignedBox(); layout.addWidget(field);
        expect(layout.setAlignment(field,CAlignment.Center)).toBe(true); expect(field.x()).toBe(75);
        expect(layout.setAlignment(field,0)).toBe(true); expect(field.width()).toBe(200); expect(field.y()).toBe(0);
    });
    test("setAlignment rejects widgets not directly managed", () => {
        const { layout, field } = alignedBox();
        expect(layout.setAlignment(field,CAlignment.Right)).toBe(false);
        expect(layout.count()).toBe(0);
    });
    test("reapplying the same alignment does not relayout", () => {
        const { layout, field } = alignedBox(); layout.addWidget(field,0,CAlignment.Right);
        const update = vi.spyOn(layout,"update");
        expect(layout.setAlignment(field,CAlignment.Right)).toBe(true); expect(update).not.toHaveBeenCalled();
    });
    test("aligned widgets keep their allocated slot before the next widget", () => {
        const { layout, field } = alignedBox(); const next = new HintWidget(50,20);
        layout.addWidget(field,0,CAlignment.Center); layout.addWidget(next);
        expect(field.x()).toBe(25); expect(field.width()).toBe(50); expect(next.x()).toBe(100);
    });
    test("alignment respects explicit maximum sizes", () => {
        const { layout, field } = alignedBox(); field.setMaximumSize(30,10);
        layout.addWidget(field,0,CAlignment.Right | CAlignment.Bottom);
        expect(field.width()).toBe(30); expect(field.height()).toBe(10);
        expect(field.x()).toBe(170); expect(field.y()).toBe(90);
    });
    test("minimum sizes win over an undersized aligned cell", () => {
        const { root, layout, field } = alignedBox(); root.resize(10,10); field.setMinimumSize(40,30);
        layout.addWidget(field,0,CAlignment.Center);
        expect(field.width()).toBe(40); expect(field.height()).toBe(30);
        expect(field.x()).toBe(0); expect(field.y()).toBe(0);
    });
    test("width-dependent height uses the aligned actual width", () => {
        const { layout } = alignedBox(); const field = new WidthDependentWidget();
        layout.addWidget(field,0,CAlignment.Center);
        expect(field.width()).toBe(200); expect(field.height()).toBe(20);
        expect(layout.heightForWidth(400)).toBe(20);
    });
    test("vertical heightForWidth uses preferred aligned width", () => {
        const { layout } = alignedBox(CBoxLayoutDirection.TopToBottom); const field = new WidthDependentWidget();
        layout.addWidget(field,0,CAlignment.HCenter);
        expect(layout.heightForWidth(400)).toBe(20);
        expect(layout.heightForWidth(100)).toBe(40);
    });
});
