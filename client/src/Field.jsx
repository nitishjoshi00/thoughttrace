import { useRef } from 'react';
import { useFinish } from './finish';

/** A field for text. If somebody wants it, the rest of their sentence appears in grey: Tab takes it, Escape waves it off, and a phone has a button. */
export default function Field({ value, onText, onKeyDown, problem, ...how }) {
  const field = useRef(null);
  const [rest, drop] = useFinish(how.readOnly ? '' : value, problem);
  const take = () => {
    onText((value + rest).slice(0, how.maxLength));
    field.current.focus();
  };
  return (
    <span className="field">
      <textarea
        {...how}
        ref={field}
        value={value}
        onChange={(e) => onText(e.target.value)}
        onKeyDown={(e) => {
          if (rest && e.key === 'Tab' && !e.shiftKey) {
            e.preventDefault();
            take();
          } else if (rest && e.key === 'Escape') drop();
          else onKeyDown?.(e);
        }}
      />
      {rest && (
        <>
          <span className="ghost" aria-hidden="true">
            <i>{value}</i>
            {rest}
          </span>
          <button type="button" className="take" onClick={take}>
            <kbd>Tab</kbd>
            <span>Take it</span>
          </button>
        </>
      )}
      <span className="sr" aria-live="polite">
        {rest && `It could go on: ${rest}`}
      </span>
    </span>
  );
}
