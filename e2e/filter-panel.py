"""
End-to-end check for ngx-tilesmith-filter-panel (EMDEL-252), on the demo page.

Usage (demo served on :4200, library rebuilt first, see docs/e2e-testing.md):

    python e2e/filter-panel.py
"""

import os
import sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get("E2E_BASE", "http://localhost:4200")
results = []
console_log = []


def check(name, cond, detail=""):
    status = "PASS" if cond else "FAIL"
    results.append((name, status, detail))
    safe_detail = str(detail).encode("ascii", "replace").decode("ascii")
    print(f"[{status}] {name} {safe_detail}")


def run(name, fn):
    try:
        fn()
    except Exception as e:
        results.append((name, "ERROR", str(e)))
        print(f"[ERROR] {name} {e}")


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1500, "height": 950})
    page.on("console", lambda msg: console_log.append(f"{msg.type}: {msg.text}"))
    page.on("pageerror", lambda exc: console_log.append(f"PAGEERROR: {exc}"))

    page.goto(f"{BASE}/components/filter-panel")
    page.wait_for_load_state("networkidle")

    section = page.locator("#filter-panel-demo")
    section.scroll_into_view_if_needed()
    trigger = section.locator(".fp-trigger")
    rows = section.locator("tr.cdk-row")
    chips = section.locator(".fp-chip")
    panel = page.locator(".fp-panel")

    def field(label):
        return panel.locator("ngx-tilesmith-multi-select", has_text=label).get_by_role("combobox")

    def open_panel():
        trigger.click()
        panel.wait_for(state="visible")
        # The CDK lets clicks through the backdrop until it is shown, one frame after the panel.
        page.locator(".cdk-overlay-backdrop-showing").first.wait_for()

    def pick(label, *options):
        field(label).click()
        for name in options:
            page.get_by_role("option", name=name, exact=True).click()
        # Close the select's own overlay by clicking its backdrop, not the panel.
        page.locator(".cdk-overlay-backdrop").last.click(position={"x": 2, "y": 2})
        page.wait_for_timeout(150)

    def chip_texts():
        return [t.strip().replace("close", "").strip() for t in chips.all_inner_texts()]

    def t_initial():
        check("initial: Filters button visible, 4 rows, no chips",
              trigger.is_visible() and rows.count() == 4 and chips.count() == 0,
              f"rows={rows.count()} chips={chips.count()}")
        check("initial: panel sits in the grid filter bar",
              section.locator(".ngx-tilesmith-filter-bar ngx-tilesmith-filter-panel").count() == 1)
        check("initial: no count badge", section.locator(".fp-count").count() == 0)

    def t_open_main_only():
        open_panel()
        dlg = panel.get_attribute("aria-modal")
        check("open: dialog is modal and labelled",
              dlg == "true" and panel.get_attribute("aria-label") == "Advanced filters")
        check("open: only the main filters (Client, Order) are fields",
              panel.locator("ngx-tilesmith-multi-select").count() == 2 and field("Status").count() == 0,
              panel.locator("ngx-tilesmith-multi-select").count())
        check("open: focus moved inside the dialog",
              page.evaluate("document.activeElement.closest('.fp-panel') !== null"))

    def t_apply():
        pick("Client", "Acme")
        pick("Order", "Order A (Acme)")
        panel.get_by_role("button", name="Apply").click()
        page.wait_for_timeout(200)
        check("apply: panel closed", panel.count() == 0)
        check("apply: one chip per value", chip_texts() == ["Acme", "Order A (Acme)"], chip_texts())
        check("apply: grid filtered to 1 row", rows.count() == 1, rows.count())
        check("apply: badge counts active filters", section.locator(".fp-count").inner_text().strip() == "2")

    def t_cancel_keeps_active():
        open_panel()
        pick("Client", "Acme", "Globex")  # unselect Acme, add Globex in the draft
        panel.get_by_role("button", name="Cancel").click()
        page.wait_for_timeout(200)
        check("cancel: active filters unchanged",
              chip_texts() == ["Acme", "Order A (Acme)"] and rows.count() == 1,
              f"{chip_texts()} rows={rows.count()}")

    def t_dependency_hook():
        open_panel()
        pick("Client", "Acme", "Globex")
        order_text = field("Order").inner_text()
        check("hook: changing client clears the incompatible order in the draft",
              "Order A" not in order_text, order_text)
        panel.get_by_role("button", name="Apply").click()
        page.wait_for_timeout(200)
        check("hook: applied state has no order chip", chip_texts() == ["Globex"], chip_texts())
        check("hook: grid shows the 2 Globex rows", rows.count() == 2, rows.count())

    def t_chip_remove():
        chips.first.click()
        page.wait_for_timeout(200)
        check("chip: click removes the filter and widens the grid",
              chips.count() == 0 and rows.count() == 4, f"chips={chips.count()} rows={rows.count()}")
        check("chip: focus moves to the Filters button",
              page.evaluate("document.activeElement.classList.contains('fp-trigger')"))

    def t_shown_and_reset():
        open_panel()
        panel.get_by_role("checkbox", name="Status").check()
        page.wait_for_timeout(300)
        check("shown: ticking Status adds the field", field("Status").count() == 1, field("Status").count())
        panel.get_by_role("button", name="Reset").click()
        page.wait_for_timeout(150)
        check("reset: back to the main filters", field("Status").count() == 0)
        check("reset: nothing emitted", chips.count() == 0 and rows.count() == 4)

    def t_escape():
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)
        check("escape: closes the panel", panel.count() == 0)
        check("escape: focus back on the Filters button",
              page.evaluate("document.activeElement.classList.contains('fp-trigger')"))

    def t_escape_with_select_open():
        open_panel()
        field("Client").click()
        page.get_by_role("option", name="Acme", exact=True).wait_for()
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)
        check("escape with a select open: closes the select only",
              page.get_by_role("option", name="Acme", exact=True).count() == 0 and panel.count() == 1)
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)
        check("escape again: closes the panel", panel.count() == 0)

    def t_backdrop_and_modal():
        open_panel()
        # The trigger sits under the backdrop: a real click must not reach it.
        blocked = page.evaluate(
            "(() => { const r = document.querySelector('#filter-panel-demo .fp-trigger').getBoundingClientRect();"
            " const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);"
            " return el !== null && el.classList.contains('cdk-overlay-backdrop'); })()"
        )
        check("modal: the trigger is covered by the backdrop", blocked)
        page.locator(".cdk-overlay-backdrop").last.click(position={"x": 2, "y": 2})
        page.wait_for_timeout(200)
        check("modal: a backdrop click closes the panel", panel.count() == 0)

    def t_not_persisted():
        open_panel()
        panel.get_by_role("checkbox", name="Status").check()
        panel.get_by_role("button", name="Apply").click()
        page.wait_for_timeout(150)
        page.reload()
        page.wait_for_load_state("networkidle")
        section.scroll_into_view_if_needed()
        open_panel()
        check("not persisted: after a reload only the main filters show",
              field("Status").count() == 0 and panel.locator("ngx-tilesmith-multi-select").count() == 2)
        page.keyboard.press("Escape")

    for name, fn in [
        ("initial state", t_initial),
        ("open shows main filters", t_open_main_only),
        ("apply", t_apply),
        ("cancel", t_cancel_keeps_active),
        ("dependency hook", t_dependency_hook),
        ("chip remove", t_chip_remove),
        ("shown filters and reset", t_shown_and_reset),
        ("escape", t_escape),
        ("escape with select open", t_escape_with_select_open),
        ("backdrop and modal", t_backdrop_and_modal),
        ("not persisted", t_not_persisted),
    ]:
        run(name, fn)

    check("no page errors in console", not any("PAGEERROR" in m for m in console_log),
          [m for m in console_log if "PAGEERROR" in m])

    page.screenshot(path="e2e/last-filter-panel-run.png")
    browser.close()

print("\n=== SUMMARY ===")
failed = [r for r in results if r[1] != "PASS"]
for name, status, detail in results:
    safe_detail = str(detail).encode("ascii", "replace").decode("ascii")
    print(f"{status}: {name} {safe_detail}")
print(f"\n{len(results) - len(failed)}/{len(results)} passed")
sys.exit(1 if failed else 0)
