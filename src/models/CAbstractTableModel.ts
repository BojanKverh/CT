/** @module Models/CAbstractTableModel */
import { CAbstractItemModel } from "./CAbstractItemModel.js";
import { CModelIndex } from "./CModelIndex.js";

/**
 * Convenience base class for flat table models.
 *
 * Use this base for a flat row/column data set displayed by {@link Widgets/CTableView!CTableView | CTableView}. It supplies invalid
 * parent indexes, so concrete subclasses focus on rowCount(), columnCount(), data(), headers and optional
 * editing behavior.
 *
 * The base does not make cells editable or persist their values. Implement the relevant setters and
 * announce data/structural changes through inherited notifications. Choose {@link Widgets/CTableWidget!CTableWidget | CTableWidget} when a
 * built-in item collection is adequate instead of writing a separate model.
 */
export abstract class CAbstractTableModel extends CAbstractItemModel {
    /** Returns an invalid parent index because table models are flat. */
    override parentIndex(_index: CModelIndex): CModelIndex {
		return new CModelIndex();
	}

	override setItemData(_index: CModelIndex, _value: unknown): boolean {
    	return false;
	}

	override isEditable(_index: CModelIndex): boolean {
        return false;
    }
}
