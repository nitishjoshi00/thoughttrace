"""A real browser uses the whole app. Each check is something that was broken once, or that nobody would notice until it hurts.

    cd client && VITE_API_URL=http://localhost:3001 npm run build && cd ..
    node e2e/servers.js &
    python3 e2e/test_browser.py            or with a word, to run only the checks with that word in their name
"""
import json
import os
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

PAGE, API = 'http://localhost:4173', 'http://localhost:3001'
FINE = dict(down=False, db=True, slow=0, first=250, word=15)
CHECKS = []


def check(f):
    CHECKS.append(f)
    return f


def weather(**changes):
    urllib.request.urlopen(urllib.request.Request(f'{API}/__', json.dumps(changes).encode())).read()


# What a finger has to reach must not stand over the edge. Rows that can be pushed sideways are allowed to go on.
RUNS_OFF = '''() => {
  const pushed = (e) => e && (/auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth || pushed(e.parentElement));
  return [...document.querySelectorAll('main button, main a, main input, main textarea, main select, main p, main h1')]
    .filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1 && !pushed(e.parentElement))
    .map((e) => e.tagName + ' ' + e.textContent.slice(0, 30)).slice(0, 3);
}'''


class Visitor:
    """Somebody with a browser of their own. Collects everything that goes wrong on their pages."""

    def __init__(self, browser, **how):
        how = {'viewport': {'width': 1280, 'height': 800}, **how}
        self.context = browser.new_context(service_workers='block', **how)
        self.wrong, self.asked = [], []
        self.page = self.tab()

    def tab(self):
        page = self.context.new_page()
        page.set_default_timeout(8000)
        page.on('pageerror', lambda e: self.wrong.append(str(e)[:200]))
        page.on('console', lambda m: self.wrong.append(m.text[:200]) if 'Content Security Policy' in m.text else None)
        page.on('request', lambda r: self.asked.append(r.url))
        return page

    def write(self, title='Two pointers', thoughts=('one', 'two')):
        """Opens a page with a title and some thoughts, and waits until the server has all of it."""
        page = self.page
        page.goto(PAGE)
        page.fill('#start', title)
        page.click('.start .btn')
        page.wait_for_url('**/problem/**')
        for thought in thoughts:
            page.fill('#thought', thought)
            page.press('#thought', 'Enter')
            page.wait_for_timeout(60)
        self.sent()
        return page

    def sent(self):
        # not wait_for_function: that one builds code from a string inside the page, and our security policy forbids it
        end = time.monotonic() + 8
        while self.saved('outbox.length'):
            assert time.monotonic() < end, 'the outbox does not get empty'
            self.page.wait_for_timeout(50)

    def saved(self, what):
        return self.page.evaluate(f"JSON.parse(localStorage['tt-notebook']).{what}")


@check
def every_page_opens_without_an_error(new):
    for how in (dict(viewport={'width': 360, 'height': 740}, has_touch=True, is_mobile=True), {}):
        me = new(**how)
        for path in ('', 'how', 'built', 'product', 'review', 'overview', 'example/moon', 'example/whatsapp', 'example/slow-orders', 'no-such-page'):
            me.page.goto(f'{PAGE}/{path}')
            me.page.wait_for_timeout(500)
            assert len(me.page.inner_text('#root')) > 100, f'/{path} is empty'
            off = me.page.evaluate(RUNS_OFF)
            assert not off, f'/{path}: this runs off the side: {off}'


@check
def a_new_page_without_a_word_is_in_no_list(new):
    me = new(viewport={'width': 390, 'height': 760}, has_touch=True, is_mobile=True)
    me.write('Why is the sky blue', ())
    for _ in range(2):
        me.page.click('[aria-label="Open the menu"]')
        me.page.click('.sidebar .new')
        me.page.wait_for_timeout(500)
        me.page.goto(PAGE)
        me.page.wait_for_selector('.filters')
    assert me.page.locator('main section >> nth=0').locator('.card').count() == 1
    assert me.saved('problems.length') == 2, 'and there is only one of them'
    card = me.page.locator('.card').first.bounding_box()
    assert card['y'] < 560 and card['height'] < 200, f'a phone shows the own page at once, and not as an empty sheet: {card}'


