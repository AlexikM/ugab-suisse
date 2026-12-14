# Showing the committee the site, before any of it exists

*For the webmaster. Fifteen minutes, once. Nothing here is the launch.*

The committee cannot be shown the site today, and the reason is not the site.
[`infrastructure-setup.md`](infrastructure-setup.md) is twelve steps, and the
first is **AGBU headquarters agreeing a domain name** — a decision nobody has
asked for yet. Hosting, HTTPS, mailboxes, mail authentication, the deploy key
and the removal of the base prefix all hang off it.

None of that is needed to publish what the repository already builds. A project
site on GitHub Pages is served from `/ugab-suisse/`, which is the base prefix
`astro.config.mjs` already sets — so there is nothing to reconfigure, and there
is nothing to migrate later either. When Infomaniak opens, this is deleted.

## What you are agreeing to

**The address is public.** Not indexed is not the same as not reachable. Every
page asks not to be indexed and `robots.txt` disallows everything, but anyone
holding the address can read the site — and the preview is built with
`UGAB_SHOW_DRAFTS`, so it shows announcements the committee has not published.
Send the address to the committee; do not put it anywhere a stranger will find
it.

Three things are true on the preview that are not true of the finished site,
and they are worth saying to the committee out loud rather than letting them be
found:

- **The message form is drawn, and it cannot send.** The public site shows a
  paragraph saying a form comes later; the preview draws the real one, because
  its labels are what the committee is being asked to approve. The fields work
  and the send button does not. Somebody who writes a message into it and
  presses the button has not been in touch with anybody.
- **The legal notices name Infomaniak as the host.** On Pages that sentence is
  false. It is [`pre-launch-checklist.md`](pre-launch-checklist.md) C4 and it
  clears itself the day the site is served from Infomaniak.
- **The announcements are examples.** The preview is built from the Markdown
  fiches in `src/content/`, not from what the Comité has written in the Studio.
  See below.

## The fifteen minutes

Four steps, in this order.

### 1. Make Pages available — 5 min

Pages needs to be able to publish. Either:

- **the repository is public** — `Settings → General → Danger Zone → Change
  visibility`. Free, immediate, and it means the brief and the issues are public
  too. That is a decision about the repository, not about the preview, and it
  touches issue #44; or
- **the account has a paid plan** (GitHub Pro), and the repository stays
  private. The published site is public either way — private Pages exists only
  on Enterprise Cloud.

### 2. Point Pages at Actions — 2 min

`Settings → Pages → Build and deployment → Source` → **GitHub Actions**.

Nothing else on that screen. No branch, no folder, no custom domain.

### 3. Publish — 5 min

`Actions → Preview → Run workflow`. It runs the full `npm run check` first,
through the same `ci.yml` a pull request runs, and refuses to publish if the
build somehow invited indexing.

The run summary prints the address when it finishes.

### 4. Send the address to the committee — 3 min

`https://<account>.github.io/ugab-suisse/`

## What it shows, and what it does not

**The preview does not read the Studio.** `preview.yml` sets none of the Sanity
variables, so the build takes the content it falls back to when nothing is
configured: the example fiches under `src/content/`, an empty Bureau, and the
approved copy for every site text. What the Comité has typed in the Studio is on
the Infomaniak releases, staging and production, which
[`deploy-pipeline.md`](deploy-pipeline.md) describes.

**There is no editing interface on it.** The Comité edits at
`https://ugab-suisse.sanity.studio`, which Sanity serves
([`editorial/sanity.md`](editorial/sanity.md)). The preview used to carry the
old git-backed editor at `/admin/` and a demonstration of it that saved
nothing; both were removed on 2026-12-14, and a test fails if anything is
published at that address again.

So the preview answers "what does the site look like, and what is it like to
read". To show the Comité what editing is like, invite them to the Studio.

## Taking it down

`Settings → Pages → Unpublish site`, and delete
`.github/workflows/preview.yml`. There is nothing else: no DNS, no certificate,
no credentials, no data.
