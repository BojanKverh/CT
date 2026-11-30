/** @module GUI/CStyleOptionToolBar */
import { CStyleOption } from "./CStyleOption.js";
import type { CToolBar } from "../widgets/CToolBar.js";

/**
 * Contains style information used to render a tool bar.
 *
 * Provides the toolbar surface with inherited geometry, palette and widget-state information.
 * initFromToolBar() captures that context for {@link GUI/CStyle!CStyle | CStyle}.drawToolBar().
 *
 * The toolbar's actions and child controls render through their own widgets/options; this snapshot does
 * not duplicate their contents. Use it for a consistent background or frame while leaving action layout,
 * docking and activation to {@link Widgets/CToolBar!CToolBar | CToolBar} and {@link Widgets/CMainWindow!CMainWindow | CMainWindow}.
 */
export class CStyleOptionToolBar extends CStyleOption {
    /**
    * Copies the paint options from other, or initializes the default appearance when other is null.
    */
    constructor(other: CStyleOptionToolBar | null = null) {
		super(other);
	}

    /**
    * Initializes this style option from the specified tool bar.
    *
    * @param toolBar Tool bar.
    */
    initFromToolBar(toolBar: CToolBar): void {
		this.initFrom(toolBar);
	}
}