// The last way out. Chrome on a computer can have a small model of its own. It needs no key and no server, so it can't be switched off for us.
// It is only used if it is already there, because loading it takes several gigabytes.
export async function askBrowser(messages, onText, signal) {
  const Model = window.LanguageModel;
  if (!messages || !Model || (await Model.availability().catch(() => '')) !== 'available') return null;
  const session = await Model.create({ initialPrompts: messages.slice(0, -1), signal });
  let text = '';
  for await (const words of session.promptStreaming(messages.at(-1).content, { signal })) {
    text += words;
    onText(text);
  }
  session.destroy();
  return text.trim();
}
