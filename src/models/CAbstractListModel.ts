/** @module Models/CAbstractListModel */
import { CAbstractItemModel } from "./CAbstractItemModel.js";
import { CModelIndex } from "./CModelIndex.js";

/**
 * Convenience base class for flat, single-column list models.
 *
 * Use this base for a flat sequence presented in {@link Widgets/CListView!CListView | CListView} or another single-column item view. It
 * supplies one column and invalid parent indexes, leaving the concrete subclass to provide row count and
 * item data.
 *
 * Inherited change notifications keep views synchronized; editing remains opt-in through the item-model
 * contract. This class does not store a list for you. Choose {@link Widgets/CListWidget!CListWidget | CListWidget} when owned item objects
 * are sufficient, or implement a model when data should remain separate from the view.
 */
export abstract class CAbstractListModel extends CAbstractItemModel {
    /** Returns one because list models contain a single column. */
    override columnCount(_parent = new CModelIndex()): number {
		return 1;
	}

    /** Returns an invalid parent index because list models are flat. */
    override parentIndex(_index: CModelIndex): CModelIndex {
		return new CModelIndex();
	}
}
