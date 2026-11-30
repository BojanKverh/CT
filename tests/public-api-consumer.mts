import {
    CAbstractAnimation, CAbstractButton, CAbstractItemDelegate, CApplication,
    CBoxLayout, CBoxLayoutDirection, CBoxLayoutItem, CContextMenuReason,
    CDefaultStyle, CDialogResult, CEasingCurve, CEasingCurveType, CEchoMode,
    CFont, CFontMetrics, CFontWeight, CFormLayoutItemRole, CIconMode, CIconState,
    CItemSelectionModel, CLayout, CLayoutItem, CLineEdit, CMainWindow,
    CPainter, CSpacerItem, CStyle, CStyleOptionPushButton, CTableView,
    CTextCharFormat, CTextDocument, CTimer, CValidator, CValidatorState,
    CVariantAnimation, CVBoxLayout, CWheelEvent, CWidget, CWizardButton,
    type CApplicationPaintDevice, type CLayoutAxisBounds, type CLineEditValidator,
    type CMainWindowState, type CMargins, type CTextFontWeight, type CTextFormatRange
} from "canvas-toolkit-lib";

class RequiredText extends CValidator {
    override validate(input: string): CValidatorState {
        return input.trim() ? CValidatorState.Acceptable : CValidatorState.Intermediate;
    }
}
class BrandedStyle extends CDefaultStyle {
    override drawPushButton(painter: CPainter, option: CStyleOptionPushButton): void {
        super.drawPushButton(painter, option);
    }
}
class WheelAwareWidget extends CWidget {
    protected override wheelEvent(event: CWheelEvent): void { event.ignore(); }
}

export function configureEditors(editor: CLineEdit, table: CTableView, main: CMainWindow) {
    const validator: CLineEditValidator = new RequiredText();
    editor.setValidator(validator);
    editor.setEchoMode(CEchoMode.Password);
    const selection: CItemSelectionModel | null = table.selectionModel();
    const serialized: string = main.saveState();
    const state: CMainWindowState = { version: 2, dockWidgets: [], toolBars: [],
        menuBarVisible: null, statusBarVisible: null };
    const style: CStyle = new BrandedStyle();
    const layout: CLayout = new CVBoxLayout();
    const item: CLayoutItem = new CSpacerItem(0, 12);
    const margins: CMargins = { left: 6, top: 6, right: 6, bottom: 6 };
    const bounds: CLayoutAxisBounds = { minimum: 0, preferred: 12, maximum: Infinity };
    const weight: CTextFontWeight = "bold";
    const format = new CTextCharFormat();
    format.setFontWeight(weight);
    const font = new CFont("sans-serif", 14, CFontWeight.Bold);
    const range: CTextFormatRange = { start: 0, length: 1, format };
    return { selection, serialized, state, style, layout, item, margins, bounds, font, range };
}
export function customDevice(canvas: HTMLCanvasElement, device: CApplicationPaintDevice): CApplication {
    return new CApplication(canvas, device);
}
// These extension points and enum values must remain available from the package,
// not only from source paths that the package export map does not expose.
export const constructors = [CAbstractAnimation, CAbstractButton, CAbstractItemDelegate,
    CBoxLayout, CBoxLayoutItem, CFontMetrics, CTextDocument, CTimer, CVariantAnimation, WheelAwareWidget];
export const options = [CBoxLayoutDirection.LeftToRight, CContextMenuReason.Keyboard,
    CDialogResult.Accepted, CFormLayoutItemRole.FieldRole, CIconMode.Normal,
    CIconState.Off, CWizardButton.NextButton];
export const easing = new CEasingCurve(CEasingCurveType.OutCubic);

type Assert<T extends true> = T;
export type PainterAliasesRemoved = Assert<
    Extract<keyof CPainter, "setFillStyle" | "setStrokeStyle"> extends never ? true : false
>;
export function paintingColors(painter: CPainter): void {
    painter.setBrush("#ffffff");
    painter.setPen("#202020");
}
