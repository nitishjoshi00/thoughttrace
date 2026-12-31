# Notes: what to do next

Written on 31 December 2026. Start here when work goes on.

## Fixed on that day

Fourteen bugs, each one acted out in a browser before and after. The commit message lists them. The important ones: all visitors shared one limit for the AI, a private link threw away your own notebook, and two tabs overwrote each other.

## Do first

1. Let five people use it on a real problem of their own. Say nothing, and write down where they get stuck. No new features before that.
2. Try it on a real iPhone and a real Android phone: speaking a thought, the interview out loud, sharing a link. Speech was never tested, only read. On Android, Chrome may write a spoken thought twice.
3. Read the result of the "AI quality" workflow under Actions. It has three new questions that are wrong on purpose.

## Known, and not fixed

- The free server sleeps. The first visitor after a quiet quarter of an hour waits up to a minute for the AI. Writing works at once.
- Two devices that change the same field of a page at the same moment overwrite each other.
- The server sends the 200 newest pages. Older ones are stored but not shown.
- The offline part keeps the files of old versions, about half a megabyte for each update.
- Pages from a backup get today's date.
- The branch `tmp-limit-check` was only for a test and can be deleted.

## Ideas

- A sound or a light when the AI is really asleep, with the seconds counting down.
- Tests for `client/src/notebook.js`. The browser checks of that day are not in the repository yet.
