# Focus and dialogs

`CFocusPolicy` controls mouse and Tab focus. Base widgets default to `NoFocus`; interactive controls choose a more specific policy. `CWidget.setTabOrder(first, second)` places the second control after the first within the same parent hierarchy.

```ts
CWidget.setTabOrder(name, email);
CWidget.setTabOrder(email, submit);
```

Hidden and disabled controls keep their configured positions but are skipped by Tab. Disabling a parent disables input in its descendants while preserving their own enabled flags. Hiding a focused subtree clears focus and remembers its Tab position.

Outside an active modal dialog or popup, Tab on the last eligible CT control and Shift+Tab on the first leave the browser default action intact, allowing focus to move beyond the canvas. On keyboard entry into the canvas, forward Tab chooses the first eligible CT control and Shift+Tab chooses the last. Hidden and disabled controls are skipped. Modal dialogs and popups retain their own circular Tab sequence. Controls that explicitly accept Tab keep their custom behavior.

Direct calls to `CApplication.focusNextWidget(forward, wrap)` still wrap by default; pass `false` as the second argument to request a move that stops at the end.

## Mixing canvas and HTML controls

CT keyboard navigation and clipboard handling leave external HTML controls in charge of their own input. Typing, navigation keys and shortcuts in an HTML editor are not forwarded to the logically focused CT widget. HTML buttons and links likewise retain their normal keyboard behavior. Copy, cut and paste in external controls do not modify the CT editor or its internal clipboard. Event routing accounts for Shadow DOM retargeting.

DOM focus and CT widget focus are separate. CT may retain its current widget while the user interacts with HTML elsewhere on the page; that retained widget does not receive the external control's keyboard input.

A focusable wrapper is also an external focus target. For example, if a canvas sits inside a `<div tabindex="0">` and the div itself has focus, CT ignores keyboard input from that wrapper. Focusing the wrapper is not equivalent to focusing the canvas. Clicking the canvas transfers DOM focus to the canvas itself, including in browsers without EditContext.

When returning focus programmatically, choose the intended CT widget with `setFocus()` and focus the canvas element with `canvas.focus()`. CApplication adds `tabindex="0"` when the canvas has no configured tabindex, and preserves explicit values such as `tabindex="-1"`. Application shortcuts intended for the whole HTML page should be registered at the page level rather than relying on CT to intercept input owned by another control.

## Dialog lifetime

`open()` opens a dialog with its current modality, initially non-modal. `exec()` sets modality and opens it. Both return immediately; use signals to receive results.

```ts
const dialog = new CDialog(parent);
const buttons = new CDialogButtonBox(CStandardButton.Ok | CStandardButton.Cancel, dialog);
buttons.accepted.connect(() => dialog.accept());
buttons.rejected.connect(() => dialog.reject());
dialog.accepted.connect(() => applyChanges());
dialog.exec();
```

A modal dialog restricts input and Tab traversal to the active modal scope. Nested modal dialogs restore focus through the dialog stack when they close. If the previous control becomes unavailable, subsequent Tab navigation uses its saved position when possible.

A non-modal dialog permits focus to move to other windows. Closing it restores the preceding focus when focus was still inside it. If the user already focused another window, closing the dialog preserves that focus.

`accept()` and `reject()` close the dialog and emit their semantic signals. `close()` closes without emitting accepted or rejected. Destroy a dialog when its widgets and connections are no longer needed.

## Composite controls

Focus proxies forward a composite's focus to its internal input. Use the public composite in `setTabOrder()`. Label buddies transfer focus by clicking the label or using its mnemonic. `CScrollArea` reveals controls reached by Tab.

`CTabWidget` supports Left/Right while its header is focused. `CToolBox` supports Up/Down between headers and Enter to open a page. `CSplitter` handles support axis-specific arrows.
