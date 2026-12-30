"""
End-to-end checks for the components full-suite.py does not reach (breadcrumb, transfer box,
dialog, skeleton, empty state, mobile layout) and for bugs fixed in real-browser behaviour.

Usage: serve the demo (see docs/e2e-testing.md), then `python e2e/components.py`.
"""

import os
import sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get("E2E_BASE", "http://localhost:4200")
results = []
console_log = []


def check(name, cond, detail=""):
    status = "PASS" if cond else "FAIL"
    results.append((name, status))
    print(f"[{status}] {name} " + str(detail).encode("ascii", "replace").decode("ascii"))


def run(name, fn):
    try:
        fn()
    except Exception as e:
        results.append((name, "ERROR"))
        print(f"[ERROR] {name} " + str(e).encode("ascii", "replace").decode("ascii")[:400])


COMPONENTS = ["button", "icon", "tooltip", "status", "pattern", "skeleton", "text-field", "checkbox", "radio-group",
              "switch", "select-lookup", "multi-select", "date-range", "header", "sidebar", "breadcrumb", "tabs", "grid",
              "master-detail", "filter-panel", "transfer-box", "feedback", "dialog", "theme-switcher"]


def go(page, name):
    """Every component has its own page."""
    page.goto(f"{BASE}/components/{name}")
    page.wait_for_selector(f"#{name}-demo")


def new_page(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height})
    page.set_default_timeout(8000)
    page.on("console", lambda m: console_log.append(f"{m.type}: {m.text}"))
    page.on("pageerror", lambda e: console_log.append(f"PAGEERROR: {e}"))
    page.goto(f"{BASE}/")
    page.wait_for_selector("#showcase")
    return page


