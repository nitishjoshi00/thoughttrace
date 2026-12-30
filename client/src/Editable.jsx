import { useState } from 'react';

/** Text that turns into a field when you click it. Enter or leaving it saves, Escape keeps the old text. */
export default function Editable({ value, label, max, onSave, className = '', start = false }) {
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
      <input
        autoFocus
        value={text}
        maxLength={max}
        aria-label={label}
        placeholder={value}
        onChange={(e) => setText(e.target.value)}
        onBlur={done}
        onKeyDown={(e) => e.key === 'Escape' && setText(null)}
      />
    </form>
  );
}