@check
def an_answer_of_the_ai_appears_and_its_picture_is_never_loaded(new):
    me = new()
    page = me.write()
    page.fill('.ask textarea', 'is that right?')
    page.press('.ask textarea', 'Enter')
    page.wait_for_selector('.says.ai:not(.writing)')
    assert 'that is right' in page.inner_text('.panel')
    assert page.locator('.panel img').count() == 0
    assert not [url for url in me.asked if 'spy.example' in url]


@check
def sentences_are_finished_only_for_those_who_want_it(new):
    me = new()
    page = me.write()
    page.type('#thought', 'maybe it does not turn')
    page.wait_for_timeout(1300)
    assert not [url for url in me.asked if '/ai/finish' in url], 'not a word leaves before somebody says yes'
    page.click('text=Finish my sentences')
    page.wait_for_selector('.ghost')
    assert page.inner_text('.ghost').strip().endswith('and then it hit me')
    page.press('#thought', 'Escape')
    assert page.locator('.ghost').count() == 0
    page.type('#thought', ' at')
    page.wait_for_selector('.ghost')
    page.type('#thought', ' and the')  # somebody writes the same words themselves
    assert page.inner_text('.ghost').strip().endswith('it hit me')
    page.press('#thought', 'Tab')
    assert page.input_value('#thought') == 'maybe it does not turn at and then it hit me'
    assert page.evaluate('document.activeElement.id') == 'thought'
    page.press('#thought', 'Enter')
    assert page.locator('.trace li').count() == 3

    phone = new(viewport={'width': 390, 'height': 760}, has_touch=True, is_mobile=True)
    page = phone.write()
    page.click('text=Finish my sentences')
    page.type('#thought', 'maybe it does not turn')
    page.tap('.take')
    assert page.input_value('#thought').endswith('hit me')


@check
def what_somebody_still_knows_is_held_against_the_notes(new):
    for how in (dict(viewport={'width': 390, 'height': 760}, has_touch=True, is_mobile=True), {}):
        me = new(**how)
        page = me.write('Two pointers', ('one at each end', 'move the smaller one'))
        where = page.url
        page.click('text=Test me now')
        page.wait_for_selector('.covered')
        assert page.locator('.trace').count() == 0, 'the notes are covered until somebody has tried'
        page.fill('.covered textarea', 'i forgot it')
        page.click('text=Check what I still know')
        page.wait_for_selector('.part.missing')
        assert 'Not yet' in page.inner_text('.checked') and 'i forgot it' in page.inner_text('.checked')
        assert page.locator('.trace li').count() == 2
        assert 'tomorrow' in page.locator('.choose button').first.inner_text(), 'the AI suggests to repeat it soon'
        assert not page.evaluate(RUNS_OFF)
        page.click('text=Yes, ask me in 3 days')  # but the reader decides
        page.wait_for_url(where)
        me.sent()
        assert me.saved('problems[0].review_step') == 1
        page.click('text=Test me now')
        page.fill('.covered textarea', 'two ends')
        page.click('text=Check what I still know')
        page.wait_for_selector('.part.missing')
        assert 'Yes' in page.locator('.choose button').first.inner_text()


@check
def without_the_ai_somebody_can_still_judge_for_themselves(new):
    page = new().write()
    weather(down=True)
    page.click('text=Test me now')
    page.fill('.covered textarea', 'two ends')
    page.click('text=Check what I still know')
    page.wait_for_selector('.checked .wrong')
    assert page.locator('.trace li').count() == 2 and page.locator('text=Not really, ask me tomorrow').count() == 1


