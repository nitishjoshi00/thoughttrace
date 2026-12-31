import { useState } from 'react';

/** Text that turns into a field when you click it. Enter or leaving it saves, Escape keeps the old text. `lines`: it can have more than one. */
export default function Editable({ value, label, max, onSave, className = '', start = false, lines = false }) {
  const Field = lines ? 'textarea' : 'input';
  const [text, setText] = useState(start ? '' : null);
  const done = () => {
    if (text?.trim() && text.trim() !== value) onSave(text.trim());
    setText(null);
  };
  if (text === null)
    return (
      <button type="button" className={`words ${className}`} title={label} onClick={() => setText(value)}>
        {value}
      </button>
    );
  return (
    <form
      className={`edit ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        done();
      }}
    >
      <Field
        autoFocus
        rows={
          lines
            ? Math.min(
                9,
                text.split('\n').reduce((n, l) => n + 1 + Math.floor(l.length / 42), 0)
              )
            : undefined
        }
        value={text}
        maxLength={max}
        aria-label={label}
        placeholder={value}
        onChange={(e) => setText(e.target.value)}
        onBlur={done}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setText(null);
          if (lines && e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            done();
          }
        }}
      />
    </form>
  );
}
