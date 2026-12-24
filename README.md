# corantic.com

The Corantic marketing site: home page, Tools page, Datasets page, blog, legal pages and the old `/waitlist/` page. It's a
static site that GitHub Pages builds with Jekyll 3.10, plus a small Google Apps Script that saves form sign-ups to a
Google Sheet.

## The Corantic copy (Dec 2, 2026)

The heurastudios.com site with the company renamed from Heura Studios to Corantic (made on pooo000/heurastudios-site's
`corantic` branch, Dec 2, 2026). **This repository is a preview:** it serves corantic.com, while heurastudios.com stays
the live site (pooo000/heurastudios-site) until the rename is final.

- **corantic.com:** registered at Squarespace Domains, DNS there: four A records to GitHub Pages
  (185.199.108-111.153) and `www` CNAME pooo000.github.io.
- **heurastudios.com** does not redirect here: it forwarded from 08:34 to about 13:00 PT on Dec 2, 2026, then went back
  to serving the Heura Studios site (the Cloudflare rule "heurastudios.com to corantic.com" removed, its records DNS
  only again). To make Corantic the live site later: merge this into heurastudios-site, or point heurastudios.com here.

- **Renamed:** every page, post, tab title, meta tag, the header and footer, the current Terms and Privacy Policy, the
  link-preview card (`og-image.png`), and the site's own address (`CNAME`, `url` in `_config.yml`, the sitemap, robots,
  JSON-LD): corantic.com.
- **Kept on purpose:** the models' name (Heura Arche, Heura Asteria, Heura Aniketos); the app's address (`app_url`,
  app.heurastudios.com) and the docs, until they move; every email address (@heurastudios.com), until mail runs on
  corantic.com; the Apps Script (`_backend/`, deployed separately); the
  scripts in `_tools/`; the blog's URLs (one post's address still says heura-studios, so old links keep working).
- **Pictures:** where the app's own name showed in a picture the site uses (the home page's recording and its posters,
  the Base model tool's clip, the old waitlist page's chat card, a blog screenshot), the words were redrawn as
  Corantic in the same font, size and color, frame by frame for the recordings (the Base model clip only where its
  dialog doesn't cover them). The real app still says Heura Studios: re-record these once it says Corantic (see
  Media and icons). The `img/studio-*` screens no page uses still show the old name.