@check
def a_page_that_comes_back_gets_into_the_calendar(new):
    page = new().write('Two; pointers')
    page.click('text=Ask me again tomorrow')
    with page.expect_download() as file:
        page.click('text=Put it in my calendar')
    text = open(file.value.path(), encoding='utf8', newline='').read()
    assert file.value.suggested_filename == 'thoughttrace.ics' and 'SUMMARY:Still know it? Two\\; pointers\r\n' in text, text
    page.goto(f'{PAGE}/review')
    with page.expect_download():
        page.click('text=Put these days in my calendar')


@check
def what_somebody_understood_gets_onto_the_page_without_leaving_the_talk(new):
    me = new(viewport={'width': 390, 'height': 760}, has_touch=True, is_mobile=True)
    page = me.write()
    page.click('.tab-ask')
    page.fill('.write textarea', 'is that right?')
    page.press('.write textarea', 'Enter')
    page.click('text=Write it down in your own words')
    page.fill('.takeaway textarea', 'both ends move')
    assert not page.evaluate(RUNS_OFF)
    page.click('text=Put it on my page')
    assert page.locator('.takeaway').count() == 0
    page.click('.tab-notes')
    assert 'both ends move' in page.locator('.trace li.aha, .trace .aha').last.inner_text()


@check
def a_pasted_list_becomes_thoughts_in_the_same_order(new):
    me = new(permissions=['clipboard-read', 'clipboard-write'])
    page = me.write(thoughts=())
    words = [f'line {n}' for n in range(1, 13)] + ['and why?']
    page.evaluate('text => navigator.clipboard.writeText(text)', '\n'.join(f'- {w}' for w in words))
    page.focus('#thought')
    page.keyboard.press('Control+V')
    page.click('text=Make 13 thoughts of it')
    assert page.input_value('#thought') == ''
    me.sent()
    page.evaluate("localStorage.setItem('tt-notebook', JSON.stringify({visitor: JSON.parse(localStorage['tt-notebook']).visitor}))")
    page.reload()  # now they can only come from the server
    page.wait_for_selector('.trace li')
    assert [t['raw_thought'] for t in me.saved('problems[0].thoughts')] == words
    assert me.saved('problems[0].thoughts[12].kind') == 'question'


@check
def a_failure_of_the_ai_is_shown(new):
    page = new().write()
    page.click('.tab-explain')
    page.click('text=Put it in order')
    page.wait_for_selector('text=Explain it again')
    weather(down=True)
    page.click('text=Explain it again')
    page.wait_for_selector('.panel .wrong')


@check
def stop_puts_the_question_back(new):
    page = new().write()
    weather(first=3000)
    page.fill('.ask textarea', 'my long question')
    page.press('.ask textarea', 'Enter')
    page.wait_for_timeout(400)
    page.click('.panel >> text=Stop')
    page.wait_for_timeout(400)
    assert page.input_value('.ask textarea') == 'my long question'


@check
def an_interview_ends_when_somebody_ends_it(new):
    page = new().write()
    weather(first=1500)
    page.click('.tab-interview')
    page.click('text=Start the interview')
    page.wait_for_timeout(400)
    page.click('text=End it')
    page.wait_for_timeout(2200)
    assert page.locator('text=Start the interview').count() == 1


@check
def two_tabs_keep_the_thoughts_of_both(new):
    me = new()
    first = me.write('Two tabs')
    second = me.tab()
    second.goto(first.url)
    second.wait_for_timeout(700)
    weather(db=False)
    for page, words in ((first, 'from the first tab'), (second, 'from the second tab')):
        page.fill('#thought', words)
        page.press('#thought', 'Enter')
        page.wait_for_timeout(300)
    first.close()
    second.close()
    weather(db=True)
    later = me.tab()
    later.goto(second.url if second.url != 'about:blank' else PAGE)
    later.wait_for_timeout(2500)
    notes = later.inner_text('.trace')
    assert 'first tab' in notes and 'second tab' in notes, notes


