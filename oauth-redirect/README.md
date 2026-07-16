# OAuth redirect page

Home Assistant's `/auth/authorize` step takes a `client_id` that must be a URL. HA
fetches the first 10kB of that URL and looks for `<link rel="redirect_uri" href="...">`
to confirm the app is allowed to receive the auth code at that redirect URI. `index.html`
in this folder is that page — it does nothing else and is never meant to be viewed.

## Deploy (GitHub Pages is enough)

1. Push this repo (or just this folder) to GitHub.
2. Repo → Settings → Pages → deploy from a branch, pointing at this folder (or copy
   `index.html` to a dedicated repo/branch — either works, HA only fetches the URL).
3. Note the resulting URL, e.g. `https://<user>.github.io/<repo>/oauth-redirect/`.

## Wire it into the app

Once the page is live, set it as `HA_OAUTH_CLIENT_ID` in `src/lib/ha/authConfig.ts`
(replacing the `TODO` placeholder). It must exactly match the URL HA will fetch —
trailing slash included if that's what you deployed.

**Remote access note (Part 2 of the flow prompt):** if you'll sign in over a remote
HA URL, that URL must be a domain name — an IP address throws `invalid client id or
redirect url` at the authorize step.
