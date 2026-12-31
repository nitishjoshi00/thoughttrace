// A free server at Render can't send mail itself, so a mail service does it. Resend takes 100 a day for nothing.
// Without a verified domain it only delivers to the address that the account belongs to. Here that is all we want.
const WHERE = 'https://api.resend.com/emails';

const createMail = ({ key, to }) => ({
  on: !!key,
  async send({ subject, text, replyTo }) {
    const res = await fetch(WHERE, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: 'ThoughtTrace <onboarding@resend.dev>', to: [to], subject, text, ...(replyTo && { reply_to: replyTo }) }),
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) throw Object.assign(new Error(`Resend answered ${res.status}: ${(await res.text()).slice(0, 200)}`), { status: res.status });
  }
});

module.exports = { createMail };
