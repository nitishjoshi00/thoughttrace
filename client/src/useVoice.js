import { useEffect, useRef, useState } from 'react';

const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = !!Speech;

/** Thinking out loud: every pause ends a thought. The browser does the listening, no sound goes to our server. */
export default function useVoice(onThought) {
  const [on, setOn] = useState(false);
  const [soFar, setSoFar] = useState('');
  const [error, setError] = useState('');
  const write = useRef(onThought);
  const quiet = useRef(false);
  useEffect(() => {
    write.current = onThought;
  });

  useEffect(() => {
    if (!on) return;
    const ear = new Speech();
    let done = false;
    quiet.current = false;
    ear.continuous = true;
    ear.interimResults = true;
    ear.lang = navigator.language || 'en';
    ear.onresult = (e) => {
      if (quiet.current) return;
      let open = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript.trim();
        if (!e.results[i].isFinal) open += `${text} `;
        else if (text) write.current(text);
      }
      setSoFar(open);
    };
    ear.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      setError(
        e.error === 'not-allowed'
          ? 'The browser may not use the microphone. You can allow it next to the address.'
          : "Listening doesn't work right now."
      );
      done = true;
      setOn(false);
    };
    ear.onend = () => {
      if (!done) ear.start(); // browsers stop after a while without words
    };
    ear.start();
    return () => {
      done = true;
      ear.stop();
      setSoFar('');
    };
  }, [on]);

  const turn = () => {
    setError('');
    setOn(!on);
  };
  /** Stops at once and gives back the words that were still being heard. The browser would send them once more a moment later, nobody listens then. */
  const cut = () => {
    quiet.current = true;
    setOn(false);
    return soFar.trim();
  };
  return { on, soFar, error, turn, cut };
}