with sync_playwright() as p:
    # slow_mo: the app renders just after a click returns, so leave it a frame before reading the DOM.
    browser = p.chromium.launch(headless=True, slow_mo=40)
    page = new_page(browser, 1500, 950)
    sec = lambda name: page.locator(f"#{name}-demo")
    settle = lambda ms=250: page.wait_for_timeout(ms)
    # The first drawer: the content beside it may hold links of the same name.
    menu_link = lambda name: page.locator(".ngx-tilesmith-drawer").first.get_by_role("link", name=name, exact=True)

    # --- page ---------------------------------------------------------------
    def t_page():
        links = page.locator("#components a").evaluate_all("els => els.map(a => a.getAttribute('href').split('/').pop())")
        check("page: the home page links to every component", sorted(links) == sorted(COMPONENTS), links)
        missing = []
        for name in COMPONENTS:
            go(page, name)
            current = page.locator("app-root > ngx-tilesmith-sidebar a.menu-row.is-active").first
            if not page.title().endswith("Tilesmith") or not current.get_attribute("href").endswith(f"/{name}"):
                missing.append(name)
            if page.locator("main h1").count() != 1:
                missing.append(f"{name}: h1")
        check("page: each has an address, a title and a marked menu entry", not missing, missing)
        page.locator(".ngx-tilesmith-content").first.evaluate("e => e.scrollTo(0, 600)")
        menu_link("Button").click()
        page.wait_for_selector("#button-demo")
        settle()
        check("page: a new page starts at its top", page.locator(".ngx-tilesmith-content").first.evaluate("e => e.scrollTop") == 0)
        page.reload()
        page.wait_for_selector("#button-demo")
        page.keyboard.press("Tab")
        check("page: the first tab stop skips to the content", page.evaluate("document.activeElement.className") == "skip-link")
        page.keyboard.press("Enter")
        check("page: and stays on the page", page.evaluate("document.activeElement.id") == "content" and page.url.endswith("/button"))

    def t_home():
        page.goto(f"{BASE}/")
        form = page.locator("#showcase form")
        rows = page.locator("#showcase tr.cdk-row")
        before = rows.count()
        form.get_by_role("button", name="Add the order").click()
        client = form.get_by_label("Client")
        check("home: an empty client is refused, with a message linked to the field",
              client.get_attribute("aria-invalid") == "true"
              and "Enter a client" in page.locator("#" + client.get_attribute("aria-describedby")).inner_text())
        client.fill("Zellige & Co")
        add = form.get_by_role("button", name="Add the order")
        add.click()
        check("home: the button shows progress and keeps the focus",
              add.get_attribute("aria-busy") == "true" and add.evaluate("e => e === document.activeElement"))
        page.wait_for_function(f"document.querySelectorAll('#showcase tr.cdk-row').length === {before + 1}")
        check("home: the order lands in the list", "Zellige & Co" in rows.first.inner_text())

    def t_theme():
        page.goto(f"{BASE}/")
        editor = page.locator("app-theme-editor")
        primary = "getComputedStyle(document.documentElement).getPropertyValue('--ngx-tilesmith-primary')"
        initial = page.evaluate(primary)
        editor.get_by_role("button", name="Glazed green").click()
        editor.get_by_role("radio", name="Square").check()
        settle()
        css = editor.locator("pre").inner_text()
        check("theme: a palette changes the variables, and the CSS to copy shows them",
              page.evaluate(primary) != initial and "--ngx-tilesmith-primary" in css and "--ngx-tilesmith-radius-field: 0;" in css)
        menu_link("Button").click()
        page.wait_for_selector("#button-demo")
        settle()
        colour = page.locator("#button-demo button[ngxTilesmithButton]").first.evaluate("e => getComputedStyle(e).backgroundColor")
        check("theme: the other pages follow", colour == "rgb(11, 107, 87)", colour)
        menu_link("Home").click()
        page.get_by_role("button", name="Back to the default look").click()
        settle()
        check("theme: and the default look comes back", page.evaluate(primary) == initial)

    def t_theme_switcher():
        page.goto(f"{BASE}/")
        body = "getComputedStyle(document.body).backgroundColor"
        initial = page.evaluate(body)
        switcher = page.locator("ngx-tilesmith-header").first.locator("ngx-tilesmith-theme-switcher button")
        switcher.click()
        page.get_by_role("menuitemradio", name="Ocean").click()
        settle()
        check("theme switcher: a theme changes the page", page.evaluate(body) != initial, page.evaluate(body))
        editor = page.locator("app-theme-editor")
        check("theme switcher: the editor starts from it", editor.get_by_role("radio", name="Soft").is_checked()
              and editor.locator("input[type=color]").first.input_value() == "#0a64a4")
        ocean = page.evaluate(body)
        editor.get_by_role("radio", name="Square").check()
        settle()
        css = editor.locator("pre").inner_text()
        check("theme switcher: editing keeps the rest of the theme",
              page.evaluate(body) == ocean and "--ngx-tilesmith-radius-field: 0;" in css and "#0a64a4" in css)
        switcher.click()
        page.get_by_role("menuitemradio", name="Forest").click()
        page.reload()
        page.wait_for_selector("#showcase")
        settle()
        check("theme switcher: the choice is back after a reload", switcher.get_attribute("aria-label") == "Theme: Forest")
        switcher.click()
        page.get_by_role("menuitemradio", name="Tilesmith").click()
        settle()
        check("theme switcher: the library's look comes back", page.evaluate(body) == initial)

    def t_icons():
        go(page, "icon")
        section = sec("icon")
        total = section.locator(".icon-grid li").count()
        check("icon: every icon of the page is drawn", total > 150 and section.locator(".icon-grid svg").count() == total, total)
        section.get_by_label("Search the icons").fill("arrow up")
        settle()
        found = section.locator(".icon-grid code").all_inner_texts()
        check("icon: the search keeps the names with every word", 0 < len(found) < total and all("arrow" in n and "up" in n for n in found), found)

    def t_master_detail():
        go(page, "master-detail")
        section = sec("master-detail")
        row = lambda name: section.locator("tr", has_text=name).first
        panels = section.locator("ngx-tilesmith-detail-panel")
        row("Nakamura").click()
        panels.get_by_text("Office chair").wait_for()
        check("master-detail: a click opens the lines of a row", panels.locator("tr[data-row-index]").count() == 3)
        row("Lindqvist").click()
        retry = panels.get_by_role("button", name="Try again")
        retry.click()
        panels.get_by_text("Meeting table").wait_for()
        check("master-detail: a failed load can be tried again", retry.count() == 0 and panels.count() == 2)
        section.get_by_role("switch").check()
        settle()
        check("master-detail: one row open at a time", panels.count() == 1)

    # --- form fields and tabs -----------------------------------------------
    def t_fields():
        go(page, "text-field")
        email = page.get_by_label("Billing email")
        email.fill("nobody")
        email.press("Tab")
        note = page.locator("#" + email.get_attribute("aria-describedby"))
        check("text-field: an invalid value shows its error once left",
              email.get_attribute("aria-invalid") == "true" and "Enter an address" in note.inner_text())
        email.fill("me@example.com")
        check("text-field: the hint comes back once it is valid",
              email.get_attribute("aria-invalid") is None and "Invoices go" in note.inner_text())
        go(page, "checkbox")
        every = page.get_by_role("checkbox", name="All documents")
        check("checkbox: a partial selection is indeterminate", every.evaluate("e => e.indeterminate"))
        every.click()
        check("checkbox: a click then ticks everything",
              every.is_checked() and not every.evaluate("e => e.indeterminate") and page.get_by_role("checkbox", name="Quotes").is_checked())
        go(page, "radio-group")
        page.get_by_role("radio", name="Email").focus()
        page.keyboard.press("ArrowDown")
        check("radio-group: the arrow keys pick the next option", page.locator("#radio-picked").inner_text() == "post")
        page.keyboard.press("ArrowDown")
        check("radio-group: and skip a disabled one", page.locator("#radio-picked").inner_text() == "email")
        go(page, "switch")
        page.get_by_role("switch", name="Send reminders").focus()
        page.keyboard.press("Space")
        check("switch: Space flips it", page.locator("#switch-state").inner_text() == "off")

    def t_tabs():
        go(page, "tabs")
        demo = sec("tabs")
        lines = demo.get_by_role("tab", name="Lines")
        check("tabs: the first one is open", lines.get_attribute("aria-selected") == "true"
              and "Three lines" in demo.get_by_role("tabpanel").inner_text())
        lines.focus()
        page.keyboard.press("ArrowRight")
        settle()
        check("tabs: the arrow keys open the next one", page.locator("#tabs-open").inner_text() == "payments"
              and "Paid in full" in demo.get_by_role("tabpanel").inner_text())
        demo.get_by_role("tab", name="Client").click()
        settle()
        check("tabs: so does a click", page.locator("#tabs-open").inner_text() == "client")
        demo.get_by_role("tab", name="Archive").click(force=True)
        settle()
        check("tabs: a disabled one stays closed", page.locator("#tabs-open").inner_text() == "client")

    def t_button():
        go(page, "button")
        save = page.get_by_role("button", name="Save changes")
        width = save.bounding_box()["width"]
        save.click()
        check("button: loading keeps its size", save.get_attribute("aria-busy") == "true" and save.bounding_box()["width"] == width)
        save.evaluate("e => { e.click(); e.click(); }")
        page.wait_for_timeout(1500)
        check("button: and ignores clicks", page.locator("#button-saves").inner_text() == "1", page.locator("#button-saves").inner_text())

    # --- breadcrumb ---------------------------------------------------------
    def t_breadcrumb():
        go(page, "breadcrumb")
        trail = sec("breadcrumb").locator("ngx-tilesmith-breadcrumb").first
        check("breadcrumb: active step is aria-current, not a link",
              trail.locator("[aria-current=page]").evaluate("e => e.tagName") == "SPAN")
        links = trail.locator("a").count()
        sec("breadcrumb").get_by_role("button", name="Freeze the trail").click()
        check("breadcrumb: freezing removes the links", links > 0 and trail.locator("a").count() == 0, links)
        sec("breadcrumb").get_by_role("button", name="Unfreeze").click()
        before = page.locator("#bc-last-action").inner_text()
        sec("breadcrumb").locator("button.ngx-tilesmith-breadcrumb-item").first.click()
        check("breadcrumb: an action step runs its action", page.locator("#bc-last-action").inner_text() != before)

    # --- header -------------------------------------------------------------
    def t_header_quicknav_keyboard():
        go(page, "header")
        sec("header").get_by_role("button", name="Quick").first.focus()
        page.keyboard.press("Enter")
        page.locator(".ngx-tilesmith-quick-nav-menu").wait_for()
        settle()
        active = "document.activeElement.textContent"
        first = page.evaluate(active)
        page.keyboard.press("ArrowDown")
        second = page.evaluate(active)
        inside = page.evaluate("!!document.activeElement.closest('.ngx-tilesmith-quick-nav-menu [role=menuitem]')")
        check("header: arrow keys walk the quick-nav entries", inside and first != second)
        offset = page.locator(".ngx-tilesmith-quick-nav-menu .horizontal-item").first.evaluate(
            "e => { const c = n => { const b = e.querySelector(n).getBoundingClientRect(); return b.x + b.width / 2; };"
            " return Math.abs(c('ngx-tilesmith-icon') - c('.horizontal-label')); }")
        check("header: quick-nav icons are centred over their label", offset < 1.5, offset)
        page.keyboard.press("Escape")
        settle()
        check("header: Escape closes the quick-nav", page.locator(".ngx-tilesmith-quick-nav-menu").count() == 0)

    # --- sidebar ------------------------------------------------------------
    def t_sidebar():
        go(page, "sidebar")
        side = sec("sidebar").locator("ngx-tilesmith-sidebar").first
        tabbable = """els => els.filter(a => a.tabIndex >= 0 && a.checkVisibility({visibilityProperty: true})).length"""
        closed = page.locator(".menu-collapse:not(.is-open) a").evaluate_all(tabbable)
        check("sidebar: links of closed groups are not tab stops", closed == 0, closed)
        group = side.locator(".menu-row-group:not([disabled])").first
        was_open = group.get_attribute("aria-expanded")
        group.click()
        settle(350)
        check("sidebar: a group toggles", group.get_attribute("aria-expanded") != was_open)
        if group.get_attribute("aria-expanded") == "false":
            group.click()
            settle(350)
        panel = page.locator(f"[id='{group.get_attribute('aria-controls')}']")
        check("sidebar: aria-controls targets one open panel with reachable links",
              panel.count() == 1 and panel.locator("a").evaluate_all(tabbable) > 0)
        ids = page.locator("[id^=ngx-tilesmith-group-]").evaluate_all("els => els.map(e => e.id)")
        check("sidebar: group ids are unique across sidebars", len(ids) == len(set(ids)), len(ids))
        side.locator("a.menu-row:not(.is-disabled)").first.click()
        check("sidebar: clicking an item makes it active", side.locator("a.menu-row.is-active").count() == 1)

    # --- grid ---------------------------------------------------------------
    grid = page.locator("#grid-demo ngx-tilesmith-grid").first
    last_event = page.locator(".ngx-tilesmith-last-event code")

    def t_grid_names():
        go(page, "grid")
        unnamed = grid.locator("input, button, [role=combobox]").evaluate_all(
            "els => els.filter(e => !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')"
            " && !e.textContent.trim() && ![...(e.labels ?? [])].some(l => l.textContent.trim())).length")
        check("grid: every control has an accessible name", unnamed == 0, unnamed)
        check("grid: the filter dropdown is named", grid.get_by_role("combobox", name="Filter", exact=True).count() == 1)
        gap = grid.locator("th.cdk-column-amount").evaluate(
            "th => { const text = [...th.querySelectorAll('*')].flatMap(e => [...e.childNodes])"
            ".find(n => n.nodeType === 3 && n.textContent.trim() === 'Amount');"
            " const r = document.createRange(); r.selectNodeContents(text);"
            " const cell = document.querySelector('#grid-demo td.cdk-column-amount span').getBoundingClientRect();"
            " return Math.abs(r.getBoundingClientRect().right - cell.right); }")
        check("grid: a right-aligned header lines up with its cells", gap < 6, gap)

    def t_grid_select_all():
        boxes = grid.locator("td.ngx-tilesmith-checkbox-column input")
        grid.get_by_role("checkbox", name="Select all rows").check()
        check("grid: select-all ticks every row", boxes.evaluate_all("e => e.every(i => i.checked)"))
        boxes.first.uncheck()
        head = grid.get_by_role("checkbox", name="Select all rows")
        check("grid: a partial selection is indeterminate", head.evaluate("e => e.indeterminate"))
        grid.get_by_role("button", name="Refresh").click()
        check("grid: refresh clears the selection and shows progress",
              not boxes.evaluate_all("e => e.some(i => i.checked)") and grid.locator(".ngx-tilesmith-progress").count() == 1)
        page.wait_for_function("!document.querySelector('#grid-demo .ngx-tilesmith-progress')")

    def t_grid_sort_order():
        amount = grid.locator("th", has_text="Amount")
        while amount.get_attribute("aria-sort") != "ascending":
            amount.click()
        cells = [float(x.strip().lstrip("€")) for x in grid.locator("td.cdk-column-amount").all_inner_texts()]
        check("grid: ascending sort orders the rows by number", cells == sorted(cells), cells)
        width = amount.bounding_box()["width"]
        box = amount.locator(".ngx-tilesmith-resize-handle").bounding_box()
        page.mouse.move(box["x"] + 3, box["y"] + 10)
        page.mouse.down()
        page.mouse.move(box["x"] + 63, box["y"] + 10, steps=6)
        page.mouse.up()
        settle()
        check("grid: resizing a sortable column does not sort it",
              amount.get_attribute("aria-sort") == "ascending" and amount.bounding_box()["width"] > width + 30)
        grid.get_by_role("button", name="Reset columns").click()
        check("grid: reset columns restores the width", abs(amount.bounding_box()["width"] - width) < 3)

    def t_grid_keyboard_columns():
        headers = lambda: [t.strip() for t in grid.locator("th.ngx-tilesmith-resizable-header").all_inner_texts()]
        focused = "document.activeElement.closest('th')?.innerText.trim()"
        before = headers()
        grid.locator("th.cdk-column-client .ngx-tilesmith-sort").focus()
        page.keyboard.press("Shift+ArrowRight")
        settle()
        after = headers()
        check("grid: Shift + arrow moves a column", after.index("Client") == before.index("Client") + 1, after)
        check("grid: and the focus follows it", page.evaluate(focused) == "Client", page.evaluate(focused))
        width = grid.locator("th.cdk-column-client").bounding_box()["width"]
        page.keyboard.press("Alt+ArrowRight")
        settle()
        check("grid: Alt + arrow widens it", grid.locator("th.cdk-column-client").bounding_box()["width"] > width)
        grid.get_by_role("button", name="Reset columns").click()
        settle()
        check("grid: reset puts it back", headers() == before, headers())

    def t_grid_filter_and_actions():
        grid.locator(".ngx-tilesmith-filter-select .sl-trigger").click()
        page.get_by_role("option", name="Overdue").click()
        settle()
        check("grid: the filter dropdown emits", last_event.inner_text() == "Filter: overdue", last_event.inner_text())
        grid.get_by_role("button", name="More actions").first.click()
        page.get_by_role("menuitem", name="Download PDF").click()
        check("grid: a menu action runs", last_event.inner_text().startswith("Download #"), last_event.inner_text())
        grid.locator("td.cdk-column-client").first.click()
        check("grid: a row click emits", last_event.inner_text().startswith("Row clicked"), last_event.inner_text())

    def t_grid_detail_and_infinite():
        toggle = page.get_by_role("button", name="Show the lines of invoice #4022")
        toggle.click()
        check("grid: a detail row opens", page.locator(".ngx-tilesmith-detail-content", has_text="accounts@ferreiracosta.pt").count() == 1)
        toggle.click()
        settle()
        check("grid: and closes", page.locator(".ngx-tilesmith-detail-content").count() == 0)
        wrap = page.locator("#grid-demo ngx-tilesmith-grid", has_text="Invoices — infinite").locator(".ngx-tilesmith-table-wrapper")
        wrap.scroll_into_view_if_needed()
        wrap.evaluate("e => e.scrollTo(0, e.scrollHeight)")
        settle(400)
        count = int(page.locator("#infinite-count").inner_text())
        check("grid: scrolling to the bottom loads more rows", count > 20, count)

    # --- selects ------------------------------------------------------------
    def t_select_lookup():
        go(page, "select-lookup")
        page.get_by_role("combobox", name="Contact").click()
        search = page.get_by_placeholder("Search contacts…")
        search.wait_for()
        settle()
        check("select-lookup: opening focuses the search", search.evaluate("e => e === document.activeElement"))
        search.fill("zzzz")
        check("select-lookup: no match shows the empty text", page.locator(".sl-empty").count() == 1)
        page.keyboard.press("Escape")
        settle()
        sector = sec("select-lookup")
        sector.get_by_role("button", name="Disable sector").click()
        combo = page.get_by_role("combobox", name="Sector", exact=True)
        check("select-lookup: a disabled FormControl disables the field", combo.get_attribute("aria-disabled") == "true")
        sector.get_by_role("button", name="Enable sector").click()
        sector.locator(".sl-clear").click()
        check("select-lookup: the clear button emits and goes away",
              page.locator("#clear-count").inner_text() == "1" and sector.locator(".sl-clear").count() == 0)

    def t_multi_select():
        go(page, "multi-select")
        page.get_by_role("combobox", name="Languages").click()
        page.locator(".ms-bulk-action").click()
        check("multi-select: select all ticks every option",
              page.locator(".ms-option").count() == page.locator(".ms-option[aria-selected=true]").count() == 4)
        page.keyboard.press("Escape")
        settle()
        page.get_by_role("button", name="Clear languages").click()
        check("multi-select: clear empties the field", page.get_by_role("button", name="Clear languages").count() == 0)

    # --- date range + empty state -------------------------------------------
    def t_date_range():
        go(page, "date-range")
        section = sec("date-range")
        start = section.get_by_label("Start date").first
        end = section.get_by_label("End date").first
        start.fill("1/1/1990")
        end.fill("1/2/1990")
        page.keyboard.press("Tab")
        settle()
        check("empty-state: shown when the range matches nothing", section.locator("ngx-tilesmith-empty-state").count() == 1)
        section.get_by_role("button", name="Clear dates").last.click()
        settle()
        check("empty-state: its action resets the range",
              section.locator(".dr-order").count() > 0 and start.input_value() == "")

    # --- toast + confirm ----------------------------------------------------
    def t_toasts():
        go(page, "feedback")
        section = sec("feedback")
        section.get_by_role("button", name="Fire four at once").click()
        settle(100)
        check("toast: four stack", page.locator(".toast:not(.is-leaving)").count() == 4)
        section.get_by_role("button", name="Dismiss all").click()
        settle(400)
        check("toast: dismiss all empties the stack", page.locator(".toast").count() == 0)
        trash = section.locator(".fb-readout dd").first
        section.get_by_role("button", name="With undo").click()
        after_delete = int(trash.inner_text())
        page.locator(".toast-action").evaluate("b => { b.click(); b.click(); b.click(); }")
        settle(400)
        check("toast: clicking Undo repeatedly runs it once", int(trash.inner_text()) == after_delete - 1, trash.inner_text())

    def t_confirm():
        section = sec("feedback")
        section.get_by_role("button", name="Ask (destructive)").click()
        page.locator(".confirm-cancel").wait_for()
        settle()
        check("confirm: a destructive question focuses Cancel",
              page.evaluate("document.activeElement.classList.contains('confirm-cancel')"))
        page.keyboard.press("Escape")
        settle(400)
        check("confirm: Escape closes it", page.locator("ngx-tilesmith-confirm-dialog").count() == 0)

    # --- dialog -------------------------------------------------------------
    def t_dialog():
        go(page, "dialog")
        section = sec("dialog")
        opener = section.get_by_role("button", name="Edit project")
        opener.click()
        panel = page.locator("ngx-tilesmith-dialog-container")
        panel.wait_for()
        settle(300)
        check("dialog: named by its title", bool(panel.get_attribute("aria-labelledby")))
        check("dialog: focus starts on the first field", page.evaluate("document.activeElement.matches('input, textarea')"))
        page.keyboard.press("Escape")
        settle(500)
        check("dialog: Escape closes it and focus returns to the opener",
              panel.count() == 0 and opener.evaluate("e => e === document.activeElement"))
        section.get_by_role("button", name="Edit, no dismiss").click()
        panel.wait_for()
        page.keyboard.press("Escape")
        settle(400)
        check("dialog: disableClose ignores Escape", panel.count() == 1)
        panel.locator(".dlg-close").click()
        settle(400)
        check("dialog: the close button still closes it", panel.count() == 0)

    # --- transfer box -------------------------------------------------------
    def t_transfer():
        go(page, "transfer-box")
        box = sec("transfer-box").locator("ngx-tilesmith-transfer-box")
        source, target = box.locator(".tb-list").nth(0), box.locator(".tb-list").nth(1)
        options = lambda side: side.locator("[role=option]")
        n, m = options(source).count(), options(target).count()
        enabled = source.locator("[role=option][aria-disabled=false]")

        enabled.nth(0).click()
        box.get_by_role("button", name="Add", exact=False).first.click()
        check("transfer: the arrow moves the selection", (options(source).count(), options(target).count()) == (n - 1, m + 1))

        enabled.nth(0).dblclick()
        check("transfer: a double-click moves a row", options(source).count() == n - 2)
        counter = box.locator(".tb-column-count").first
        check("transfer: nothing stays selected after a double-click", "selected" not in counter.inner_text(), counter.inner_text())

        enabled.nth(0).click()
        check("transfer: the row to drag is selected", "selected" in counter.inner_text(), counter.inner_text())
        a, b = enabled.nth(0).bounding_box(), target.bounding_box()
        page.mouse.move(a["x"] + a["width"] / 2, a["y"] + a["height"] / 2)
        page.mouse.down()
        page.mouse.move(b["x"] + b["width"] / 2, b["y"] + 40, steps=15)
        page.mouse.up()
        settle(500)
        check("transfer: dragging moves a row", options(source).count() == n - 3, options(source).count())
        check("transfer: a dragged row leaves the selection", "selected" not in counter.inner_text(), counter.inner_text())

        search = box.locator(".tb-search-field input").first
        search.fill("zzzz")
        check("transfer: a search without match shows the empty state", box.locator(".tb-list-area").first.locator("ngx-tilesmith-empty-state").count() == 1)
        box.locator(".tb-search-clear").first.click()
        check("transfer: clearing the search brings the rows back", options(source).count() == n - 3)

    # --- skeleton -----------------------------------------------------------
    def t_skeleton():
        go(page, "skeleton")
        section = sec("skeleton")
        listing = section.locator(".sk-demo-list")
        section.get_by_role("button", name="Load with no results").click()
        check("skeleton: shown while loading", listing.locator("ngx-tilesmith-skeleton[aria-busy=true]").count() > 0)
        listing.locator("ngx-tilesmith-empty-state").wait_for()
        check("skeleton: gives way to the empty state", listing.locator("ngx-tilesmith-skeleton").count() == 0)
        section.get_by_role("button", name="Load with results").click()
        listing.locator(".sk-demo-title").first.wait_for()
        check("skeleton: gives way to the rows", listing.locator("ngx-tilesmith-skeleton").count() == 0)

    for name, fn in [("page", t_page), ("home", t_home), ("theme", t_theme), ("theme switcher", t_theme_switcher), ("icons", t_icons),
                     ("master-detail", t_master_detail), ("fields", t_fields), ("tabs", t_tabs),
                     ("button", t_button), ("breadcrumb", t_breadcrumb), ("header quick-nav", t_header_quicknav_keyboard),
                     ("sidebar", t_sidebar), ("grid names", t_grid_names), ("grid select all", t_grid_select_all),
                     ("grid sort", t_grid_sort_order), ("grid keyboard columns", t_grid_keyboard_columns),
                     ("grid filter + actions", t_grid_filter_and_actions),
                     ("grid detail + infinite", t_grid_detail_and_infinite), ("select-lookup", t_select_lookup),
                     ("multi-select", t_multi_select), ("date range", t_date_range), ("toasts", t_toasts),
                     ("confirm", t_confirm), ("dialog", t_dialog), ("transfer box", t_transfer), ("skeleton", t_skeleton)]:
        run(name, fn)

    # --- mobile -------------------------------------------------------------
    page = new_page(browser, 420, 900)

    def t_mobile():
        toggle = page.locator("app-root > ngx-tilesmith-header .toggle-btn")
        drawer = page.locator("app-root > ngx-tilesmith-sidebar .ngx-tilesmith-drawer").first
        is_open = lambda: "is-open" in drawer.get_attribute("class")
        check("mobile: the shell drawer starts closed", not is_open())
        toggle.click()
        settle(500)
        check("mobile: opening it locks the page scroll", page.evaluate("document.body.style.overflow") == "hidden")
        page.keyboard.press("Escape")
        settle(500)
        check("mobile: Escape closes it and releases the scroll",
              not is_open() and page.evaluate("document.body.style.overflow") == "")
        toggle.click()
        settle(500)
        drawer.get_by_role("link", name="Header", exact=True).click()
        page.wait_for_selector("#header-demo")
        settle(500)
        check("mobile: following a link closes it", not is_open())
        demo = page.locator("#header-demo ngx-tilesmith-header")
        check("mobile: nav items leave the bar", demo.get_by_role("link", name="Notifications").count() == 0)
        demo.get_by_role("button", name="Quick").first.click()
        check("mobile: and move into the menu", page.get_by_role("menuitem", name="Notifications").count() == 1)
        page.keyboard.press("Escape")

    def t_mobile_grid():
        go(page, "grid")
        cards = page.locator("#grid-demo ngx-tilesmith-grid").first
        overflow = cards.locator(".ngx-tilesmith-table-wrapper").evaluate("e => e.scrollWidth - e.clientWidth")
        check("mobile: the grid shows cards, without sideways scroll", cards.locator("table").count() == 0 and overflow <= 0, overflow)
        cards.get_by_role("checkbox", name="Select row").first.check()
        cards.get_by_role("button", name="More actions").first.click()
        page.get_by_role("menuitem", name="Download PDF").click()
        check("mobile: a card has the row's actions",
              page.locator(".ngx-tilesmith-last-event code").inner_text().startswith("Download #"))

    def t_mobile_filter_panel():
        go(page, "filter-panel")
        page.locator(".fp-trigger").first.click()
        panel = page.locator(".fp-panel")
        panel.wait_for()
        settle()
        box = panel.bounding_box()
        check("mobile: the filter panel fits the screen, with a margin", box["x"] >= 16 and box["x"] + box["width"] <= 404, box)

    def t_mobile_overflow():
        wide = []
        page.set_viewport_size({"width": 320, "height": 800})
        for name in COMPONENTS:
            go(page, name)
            extra = page.locator(".ngx-tilesmith-content").first.evaluate("e => e.scrollWidth - e.clientWidth")
            if extra > 0:
                wide.append((name, extra))
        check("mobile: no page scrolls sideways", not wide, wide)

    run("mobile", t_mobile)
    run("mobile grid", t_mobile_grid)
    run("mobile filter panel", t_mobile_filter_panel)
    run("mobile overflow", t_mobile_overflow)

    # NG04002: the sidebar demo links to routes that do not exist, on purpose.
    errors = [m for m in console_log if ("PAGEERROR" in m or "NG0" in m) and "NG04002" not in m]
    check("console: no page error and no Angular runtime warning", not errors, errors[:5])
    browser.close()

failed = [r for r in results if r[1] != "PASS"]
print(f"\n{len(results) - len(failed)}/{len(results)} passed")
sys.exit(1 if failed else 0)