@check
def an_unsent_draft_of_a_closed_tab_does_not_come_back(new):
    me = new()
    page = me.write()
    page.click('.solution summary')
    weather(db=False)
    page.fill('.solution textarea', 'the old draft')
    page.wait_for_timeout(1500)
    where = page.url
    page.close()
    weather(db=True)
    for words in ('the new one', None):  # the next day, and the day after
        me.page = page = me.tab()
        page.goto(where)
        page.wait_for_selector('.solution')
        me.sent()
        page.wait_for_timeout(600)
        if words:
            if not page.locator('.solution textarea').is_visible():
                page.click('.solution summary')
            page.fill('.solution textarea', words)
            page.wait_for_timeout(1500)
            me.sent()
            page.close()
    assert me.saved('problems[0].solution') == 'the new one', me.saved('problems[0].solution')


@check
def a_slow_answer_of_the_server_does_not_wipe_out_a_new_thought(new):
    me = new()
    page = me.write()
    weather(slow=1500)
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    page.wait_for_timeout(200)
    page.fill('#thought', 'quick one')
    page.press('#thought', 'Enter')
    page.wait_for_timeout(2600)
    assert 'quick one' in page.inner_text('.trace')


@check
def a_private_link_keeps_the_own_notebook(new):
    me = new()
    page = me.write('My own page')
    mine = me.saved('visitor')
    page.goto('about:blank')
    page.goto(f'{PAGE}/#notebook=11111111-1111-4111-8111-111111111111')
    page.wait_for_timeout(1000)
    assert page.evaluate('id => JSON.stringify(localStorage).includes(id)', mine)


@check
def a_shared_page_can_be_read_until_it_is_taken_back(new):
    me = new(permissions=['clipboard-read', 'clipboard-write'])
    page = me.write('Shared with you')
    page.click('.acts >> text=Share')
    page.wait_for_timeout(600)
    page.click('text=Copy the link')
    link = page.evaluate('navigator.clipboard.readText()')
    guest = new().page
    guest.goto(link)
    guest.wait_for_selector('text=Shared with you')
    page.click('text=Stop sharing')
    page.wait_for_timeout(1600)
    guest.reload()
    guest.wait_for_selector("text=can't be opened")


@check
def delete_everything_is_not_undone_by_another_tab(new):
    me = new()
    page = me.write('Secret page')
    other = me.tab()
    other.goto(page.url)
    other.wait_for_timeout(600)
    page.goto(f'{PAGE}/overview')
    page.click('text=Delete everything')
    page.click('text=Delete it all')
    page.wait_for_timeout(700)
    other.goto(PAGE)
    other.wait_for_timeout(900)
    assert 'Secret page' not in other.evaluate('JSON.stringify(localStorage)')


@check
def the_same_backup_twice_doubles_nothing(new):
    me = new()
    me.write('Imported page')
    backup = json.dumps(me.saved('problems')).encode()
    other = new()
    for _ in range(2):
        other.page.goto(f'{PAGE}/overview')
        other.page.set_input_files('input[type=file]', {'name': 'a.json', 'mimeType': 'application/json', 'buffer': backup})
        other.page.wait_for_timeout(800)
    assert other.saved('problems.length') == 1


def run(only=''):
    failed = 0
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--no-sandbox'])
        for f in CHECKS:
            name = f.__name__.replace('_', ' ')
            if only not in name:
                continue
            weather(**FINE)
            visitors = []

            def new(**how):
                visitors.append(Visitor(browser, **how))
                return visitors[-1]

            try:
                f(new)
                wrong = [w for v in visitors for w in v.wrong]
                assert not wrong, f'errors on the page: {wrong[:3]}'
                print('ok    ', name, flush=True)
            except Exception as e:
                failed += 1
                print('FAILED', name, '\n      ', str(e).replace('\n', ' ')[:400], flush=True)
            for v in visitors:
                v.context.close()
        browser.close()
    return failed


if __name__ == '__main__':
    sys.exit(1 if run(*sys.argv[1:2]) else 0)
