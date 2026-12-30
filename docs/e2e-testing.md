# End-to-end tests

The scripts in `e2e/` drive the demo app in Chromium with Playwright for Python. Each one prints a line per check and exits with an error when one fails.

| Script | What it covers |
| --- | --- |
| `e2e/components.py` | Every component page, on a wide and a narrow screen, and the home page |
| `e2e/filter-panel.py` | The filter panel: draft, apply, cancel, chips |
| `e2e/full-suite.py` | Header, sidebar, selects, grid and transfer box |

## Setup

```bash
pip install playwright
python -m playwright install chromium
```

## Run

Build the library first, then serve the demo: it reads `dist/ngx-tilesmith`. Restart the server after each build of the library, or the pages keep the old code or show an error overlay.

```bash
npm run demo                  # in a first terminal, http://localhost:4200
python e2e/components.py      # in a second one
python e2e/filter-panel.py
python e2e/full-suite.py
```

`full-suite.py` reads another address from the `E2E_BASE` environment variable.
