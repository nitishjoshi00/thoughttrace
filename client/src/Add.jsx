import { useState } from 'react';
import { KINDS } from './words';
import useVoice, { canListen } from './useVoice';
import Icon from './Icon';
import Field from './Field';
import { turnFinishing, useFinishing } from './finish';

/** The field for the next thought: what kind it is, written or spoken. */
export default function Add({ onAdd, problem }) {
  const [text, setText] = useState('');
  const [picked, setPicked] = useState(null);
  const finishing = useFinishing();
  const voice = useVoice((spoken) => onAdd(spoken, 'idea'));
  const kind = picked || (text.trim().endsWith('?') ? 'question' : 'idea');
  const add = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAdd(text, kind);
    setText('');
    setPicked(null);
  };
  return (
    <form className="add" onSubmit={add}>
      <label className="sr" htmlFor="thought">
        What are you thinking right now?
      </label>
      <Field
        id="thought"
        problem={problem}
        rows="2"
        maxLength={1000}
        value={voice.on ? voice.soFar : text}
        readOnly={voice.on}
        placeholder={voice.on ? 'Listening. Just talk.' : 'What are you thinking right now?'}
        onText={setText}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) add(e);
        }}
      />
      <div className="tools">
        <fieldset className="kinds">
          <legend className="sr">What kind of thought is it?</legend>
          {KINDS.map((k) => (
            <label key={k.id} className={`${k.id.replace(' ', '-')} ${k.id === kind ? 'on' : ''}`}>
              <input type="radio" name="kind" checked={k.id === kind} onChange={() => setPicked(k.id)} />
              {k.name}
            </label>
          ))}
        </fieldset>
        {canListen && (
          <button type="button" className={`talk-now ${voice.on ? 'on' : ''}`} onClick={voice.turn} aria-pressed={voice.on}>
            <Icon name="mic" />
            {voice.on ? 'Stop listening' : 'Think out loud'}
          </button>
        )}
        <button className="btn small">Write it down</button>
      </div>
      <p className="hint finishing">
        <button type="button" className="link" aria-pressed={finishing} onClick={turnFinishing}>
          {finishing ? "Don't finish my sentences" : 'Finish my sentences'}
        </button>
        {finishing && <span>Stop for a moment in the middle of one. What you write goes to the AI for that.</span>}
      </p>
      {voice.on && (
        <p className="hint">Every pause makes a new thought. Your browser turns the sound into text, and Chrome uses Google's service for that.</p>
      )}
      {voice.error && (
        <p className="wrong" role="alert">
          {voice.error}
        </p>
      )}
    </form>
  );
}
