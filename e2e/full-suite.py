"""
End-to-end smoke suite for the demo pages (Playwright, sync API).

Usage — see docs/e2e-testing.md for full setup. Short version:

    npx ng build ngx-tilesmith
    python <webapp-testing-skill>/scripts/with_server.py \
        --server "npx ng serve demo --port 4200" --port 4200 --timeout 90 \
        -- python e2e/full-suite.py

Requires: pip install playwright && python -m playwright install chromium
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
    page.set_default_timeout(8000)
    page.on("console", lambda msg: console_log.append(msg.text))
    page.on("pageerror", lambda exc: console_log.append(f"PAGEERROR: {exc}"))

    def go(name):
        """Every component has its own page."""
        page.goto(f"{BASE}/components/{name}")
        page.wait_for_selector(f"#{name}-demo")
        page.wait_for_load_state("networkidle")

    go("header")

    # =========================================================
    # HEADER
    # =========================================================
    def t_header_toggle_sidebar():
        sidenav = page.locator(".ngx-tilesmith-drawer").first
        before = "is-open" in (sidenav.get_attribute("class") or "")
        page.locator(".toggle-btn").first.click()
        page.wait_for_timeout(400)
        after = "is-open" in (sidenav.get_attribute("class") or "")
        check("header: toggleSidebar output toggles shell sidenav", before != after, f"{before}->{after}")
        page.locator(".toggle-btn").first.click()
        page.wait_for_timeout(400)

    def t_header_per_instance_height():
        shell_header = page.locator("ngx-tilesmith-header").first
        demo_header = page.locator("ngx-tilesmith-header").nth(1)
        shell_h = shell_header.evaluate("el => getComputedStyle(el).getPropertyValue('--ngx-tilesmith-header-height')")
        demo_h = demo_header.evaluate("el => getComputedStyle(el).getPropertyValue('--ngx-tilesmith-header-height')")
        check("header: per-instance headerHeight CSS var (effect() fix)", shell_h.strip() != demo_h.strip(),
              f"shell={shell_h.strip()} demo={demo_h.strip()}")

    def t_header_theme_toggle():
        html = page.locator("html")
        before = "dark-theme" in (html.get_attribute("class") or "")
        page.locator("button[aria-label^='Switch to']").first.click()
        page.wait_for_timeout(150)
        after = "dark-theme" in (html.get_attribute("class") or "")
        check("header: theme toggle flips dark-theme class", before != after, f"{before}->{after}")
        # revert
        page.locator("button[aria-label^='Switch to']").first.click()
        page.wait_for_timeout(150)

    def t_header_language_change():
        code_before = page.locator(".language-code").first.inner_text()
        page.locator("button[aria-label$='Change Language']").first.click()
        page.wait_for_timeout(150)
        page.get_by_role("menuitem", name="Français").click()
        page.wait_for_timeout(150)
        code_after = page.locator(".language-code").first.inner_text()
        check("header: language change updates code badge", code_before != code_after and code_after == "FR",
              f"{code_before}->{code_after}")
        # revert
        page.locator("button[aria-label$='Change Language']").first.click()
        page.wait_for_timeout(150)
        page.get_by_role("menuitem", name="English").click()
        page.wait_for_timeout(150)

    run("header toggle sidebar", t_header_toggle_sidebar)
    run("header per-instance height", t_header_per_instance_height)
    run("header theme toggle", t_header_theme_toggle)
    run("header language change", t_header_language_change)

    # =========================================================
    # SIDEBAR (embedded demo instance)
    # =========================================================
    def t_sidebar_rail_collapse():
        rail_btn = page.locator(".ngx-tilesmith-rail-toggle").first
        before = rail_btn.get_attribute("aria-label")
        rail_btn.click()
        page.wait_for_timeout(400)
        after = page.locator(".ngx-tilesmith-rail-toggle").first.get_attribute("aria-label")
        check("sidebar: rail collapse toggles", before != after, f"{before}->{after}")
        # revert (button now reads "Expand menu")
        page.locator(".ngx-tilesmith-rail-toggle").first.click()
        page.wait_for_timeout(400)

    def t_sidebar_search_toggle():
        demo_section = page.locator("#sidebar-demo")
        search_btn = demo_section.locator("button[aria-label='Show search']").first
        search_btn.click()
        page.wait_for_timeout(200)
        search_input = demo_section.locator(".ngx-tilesmith-search-collapse.is-open input").first
        search_input.fill("dash")
        page.wait_for_timeout(200)
        check("sidebar: search toggle + type logs value", any("Search: dash" in m for m in console_log),
              str(console_log[-5:]))

    go("sidebar")
    run("sidebar rail collapse", t_sidebar_rail_collapse)
    run("sidebar search toggle", t_sidebar_search_toggle)

    # =========================================================
    # SELECT-LOOKUP
    # =========================================================
    def open_and_get_options(combo):
        """The panel is rendered inside the component, not in .cdk-overlay-container."""
        combo.click()
        page.wait_for_selector(".sl-option", timeout=5000)
        return page.locator(".sl-option")

    def t_select_lookup():
        last_before = page.locator(".sl-readout dd").first.inner_text()
        combo = page.get_by_role("combobox", name="Contact")
        options = open_and_get_options(combo)
        # index 1, not 0 — index 0 is the "-- No contact --" placeholder, already
        # the current value, so re-picking it may not change anything observable.
        options.nth(1).click()
        page.wait_for_timeout(150)
        page.keyboard.press("Escape")  # in case the panel is still open, don't leak a backdrop
        page.wait_for_timeout(150)
        last_after = page.locator(".sl-readout dd").first.inner_text()
        check("select-lookup: picking an option updates result", last_after != last_before,
              f"before={last_before!r} after={last_after!r}")

    go("select-lookup")
    run("select-lookup pick option", t_select_lookup)

    # =========================================================
    # MULTI-SELECT
    # =========================================================
    def t_multi_select():
        combo = page.get_by_role("combobox", name="Products")
        combo.click()
        options = page.locator(".ms-option")
        options.nth(0).click()
        options.nth(1).click()
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        trigger_text = page.locator(".ms-trigger-count").first.inner_text()
        check("multi-select: two picks show '+1' count", trigger_text.strip() == "+1", trigger_text)

    go("multi-select")
    run("multi-select pick two", t_multi_select)

    # --- GRID ---
    # The section renders several grids: these checks drive the first one.
    grid = page.locator("#grid-demo ngx-tilesmith-grid").first
    last_event = page.locator(".ngx-tilesmith-last-event code")

    def t_grid_search():
        grid.locator("input[type='text']").first.fill("Nakamura")
        page.wait_for_timeout(400)
        check("grid: search emits after debounce", "Nakamura" in last_event.inner_text(), last_event.inner_text())
        grid.locator("input[type='text']").first.fill("")
        page.wait_for_timeout(400)

    def t_grid_sort():
        grid.locator("th", has_text="Amount").click()
        page.wait_for_timeout(150)
        check("grid: clicking sortable header emits sortChange", "Sort: amount" in last_event.inner_text(),
              last_event.inner_text())

    def t_grid_row_selection():
        checkbox_hosts = grid.locator("td.ngx-tilesmith-checkbox-column input")
        checkbox_hosts.first.click()
        page.wait_for_timeout(150)
        checked = checkbox_hosts.first.is_checked()
        check("grid: row checkbox selects a row", checked)
        checkbox_hosts.first.click()

    def t_grid_add_button():
        grid.locator(".ngx-tilesmith-add-btn").click()
        page.wait_for_timeout(150)
        check("grid: add button emits", "Add invoice clicked" in last_event.inner_text(), last_event.inner_text())

    def t_grid_resize_and_reset_order():
        grid_el = grid.element_handle()
        header = grid.locator("th.ngx-tilesmith-resizable-header").first
        handle = header.locator(".ngx-tilesmith-resize-handle")
        box = handle.bounding_box()
        hx, hy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        width_before = header.bounding_box()["width"]
        page.mouse.move(hx, hy)
        page.mouse.down()
        page.mouse.move(hx + 70, hy, steps=8)
        page.mouse.up()
        page.wait_for_timeout(150)
        width_after = header.bounding_box()["width"]
        check("grid: resize handle widens column", width_after - width_before > 20,
              f"{width_before}->{width_after}")

        # drag-reorder the (now-widened) first column past its neighbor
        headers_before = grid.locator("th.ngx-tilesmith-resizable-header").all_inner_texts()
        first_th = grid.locator("th.ngx-tilesmith-resizable-header").first
        fb = first_th.bounding_box()
        page.mouse.move(fb["x"] + fb["width"] / 2 - 15, fb["y"] + fb["height"] / 2)
        page.mouse.down()
        page.mouse.move(fb["x"] + fb["width"] * 2, fb["y"] + fb["height"] / 2, steps=10)
        page.mouse.up()
        page.wait_for_timeout(200)
        headers_after = grid.locator("th.ngx-tilesmith-resizable-header").all_inner_texts()
        check("grid: drag-reorders columns", headers_before != headers_after,
              f"{headers_before} -> {headers_after}")

        # bridge into the live component instance (Angular dev-mode global) to call
        # resetColumnOrder() directly, since the demo page has no button for it —
        # this exercises the exact method fixed for the "wipes widths" bug.
        result = page.evaluate(
            """(el) => {
                const comp = window.ng.getComponent(el);
                const beforeReset = comp.getCurrentColumnOrder().map(c => ({ col: c.columnDef, width: c.width }));
                const originalOrder = comp.columns().map(c => c.columnDef);
                comp.resetColumnOrder();
                const afterReset = comp.getCurrentColumnOrder().map(c => ({ col: c.columnDef, width: c.width }));
                return { beforeReset, originalOrder, afterReset };
            }""",
            grid_el,
        )
        order_before_reset = [c["col"] for c in result["beforeReset"]]
        widths_before_reset = {c["col"]: c["width"] for c in result["beforeReset"]}
        order_after_reset = [c["col"] for c in result["afterReset"]]
        widths_after_reset = {c["col"]: c["width"] for c in result["afterReset"]}

        check("grid: order was scrambled by the drag before reset",
              order_before_reset != result["originalOrder"], str(order_before_reset))
        check("grid: resetColumnOrder() restores original column order",
              order_after_reset == result["originalOrder"],
              f"expected={result['originalOrder']} got={order_after_reset}")
        check("grid: resetColumnOrder() keeps widths from before the reset (bug fix)",
              widths_after_reset == widths_before_reset,
              f"before={widths_before_reset} after={widths_after_reset}")

    go("grid")
    run("grid search", t_grid_search)
    run("grid sort", t_grid_sort)
    run("grid row selection", t_grid_row_selection)
    run("grid add button", t_grid_add_button)
    run("grid resize + reorder + resetColumnOrder", t_grid_resize_and_reset_order)

    # =========================================================
    # DATE-RANGE
    # =========================================================
    def t_date_range_preset():
        # scoped to #date-range-demo: the grid demo above it also renders a
        # date-range field with its own .dr-presets-trigger, so an unscoped
        # .first would click the grid's field instead of this section's.
        section = page.locator("#date-range-demo")
        result_before = section.locator(".dr-readout dd").first.inner_text()
        section.locator(".dr-presets-trigger").first.click()
        page.wait_for_timeout(150)
        page.get_by_role("menuitem", name="Today").click()
        page.wait_for_timeout(150)
        result_after = section.locator(".dr-readout dd").first.inner_text()
        check("date-range: picking a preset emits rangeChange", result_after != result_before,
              f"before={result_before!r} after={result_after!r}")

    go("date-range")
    run("date-range preset", t_date_range_preset)

    # =========================================================
    # FEEDBACK (toast + confirm dialog)
    # =========================================================
    def t_toast_success():
        page.locator("button", has_text="Success").first.click()
        page.wait_for_timeout(200)
        toast = page.locator(".toast.is-success")
        check("toast: success toast appears", toast.count() > 0)
        close_btn = toast.first.locator(".toast-close")
        if close_btn.count():
            close_btn.click()
            page.wait_for_timeout(200)

    def t_confirm_dialog():
        page.locator("button", has_text="Ask (standard)").click()
        page.wait_for_timeout(200)
        page.locator(".confirm-accept").click()
        page.wait_for_timeout(150)
        text = page.locator("dd", has_text="confirmed").count()
        check("confirm-dialog: accept sets 'confirmed'", text > 0)

        page.locator("button", has_text="Ask (destructive)").click()
        page.wait_for_timeout(200)
        page.locator(".confirm-cancel").click()
        page.wait_for_timeout(150)
        text = page.locator("dd", has_text="cancelled").count()
        check("confirm-dialog: cancel sets 'cancelled'", text > 0)

    go("feedback")
    run("toast success", t_toast_success)
    run("confirm dialog accept/cancel", t_confirm_dialog)

    check("no page errors in console", not any("PAGEERROR" in m for m in console_log),
          [m for m in console_log if "PAGEERROR" in m])

    page.screenshot(path="e2e/last-run.png", full_page=True)
    browser.close()

print("\n=== SUMMARY ===")
failed = [r for r in results if r[1] != "PASS"]
for name, status, detail in results:
    safe_detail = str(detail).encode("ascii", "replace").decode("ascii")
    print(f"{status}: {name} {safe_detail}")
print(f"\n{len(results) - len(failed)}/{len(results)} passed")
sys.exit(1 if failed else 0)
