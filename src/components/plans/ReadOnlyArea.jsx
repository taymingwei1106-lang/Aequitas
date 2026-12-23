/*
 * Wraps a property section that is read-only under the current plan.
 *
 * Reading still works: links, folding sections and anything marked
 * data-view-only (opening a file, showing history, moving between months).
 * Every other click, change or form submit inside is stopped before it
 * reaches the card, so nothing can be saved.
 */
const ALLOWED = "[data-view-only], a, summary";

function block(event) {
  if (event.target.closest?.(ALLOWED)) return;
  event.preventDefault();
  event.stopPropagation();
}

export default function ReadOnlyArea({ readOnly, children }) {
  if (!readOnly) return children;
  return (
    <div
      className="read-only-area"
      onClickCapture={block}
      onChangeCapture={block}
      onInputCapture={block}
      onSubmitCapture={block}
      onDropCapture={block}
    >
      {children}
    </div>
  );
}
