import { Component, useEffect, useRef, useState } from 'react';
import { closeReport, openReport, report } from './notebook';
import { MAIL } from './links';
import Icon from './Icon';

/** The small link that opens the form. `about` is what the app already knows, so that nobody has to type it again. */
export const Tell = ({ children, about = '' }) => (
  <button type="button" className="link" aria-haspopup="dialog" onClick={() => openReport(about)}>
    {children}
  </button>
);

/** "Did you break the app?" What somebody writes here ends up in my inbox. If the server can't take it, their own mail program can. */
export default function Broke({ about }) {
  const [words, setWords] = useState('');
  const [mail, setMail] = useState('');
  const [sent, setSent] = useState(''); // '', sending, yes, or what went wrong
  const box = useRef(null);
  useEffect(() => {
    if (!box.current.open) box.current.showModal();
  }, []);

  const send = async (e) => {
    e.preventDefault();
    if (!words.trim() || sent === 'sending') return;
    setSent('sending');
    try {
      await report({ words: words.trim(), mail: mail.trim(), about, website: new FormData(e.target).get('website') });
      setSent('yes');
    } catch (error) {
      setSent(error.message);
    }
  };
  const letter = `mailto:${MAIL}?subject=${encodeURIComponent('I broke ThoughtTrace')}&body=${encodeURIComponent([words, about, location.pathname].filter(Boolean).join('\n\n').slice(0, 1500))}`;
  return (
    <dialog
      className="about-card broke"
      ref={box}
      aria-label="Did you break the app?"
      onClose={closeReport}
      onClick={(e) => e.target === box.current && box.current.close()}
    >
      <div>
        <button type="button" className="round shut-card" aria-label="Close" onClick={() => box.current.close()}>
          <Icon name="close" />
        </button>
        {sent === 'yes' ? (
          <>
            <h2>Thank you!</h2>
            <p role="status">
              Your report is on its way to me. {mail.trim() ? "I'll write back when it's fixed." : 'Each one makes the app harder to break.'}
            </p>
            <button type="button" className="btn" onClick={() => box.current.close()}>
              Back to the notebook
            </button>
          </>
        ) : (
          <form onSubmit={send}>
            <h2>Did you break the app?</h2>
            <p>Congratulations! Now help me to make it better. Write in a sentence or two how you did it, and it lands in my inbox. Nitish</p>
            <label>
              How did you break it?
              <textarea
                rows="4"
                maxLength={3000}
                required
                autoFocus
                value={words}
                placeholder="I asked it about my notes, and it answered something completely different."
                onChange={(e) => setWords(e.target.value)}
              />
            </label>
            <label>
              Your email, if you want an answer
              <input type="email" maxLength={200} value={mail} autoComplete="email" onChange={(e) => setMail(e.target.value)} />
            </label>
            <label className="trap" aria-hidden="true">
              Leave this empty
              <input name="website" tabIndex="-1" autoComplete="off" />
            </label>
            {about && (
              <details>
                <summary>This goes along</summary>
                <p className="described">{about}</p>
              </details>
            )}
            <p className="small">The address of this page and the name of your browser go along too. Your other notes don't.</p>
            {sent && sent !== 'sending' && (
              <p className="wrong" role="alert">
                {sent}. <a href={letter}>Send it as an email instead</a>
              </p>
            )}
            <button className="btn" disabled={sent === 'sending' || !words.trim()}>
              {sent === 'sending' ? 'Sending' : 'Send it'}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}

/** If the page itself falls over, React would leave a white screen. This is what stands there instead. */
export class Net extends Component {
  state = { error: null };
  static getDerivedStateFromError = (error) => ({ error });
  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="page">
        <h1>You broke it. Congratulations!</h1>
        <p className="lead">This page fell over, and that is my fault and not yours. Your notes are still in this browser.</p>
        <p>
          <Tell about={`The page fell over: ${error.message}`}>Tell me how you did it</Tell>
        </p>
        <p>
          <a className="btn" href="/">
            Back to the notebook
          </a>
        </p>
      </div>
    );
  }
}
