## Cookie Price Calculator

A simple GitHub Pages–friendly web app for bakers to calculate recipe cost per ingredient and recommend a selling price with a **10% profit markup**.

### Features

- **Multi-ingredient entry** with validation (positive numbers; used amount can’t exceed total weight)
- **Automatic calculations**
  - Price per gram
  - Ingredient cost
  - Total recipe cost
  - Recommended selling price (10% markup)
- **₱ currency sign** in the UI
- **PDF export** of the ingredient summary (PDF uses `PHP` text for currency for compatibility)
- **Branding** with title logo and subtle watermark

### Files

- `index.html`: UI layout
- `styles.css`: theme + animations
- `script.js`: calculator logic + PDF export
- `logo.png`: title logo
- `watermark-logo.png`: watermark logo (also used in PDF footer)

### Run locally

Just open `index.html` in a browser.

For a local web server (recommended for testing):

```bash
cd "cookie-price-calc"
python3 -m http.server 5173
```

Then open `http://localhost:5173`.

### Deploy to GitHub Pages

1. Create a GitHub repository (example name: `cookie-price-calc`).
2. Upload the contents of this folder to the repository root (or push with git).
3. In GitHub repo settings:
   - **Settings → Pages**
   - **Source**: Deploy from a branch
   - **Branch**: `main` / `/ (root)`
4. Visit the Pages URL GitHub provides.

