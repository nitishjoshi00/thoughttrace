// Runs something expensive at most once in `ms`, however many ask for it. Whoever comes while it is running gets the same answer.
// A failure is not kept, so the next one tries again.
function once(work, ms) {
  let kept = null;
  return () => {
    if (!kept || Date.now() - kept.at > ms) {
      const mine = { at: Date.now(), answer: work() };
      kept = mine;
      mine.answer.catch(() => {
        if (kept === mine) kept = null;
      });
    }
    return kept.answer;
  };
}

module.exports = { once };