- **The Terms and Privacy Policy** (rewritten Dec 14, 2026; Ryan: "change the privacy policy and terms by looking at
  previous chats and covering everything ... like now its the heurastudios one just redo it") are Corantic's own, for
  the simulated lab: the three websites, the hosted labs at app.corantic.com (invite codes, the agent and console
  links, labs held in memory and wiped when the server restarts, nothing used to train AI models), the forms, the
  booking page and email. They name Corantic, Vancouver, British Columbia (Ryan's pick), with ryan@corantic.com to
  write to and Ryan as privacy officer, and say the beta is free and that a passing run doesn't make a protocol safe on
  real equipment. Effective December 16, 2026 (the December 14 text, with the contact moved to ryan@corantic.com, Ryan:
  "my email is ryan@corantic.com have that for everything now"). The Heura Studios versions (October 15, November 18,
  November 26) were deleted, the dated pages too (Ryan: "Delete them"). Before relying on them: have a lawyer check
  both, and make the name match the registered company once there is one.
  Since Dec 18, 2026 (Ryan: "redo the privacy and policy and tos using your design skills ... make it the same style
  as the normal landing page") both wear the home page's look: its styles (only the rules they use), logo, nav and
  footer, the ocean behind the title, light first with the moon button, plus a contents list that marks the section
  being read (a fold-out list on phones), a Terms / Privacy switch, the effective date taken from the text, and print
  styles. The words live in `_tools/legal/terms.html` and `privacy.html`: edit those and run
  `python3 _tools/legal/build.py`, which writes `terms/index.html` and `privacy/index.html` (and again after the home
  page's styles change). legal.test.js checks that the pages match their sources. `legal.css` and the title wires
  (`_includes/wires.html`) went with the old design.
- `_tests/brand.test.js` checks that no built page says Heura Studios.

## The "Meet corantic" redesign (Dec 2, 2026)

The home page, the header, the footer, the logo and the font, as the "Corantic redesign" canvas has them
(https://claude.ai/artifact/FjJ4KqLgRTdASET2DwkGVW, the "corantic.com: Home" board). Ryan: "ship the meet corantic
version"; it ships here, on the preview, while heurastudios.com stays Heura Studios.

- **Home page:** the mountains photograph behind the header and the hero, fading out behind the top of the
  recording; over it, the news pill (the FPV post), "Meet corantic", the tagline ("A post-training platform for
  non-machine learning specialists"), Book a demo and Start training, then the recording, in the Studio's dark theme in
  light and dark alike. Specifications and Inquiries as before, on islands over a light grey on a computer (no backdrop
  picture on this page). The model is "Arche" here, in the recording too.
- **Header** (every page): a row on the page, no capsule, scrolling away with it; the sections show from 861px.
- **Footer** (every page): the screen's full width, near black over the mountains photograph: the logo and the
  tagline, Product, Legal and Contact, a QOL suggestions row, the copyright and Appearance. Phones fetch the photograph
  for it too. (It was a pipeline of nodes and wires from Nov 15 to Dec 2.)
- **Logo:** Shear, the logo kit's mark (`_tools/brand/`), and "corantic" in lowercase; the icons are the kit's.
- **Font:** Roboto Mono Light (300), the wordmark's, everywhere, and Medium (500) where a word needs weight (it was
  400 and 700). The blog's reading column stays DM Sans 400 and 700.
- **Heavy scroll** (Dec 2, evening; Ryan: "include the heavy scrolling effect for the site"): on a computer the
  wheel and the trackpad move every page with weight, gliding on and easing to rest in about two-thirds of a second
  (`scroll.js`, with Lenis 1.3.27, MIT, kept as `lenis-1.3.27.min.js`; `lerp` 0.07 is the weight). Keys, the
  scrollbar, links, touch, a box that scrolls on its own and an open dialog keep the browser's own scroll. Off on
  phones and with Reduce Motion. `_tests/scroll.test.js`.
- **Recordings:** `img/notebook-run*` redrawn (Dec 2) from the Nov 18 recordings: the Shear mark and "corantic" in
  the app bar, and "Arche" for "Heura Arche" everywhere the app shows it. The page uses the dark ones; the light ones
  are kept, redrawn the same way.

## The lab-agent home page (Dec 13, 2026)

The home page is Corantic's lab-agent product now: fault testing for AI agents that run lab instruments, against
simulated instruments that fail the way real ones do. It's the "Corantic landing page" canvas
(https://claude.ai/artifact/53MQP51yM9mD3xSoRJaHQR); Ryan: "Replace the corantic.com home page". Every other page
(Tools, Datasets, the blog, Asteria, the OpenAI page, the waitlist) keeps the "Meet corantic" design, its header and
its footer; the legal pages (since Dec 18) and `/vision/` wear the home page's look.

- **Headline and copy** (later on Dec 13; Ryan: "keep it super short ... cut the sentence in half"): "Real-world fault
  testing for lab agents.", under it "Simulated instruments that fail like real ones." (one sentence since Dec 14, the
  canvas's "subhero fix"; it went on "Every failure traced to its line of code."), and every section's title and text
  about half as long as before. The tab title and the link-preview card say the same.
- **The demo** (Ryan: "record the process on the app ... have a cursor do the stuff", then "dont zoom it" and "shorten
  it"): below the hero, a 17-second recording of the real console at app.corantic.com, with a custom teal cursor. A
  clean run of the cobot cell passes all 10 checks; a silent failure is armed on the CNC's third `run_cycle` from the
  Faults page; the next run misses it (rust at call 22) and the Agent code page marks line 12. It plays muted on a
  loop (`img/landing/demo.mp4`, H.264, then `demo.webm`, VP9, and `demo-poster.webp`), has a pause button, and with
  Reduce Motion waits on its poster. How it's made: Media and icons. Since Dec 14 (Ryan: "make the recording a bit
  larger ... but dont cover the background") it is up to 1200px wide, filling the stage inside its padding, so an
  even band of the gradient shows all round (72px at the sides, 64px above and below, at 1440px). Since later on
  Dec 14 (Ryan: "enhance the recording ... make it a lot higher in res") computers, 641px wide and up, play
  `demo-2160p.mp4`: 3456 x 2160, filmed at 2.7x so no pixel is stretched, where a 2x screen shows the demo at 2400 x
  1500 (the 1920 x 1200 copy was stretched 25% there). It's H.264 High 5.1 (`codecs=avc1.640033`), a level desktop
  browsers decode; the next size up, 3840 x 2400, would need 5.2 at 30 fps. Phones keep the 1920 x 1200 `demo.mp4`
  and `demo.webm`, from the same take, and the poster is 2400 x 1500.
- **Step 1's terminal** has the macOS window buttons and a "zsh" title bar (they used to sit on the hero's window).

- **A page of its own:** `index.html` is static HTML with no front matter, so Jekyll copies it as it is. It has its own
  nav and footer, and none of the shared header, footer, QOL box, Appearance switch, backdrop or heavy scroll; light
  only. Its styles are inline, and a few lines of script at its end switch the Campaign and Runner tabs in the macOS
  window.
- **Made from the canvas:** `index.html` and `img/landing/` are converted from the canvas's `project/Main.dc.html`
  (assets copied and sized, the code rows written out, the tabs made plain JavaScript, the links filled in). Small
  edits can go straight into `index.html`; it's readable.
- **Brand:** Roboto Mono 300 and 500 through the site's own Google Fonts request, the kit's six-line mark in the nav
  and the footer, "© 2026 corantic". Its palette is the canvas's, and the slate gradient (#324A57, #456377, #25211F,
  #C2D7E2, #A3B2B5, #6B8EA3) is behind the demo and the closing card.
- **Dark, all black** (Dec 14, 2026; Ryan: "flip the colors too like just have it default at dark mode on the landing
  page", "Dark only", then "make the background the entire thing dark mode the entire thing black"): the page,
  header to footer, is #000000, with no light/dark switch (until then it was light, #EEF2F4 with #25211F ink). Cards
  and panels are #0A0A0A with a 1px white hairline at 10%, rows and inner areas #121212, chips #1A1A1A; words are
  #F5F5F5, secondary words #A3B2B5, and the main buttons, step numbers and line numbers are white with black text.
  The results' bars are white (wrong plate), #6E7B81 (stopped), #8FB0C3 (caught) and #2E3438 (no effect). The logos
  are drawn white with a CSS filter (`.works img`, the Flex card, and the one-color agent marks, `.tile[data-mono]`);
  the colored marks (Claude, Claude Code, Codex, Gemini CLI, Kiro, Amp) keep their colors, and the Any MCP client tile
  is the one white tile. The terminals are neutral grey, the CNC card stays light blue (the fault being shown), and
  the two gradient stages keep their colors. `theme-color` is black and `color-scheme` dark.
- **Links:** Request access and Request the full report open an email to ryan@corantic.com with a subject; Open the
  console goes to app.corantic.com; the footer has Contact, Terms of Service and Privacy Policy.
- **Phones:** under 641px the nav's section links hide, the buttons share their row, the instrument rows stack and the
  code window's text drops to 11px. Since Dec 14 (Ryan: "optimize the phone version ... it looks like its hella
  oversized", then "its still a bit big ... scale everything down a bit like the text") everything is two sizes down
  on phones only: body text 14px (was 15), the headline 27px (34), section titles 21px (28), card titles 16px (20),
  the result numbers 38px (56), every inline 12 to 19px size one step smaller; sections start 48px apart (88) and
  cards pad 18px (28); buttons stay at least 44px tall; the fault chips 12px, two to a line; the agents' logos four
  to a row in 72px tiles (16 tiles, four even rows; were three to a row at 104px); the fault types, the footer and
  the Works with logos smaller. The page is 7721px tall on a 390px phone (was 9680). Hooks: the
  `@media (max-width:640px)` block at the end of the canvas's style, with classes such as `.step`, `.bleed`,
  `.stat`, `.fault` and `.sec`, and `[style*="font-size: 15px"]`-style rules for the inline sizes; nothing changes
  above 640px (screenshots at 1440, 1024 and 700px match the old build pixel for pixel).
- **Footer** (Dec 13; Ryan: "fix the bottom bar for the phone version too look a bit better", then "the computer
  version too", after Arga Labs' footer): the logo and the tagline, then Product, Developers, Company and Legal, each
  a Medium heading over its links in Light; a thin rule, then "© 2026 corantic" and app.corantic.com (a link now). On
  a phone the groups sit two by two under the logo, every link a 40px row, the last row stacked; from 641px the logo
  is on the left with the groups two by two beside it; from 1024px the groups are one row of four. Developers links
  out to the docs: Docs (docs.corantic.com), MCP endpoint (its API page) and Integrations (integrations.corantic.com).
  Since Dec 14 (Ryan: "not make the bottom thing round. Keep it square with no margins") it is a square band the
  page's full width, down to the bottom edge; its content keeps the old inset, in line with the sections above.
- **Wordmark** (Dec 14; Ryan: "dont bold the corantic logo text"): "corantic" in the header and the footer is Roboto
  Mono Light (300), as the logo kit and every other page set it.
- **Link preview:** `img/home/og-logo.jpg` (1200 x 630) since Dec 24 (Ryan: "just the logo and corantic, the regular
  thing"): the header's logo and name on the ocean, inside the middle square that some apps crop to. It was a picture of
  the hero (`og.jpg`, kept for previews apps have saved). `_tools/brand/make-link-card.py` draws it. Since Dec 16 every
  other page shares the card too, and their footer line is the home page's ("Fault testing for AI lab agents. ..."); the old post-training
  card (`og-image.png`) is gone.
- **Logos:** Opentrons and the Opentrons Flex from Opentrons' GitHub, the agents' marks from `@lobehub/icons-static-svg`
  and `simple-icons`, Python, GitHub and AWS from Ryan; each is its maker's trademark.
- **Left in the repo:** the old home page's `home.css` and `home.js` and its recordings (`img/notebook-run*`), which no
  page uses now. Its inquiry form went with it: inquiries are email.
- **Tests:** `_tests/home.test.js` is the new page's: its links and anchors, the tabs, the results, the images, the
  demo video and its button, the sitemap, and no sideways scroll or small buttons from 375 to 1440px. The tests of the shared header, footer, backdrop, heavy scroll,
  QOL box and share card open the other pages instead of `/`.

## The vision page (Dec 18, 2026)

`/vision/`: corantic vision, the glass cell, fault testing for robot vision on glass (a simulated bus-shelter panel with
the cameras, lidars and brush a cleaning robot carries). Ryan asked to ship it as a public page on corantic.com with
the simulator next to real reference photos, the good results and the bad ones ("go online and actually find reference
pictures to test it on ... show me the good results and the bad ones").

- **Real photos only** (Ryan, later on Dec 18: "use real world examples, don't use your rendered stuff ... remove
  these ones and keep more like actual images"): no renders anywhere on the page. The sim's side of each effect is
  the number measured on corantic-vision 0.4.0.
- **Sections:** the hero (four real photos of what glass does to a camera), Why glass, the photo test (4 effects that
  match, 4 fixed in 0.3.0, 4 fixed in 0.4.0, 1 still wrong, and the photo credits), the sensors as a text list (12
  cameras, the 6 lidars in a line), the two inspection agents' campaign results (46 runs each, 0.4.0, in the
  photographed streets, with one finding) and the closing panel.
- **Navigation** (Ryan, Dec 18: "a new tab bar for like the actual home landing page and then have a left sidebar and
  like make it move while youre scrolling down"): the home page's top bar, phone menu and footer have a **Vision** tab
  to `/vision/`; the vision page's top bar carries the site's tabs (Lab agents, Vision as the current page, Docs). Below
  the hero a sticky **left sidebar** ("On this page") lists every section and group with what each holds; as you
  scroll, the section on screen is marked, an orange marker glides to it and the rail beside the list fills with how
  far down you are. Under 1024px it becomes a one-row bar of sections under the header that scrolls the current one
  into view. Without script it is a plain list of links; with reduced motion the marker jumps instead of gliding.
  Following Hallmark's floor (checked by hand: auto mode blocked running its downloaded lint script): no eyebrow
  chips over the section heads (the sidebar names them), no middle-dot meta strings in captions or numbers, motion on
  `transform` and `opacity` only.
- **Look:** the home page's, copied into the page: its `<style>` blocks, logo, nav, footer and fonts (the font test
  lets `vision/index.html` ask for the home page's families), then the page's own styles after a
  `/* corantic vision page */` comment. Light first with the moon button, remembered in `corantic-mode` like the home
  page. Its own small script (mode and phone menu), no canvas runtime.
- **Static:** front matter (`layout: null`) only so that Jekyll lists it in the sitemap; Jekyll passes the HTML through
  as written. Edit `vision/index.html` directly.
- **Pictures** (`img/vision/`, WebP): 15 openly licensed photos from Wikimedia Commons (`real-NN`, resized and
  otherwise unchanged). Each is credited under it (author, licence, Commons page) and in the credits list; CC BY and
  CC BY-SA need that attribution kept with them.
- **Numbers:** every figure on the page is a measured one from corantic-vision's `docs/reference-test.md` and its
  0.4.0 campaigns. No customer is named on the page.
- **Tests:** `_tests/vision.test.js`: the hero and its links, every link and anchor, every picture a real photo that
  loads with its size and alt text (and no renders left in `img/vision/`), the 15 credits, the four groups and the
  measured numbers, the sidebar (its sections and counts, sticking at 92px, the marked section, marker and rail moving
  down the page, a click landing below the header), the phone section bar, reduced motion, the mode switch, no
  sideways scroll or small buttons from 375 to 1440px, the phone menu with the site's tabs, the sitemap.
  `_tests/home.test.js` checks the home page's Vision tab.

## Quick start

```sh
gem install 'jekyll:3.10.0' kramdown-parser-gfm webrick   # once
npm install && npx playwright install chromium            # once, for the tests

npm run serve    # http://localhost:4000, rebuilds on save
npm test         # backend + page tests
```

Pushing to `main` deploys (GitHub Pages, about a minute). CI runs `npm test` on every push and pull request.

## Where things are

| Path | What it is |
| --- | --- |
| `_layouts/default.html` | The page shell every page uses: `<head>`, header, page content, footer |
| `_includes/head.html` | Everything in `<head>`: meta and link-preview tags, the theme script, fonts, CSS and JS |
| `_includes/header.html`, `footer.html`, `logo.html` | The shared header (the sections, then Log in, the app's, and Book a demo, the booking page), footer (with the QOL suggestions box at its bottom) and logo |
| `_layouts/blog.html`, `post.html` | Blog wrapper and a single post |
| `index.html` + `img/landing/` | Home page (since Dec 13, 2026): the lab-agent landing page, static, its styles inline (see above) |
| `vision/index.html` + `img/vision/` | The vision page (Dec 18, 2026): the glass cell next to real photos, in the home page's look (see above) |
| `home.css` + `home.js` | The old home page's styles and script (hero, recording, specs, inquiry form), unused since Dec 13, 2026 |
| `tools/index.html` + `tools.css` + `tools.js` | Tools page: every Studio tool, what it takes and gives, and its recording |
| `_data/tools.yml` | The tools on the Tools page, in the Studio's groups and order (edit copy here, not in the HTML) |
| `datasets/index.html` + `datasets.css` + `datasets.js` | Datasets page: the app's 100 ready-made datasets by topic, search and the topic filter, and each set's preview (three rows with their credits, its source and license) |
| `openai-fine-tuning/` (`index.html`, `migrate.css`, `migrate.js`) | The OpenAI migration page: OpenAI's fine-tuning dates, a converter that turns an OpenAI fine-tuning file (JSONL) into the Studio's question,answer CSV in the browser (nothing is uploaded), and the steps to train it. The Studio's limits in `migrate.js` are the app's (`studio/projects.py`) |
| `asteria/` (`index.html`, `asteria.css`, `asteria.js`) | Heura Asteria's page and waitlist, linked from the header. With an account (first in line): sign up or log in, back to the app's Asteria waitlist (`/studio#/asteria`). Without one: the form, posted to the Apps Script as a join (Came from `/asteria/`; the GPU answer and what they'd train in What they will specialize, after "Asteria waitlist") |
| `sitemap.xml`, `robots.txt` | Every page and post for search engines (Jekyll lists them, and the sitemap adds the home page, a static file; the old waitlist page is left out) |
| `_data/datasets.json` | The sets on the Datasets page, made from the app's library by `_tools/make-datasets.py` (don't edit by hand) |
| `_data/datasets_page.yml` | The Datasets page's featured row and each topic's icon |
| `recording.js` | Plays a screen recording while it's on screen, in the files for the current appearance (Tools) |
| `privacy/`, `terms/` + `legal.css` | Privacy Policy and Terms of Service |
| `waitlist/` | The old waitlist page (kept for old links) |
| `blog/index.html`, `_posts/`, `blog.css` | Blog list and posts (Markdown) |
| `site.css`, `site.js` | Shared by every page: color tokens, base styles, header, footer, the Appearance switch, the canvas in the side margins and the sheet under the column (screens 1360px and wider) |
| `form.js` | Shared form logic for every form: the inquiry form, the waitlists and the footer's QOL suggestions (validation, posting, error and success messages). Loaded on every page, from `_includes/head.html` |
| `qol.js` | The footer's QOL suggestions box, on every page: its form (through `form.js`) and the suggestion growing as it's typed |
| `_backend/` | The Apps Script behind the forms: `core.js` (logic, tested in Node) and `Code.gs` (Google wiring) |
| `_tests/` | Playwright page tests (run against the Jekyll build) |
| `_tools/` | Python scripts that make the screen recordings, the logo/icon files and the Datasets page's data |
| `img/`, `reports/` | Images, recordings, report PDFs |
| `_config.yml` | Site config, including `app_url` (the app, where Log in and Start training go), `demo_url` (the Cal.com booking page behind every Book a demo) and `form_endpoint` (the Apps Script URL) |

Folders starting with `_` are never published.

## Common changes

- **A page's title, description or link preview:** the front matter at the top of the page (`title`,
  `description`, and optionally `og_title` / `og_description`). `_includes/head.html` lists every option.
- **Header, footer or logo:** edit the file in `_includes/` once. Every page but the home page picks it up (the home
  page has its own nav and footer, in `index.html`).
- **A new page:** create `something/index.html` with front matter (`layout: default`, `title`, `description`, and
  `css:` / `js:` for any page-specific files), then write the page's `<main>…</main>`.
- **A tool on the Tools page:** edit `_data/tools.yml`. A new tool also needs its recording (`clip:`, see below).
- **The Datasets page's sets:** they're the app's library (`studio/dataset_library/` in pooo000/heurastudios-app). After it
  changes, run `python3 _tools/make-datasets.py <app checkout>` on a checkout of the app's `live` and commit
  `_data/datasets.json`. The tool stops, saying why, when a set's samples, credits, licenses or topics don't fit the page
  (a new topic needs an icon in `_data/datasets_page.yml` first). The featured row is `featured:` there. The page shows
  each set's preview only: downloads stay in the app, behind log-in.
- **The forms' endpoint:** `form_endpoint` in `_config.yml`.
- **Colors:** tokens at the top of `site.css`. Every color has a light, dark and high-contrast value. The site is
  black and white only.

## Forms and the sheet

Sign-up is open to anyone (since Nov 18, 2026): Log in (the header) and Start training (the hero and the footer; it was
Sign up until Nov 26) go to the app (`app_url`). Book a demo (the header and the hero, since Nov 26) opens the "Heura
Studios demo" event on Ryan's Cal.com (`demo_url`; a Google Calendar booking page until Nov 27): 30 minutes on Google
Meet. (The old home page's form was for inquiries; it went with that page on Dec 13, 2026.) Every page's footer
ends with **QOL suggestions** (Nov 27): a suggestion and, if they like, an email, sent to contact@heurastudios.com.

Every form posts to one Apps Script web app (`form_endpoint`). The old home page's inquiry form sent `kind=inquiry`
(name, email, company, role, message); the footer's QOL suggestions box sends `kind=suggestion` (suggestion, email if
given, and the page it was sent from); the waitlist page sends an email and a company. With JS, `form.js` posts with
`js=1` and shows the JSON result in place. Without JS, the browser posts the form and the script answers with a plain
page.

The sheet ("Heura waitlist") and its bound Apps Script project of the same name are in ryan@heurastudios.com's
Google Drive, since Nov 8, 2026; they run as that account. Every inquiry is emailed to ryan@corantic.com (since
Dec 16, 2026; the deployed script keeps ryan@heurastudios.com until it is redeployed), william@, tsun@ and
ethan@heurastudios.com (`FOUNDERS` in `_backend/core.js`), with the person who asked as the reply-to, however many
times the same email writes; so is each new request for access from the old form (`kind=request`, still taken). Every
QOL suggestion is emailed to contact@heurastudios.com (`CONTACT` in `_backend/core.js`), its subject the suggestion's
first line, with the person's email as the reply-to when they gave one. A waitlist join, a bot and a refused or
turned-away post send no email.

Inquiries go on the sheet's **Inquiries** tab, one row each: Sent at, Email, Name, Company, Role, Question, Came from
(`setup()` makes the tab; the first inquiry makes it too if setup hasn't run). Suggestions go on its **Suggestions**
tab, the same way: Sent at, Suggestion, Email, Page. The first tab keeps one row per email
for the waitlist and the old requests for access: Joined at, Email, Company, Came from, Name, Role, What they will
specialize. Signing up again doesn't add a row. "Came from" is the page's utm query, the page on this site that linked
them, or the other website that did. A visit to the `/exec` address answers `{"ok":true,"service":"Heura waitlist",
"inquiries":true,"suggestions":true}` once the version that takes suggestions is deployed.

Spam protection: a hidden honeypot field, a limit of 60 new rows a minute, and a leading `'` on any cell that would
start a spreadsheet formula.

**Deploying a backend change:** paste `core.js` (as a script file named `core`) and `Code.gs` into the Apps Script
project. Run `setup()` once (it adds any missing header cell, and the Inquiries and Suggestions tabs), then Deploy >
Manage deployments > Edit > Version: New version. The `/exec` URL stays the same.

## Writing a blog post

1. On GitHub, open `_posts` and choose **Add file > Create new file**.
2. Name it `YYYY-MM-DD-short-name.md` (lowercase, dashes). It will be at heurastudios.com/blog/short-name/.
3. Start with these lines. Leave out `report` if there's no PDF. Then write the post in Markdown below them.

   ```
   ---
   title: "What we learned from Arche 0.22"
   description: "One or two sentences. The blog list, search results and link previews show it."
   author: Ryan
   report: /reports/heura-eval-005.pdf
   ---
   ```

4. **Commit changes.** The site updates in about a minute.
5. For a report, upload the PDF to `reports/` with the name from the `report` line. For a picture, upload it to
   `img/blog/` and use `![What the picture shows](/img/blog/name.png)`.

If the front matter is broken (a missing `---`, or a title containing a colon but no quotes), GitHub emails the
error and the site keeps its last good version. Fix the file and commit again.

## Media and icons

- **The home page's demo** (`img/landing/demo*`, Dec 13, 2026; filmed again at 2.7x on Dec 14): filmed from the
  hosted console with `_tools/demo-video/`. `capture.py` opens a lab from an invite code (`CORANTIC_INVITE=...
  python3 capture.py /tmp/corantic-demo 2.7`; the codes are on poospc, never in this repo, and the script writes no
  code or lab link to disk), loads the cobot scenario without its faults, and drives Chromium at 1280 x 800 (at the
  scale given, 2 if none; Timeline layout, motion off, the agent link hidden) while `labclient.py`, a stand-in for the
  runner, runs `machine_tending.py` over HTTP, tagging each call with the line that sent it (`x-corantic-line`,
  `x-corantic-via`) and posting the script to the console (`/script`). It keeps a JPEG per state, after every call and
  click, with the cursor's moves and clicks, and stops before keeping a picture if either lab link's token shows on
  screen outside the hidden agent link. `render.py /tmp/corantic-demo --width=3456 --crf=20` draws the cursor
  (`cursor.py`, cairo) and its click rings over them at 3456 x 2160 (`demo-2160p.mp4`, H.264 High 5.1), and
  `render.py /tmp/corantic-demo` at 1920 x 1200 (`demo.mp4`, CRF 23), both 30 fps, the cursor the same size on
  screen; `render.py ... peek` draws a few full-size frames to look at first. Then
  `ffmpeg -i demo.mp4 -c:v libvpx-vp9 -row-mt 1 -cpu-used 5 -crf 36 -b:v 0 -an demo.webm`, and the poster is the
  frame at 14 s, 2400 x 1500, JPEG quality 85. Re-recording runs the scenario twice in that lab; reset the lab after
  (the console's `/reset`) to leave it as it was.
- **Screen recording** (`img/notebook-run*`): a sample model written in its notebook's script.md, then Train v1 and
  its first run, in the real Studio, signed in as William Wu, in desktop and phone sizes, light and dark, as `.mp4`
  (H.264, for iPhones) and `.webm`, each with a `.webp` poster. 60 frames a second, at the screen's density: 2880 x
  1800 on a computer (the page at 1280 x 800), 1170 x 1800 on a phone (390 x 600). Frames that big come slower than
  that here, so the tool plays the scene slowed down (5x on a computer, 3x on a phone) and speeds the frames' times
  back up. The pointer is the tool's own, an iris arrowhead that glides and sends out a ring on a click (a fingertip
  on a phone). To re-record: `python3 _tools/record-notebook.py <app checkout> img` with `--dark`, `--phone` and
  `--phone --dark` (about 5 minutes each). Needs ffmpeg and Playwright for Python. The Studio runs with stand-ins for
  Heura Arche (it answers as its brief says) and its trainer (seconds a run, and a LoRA a real one's size); the
  caption says they're simulated. Last recorded Nov 18, 2026, from the app's `live` (48e2b71): Rosé Pine Dawn in
  light, Rosé Pine in dark. On Dec 2 the app bar's logo and name were redrawn as the Shear mark and "corantic", and
  "Heura Arche" as "Arche", frame by frame; re-recording would bring back what the real app shows. The old home page
  played the dark ones (Rosé Pine) in light and dark alike; no page plays them since Dec 13, 2026.
- **Tool recordings** (`img/tools/<clip>*`): one short clip per tool on the Tools page (since Dec 2, 2026 the
  notebook's tools, from script.md to Pruning), light and dark (`<clip>-dark.*`): `.mp4` (H.264), `.webm` (VP9) and
  the first frame (`.webp`). Each is a 4:3 piece of the real Studio (the page at 1280 x 800, drawn at 2x) at full size.
  Made with `_tools/record-tools-notebook.py`, which runs the app with the docs site's harness
  (heurastudios-docs `scripts/screens`: stand-ins for the trainer and the model, Fernbrook's demo notebooks) and plays
  one scene a tool, slowed down and sped back up like the home page's recording; its docstring says how. The clips of
  Dec 2 were recorded from the app's `pruning-dec1` (live c17bf63 plus Pruning) in a scratch copy with the new name on
  screen (the Shear mark, "Arche" for "Heura Arche"); Pruning's small model is the stand-in's, as the page's small
  print says the runs are simulated. The old pipeline Studio's tools (Grounding to Playground, Oct 29) were made with
  `_tools/record-tools.py`; their clips are in the history.
- **The backdrop and the islands:** on a computer (1024px and wider) the mountains photograph is the background of
  every page but the home page and stays still while the page scrolls (`body::before` in `site.css`, fixed); each
  section is an island on it. The home page has none.
- **Pipeline wires** (`_includes/wires.html`): decoration that makes a box a node on a pipeline, wires running in
  from the screen's left edge and out past its right edge, beside each legal page's title (from 1100px, `legal.css`).
- **Logo and icons** (`favicon.*`, `icon-512.png`, `apple-touch-icon.png`): the logo kit's Shear mark
  (`_tools/brand/`: the full mark, the six-line cut for 24 to 63 px, the four-line cut for 16 to 23 px). Run
  `python3 _tools/brand/make-icons.py` to draw the icons again (the same script as the docs', so they match). The header
  and the footer draw the six-line cut inline (`_includes/logo.html`); `_tests/logo.test.js` checks it's the kit's.
  Every page's link-preview card is the logo and the name on the ocean, `img/home/og-logo.jpg`.
