# How to manage ROMs on this site

All ROMs live in one file: [`roms.json`](roms.json). The website reads it every time it loads, so anything saved there stays until someone removes it. You never need to edit `index.html` to add a ROM.

Only people with **write access** to this repo can change ROMs.

## Option A: Add a ROM with the form (easiest, works on phone)

1. Open the repo on GitHub and click the **Actions** tab.
2. In the left list click **Add ROM**.
3. Click **Run workflow** (right side).
4. Fill in the form:

   | Field | Required | Example |
   |---|---|---|
   | ROM name | yes | `LineageOS 22.2 \| Unofficial` |
   | Device | yes | `Xiaomi Redmi Note 13 4G` |
   | Android version | yes | `Android 15` |
   | Description | yes | `Clean, bloat-free build.` |
   | Download link | yes | `https://sourceforge.net/...` |
   | Changelog link | no | a raw `.txt` file on GitHub: must start with `https://raw.githubusercontent.com/` |
   | Source link | no | `https://github.com/LineageOS` |
   | Device tree link | no | `https://github.com/you/device_xiaomi_sapphire` |

5. Click the green **Run workflow** button and wait about 30 seconds for the green tick.
6. Refresh the website (GitHub Pages can take another minute to update). The new ROM appears.

If the run turns red, open it and read the error. Usual causes: a link that doesn't start with `https://`, a missing required field, or a ROM with the same name and device that already exists.

Use the same wording for Android version every time (for example always `Android 15`, not `15` or `A15`), because the filter dropdown lists each spelling separately.

## Option B: Edit `roms.json` by hand

Use this to **edit** or **remove** a ROM, or to add one without the form.

1. Open `roms.json` on GitHub and click the pencil icon (Edit).
2. Each ROM is one `{ ... }` block. Copy an existing block to add a new one:

   ```json
   {
     "id": "unique-short-id",
     "name": "LineageOS 22.2 | Unofficial",
     "device": "Xiaomi Redmi Note 13 4G",
     "androidVersion": "Android 15",
     "desc": "Short description.",
     "changelogUrl": "https://raw.githubusercontent.com/you/OTA/main/changelogs/sapphire.txt",
     "downloadUrl": "https://example.com/rom.zip",
     "sourceUrl": "https://github.com/LineageOS",
     "deviceTreeUrl": "https://github.com/you/device_xiaomi_sapphire"
   }
   ```

3. Rules that break the file if missed:
   - Put a **comma** between blocks, but **not** after the last one.
   - Keep every `"` quote and `{ }` bracket in place.
   - `id` must be unique.
   - Links should start with `https://`. Anything else is hidden on the site.
   - `changelogUrl` must be on `raw.githubusercontent.com`. The site's security policy blocks other hosts, so the changelog would fail to load.
   - `changelogUrl`, `sourceUrl` and `deviceTreeUrl` are optional; delete the line to skip it.
4. Click **Commit changes**.

To remove a ROM, delete its whole `{ ... }` block (and fix the commas), then commit.

If the site shows "Could not load the ROM list", `roms.json` probably has a typo. Paste it into [jsonlint.com](https://jsonlint.com) to find it, or revert the last commit.

## Showing the site online (GitHub Pages)

Repo **Settings → Pages → Source: Deploy from a branch → `main` / root → Save**. The site is then at `https://<your-username>.github.io/testwebsite/`.

## Running it on your own computer

Browsers block `roms.json` when you open `index.html` by double-clicking. Start a tiny local server instead:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Changing the design

The look is in `index.html`, `app.js` and `input.css`. `styles.css` is **generated** from them, so never edit it by hand. When you push a change to those files, the **Build CSS** workflow rebuilds `styles.css` automatically (refresh a minute later to see it).

To rebuild it yourself: `npx tailwindcss@3.4.17 -c tailwind.config.js -i input.css -o styles.css --minify`

## Security

- **Content Security Policy** (the `<meta http-equiv="Content-Security-Policy">` tag in `index.html`): only scripts from this site can run. Third-party scripts, inline scripts and `eval` are blocked, so injected code can't execute. Allowed outside hosts: Google Fonts (styles/fonts) and `raw.githubusercontent.com` (changelog text).
- **No third-party JavaScript:** Tailwind is compiled into `styles.css` and the menu is plain JS, so there is no CDN script that could be tampered with.
- **No `innerHTML`:** ROM text is only ever inserted as plain text, and only `http(s)` links are used.
- **Locked-down editing:** ROMs change only through commits, and only people with write access can commit or run the Add ROM form.
- **Known limit:** GitHub Pages can't send HTTP security headers, so protection against the page being embedded in another site (clickjacking) isn't possible there. Moving to Cloudflare Pages or Netlify would allow it. Fonts come from Google, so Google can see visitors' IPs; remove the two Google Fonts lines in `index.html` to avoid that.
- **Account safety matters most:** turn on two-factor authentication for your GitHub account, since anyone who gets in can change the download links.

## Why it works this way

- **Persistent:** ROMs are stored in the repo, not in a visitor's browser.
- **Safe:** visitors can't change anything. Only repo collaborators can run the form or edit the file.
- **Hard to break:** the form checks required fields and `http(s)` links before saving, and the site escapes all text it shows.
