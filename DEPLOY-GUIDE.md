# Put Qivaro online with GitHub and Cloudflare

The result: your code on GitHub, the site on Cloudflare, and every push publishing an update.
Allow about an hour the first time. Search engines take days or weeks after that.

Dashboard button names change now and then. Look for the closest match.

## Step 0: What you need

- A [GitHub](https://github.com) account and a [Cloudflare](https://dash.cloudflare.com/sign-up) account.
- [Node.js](https://nodejs.org) 22 or newer and [Git](https://git-scm.com/downloads).
- Optional: your own domain.

Check in a terminal:

    node -v
    git --version

## Step 1: Check the project on your computer

Unzip `qivaro.zip`, open a terminal inside the `qivaro` folder (the one with `package.json`) and run:

    npm install
    npm test
    npm run build
    npm run preview

Open `http://localhost:4173`, make a code, download it and scan it with your phone.
Press Ctrl+C to stop.

Then check for known problems in the libraries:

    npm audit
    npm run typecheck

`typecheck` has not yet been run against React's real type definitions, so it may report errors.
They do not stop the build. Read any `npm audit` result before using `npm audit fix`, and do not
use `--force`.

`npm install` creates `package-lock.json`. **Keep it and commit it**, so Cloudflare installs the
same versions you tested.

## Step 2: Upload to GitHub

On github.com choose **New repository**, name it `qivaro`, pick Private or Public, and leave
README, .gitignore and license **unticked**. Private is the safer choice until you pick a license.

In the project folder (replace the name, email and `YOUR-NAME`):

    git config --global user.name "Your Name"
    git config --global user.email "you@example.com"
    git init
    git add .
    git commit -m "Qivaro first release"
    git branch -M main
    git remote add origin https://github.com/YOUR-NAME/qivaro.git
    git push -u origin main

Git asks you to sign in. A GitHub account password does not work here; use the browser sign-in,
or a personal access token. If that is awkward, use
[GitHub Desktop](https://desktop.github.com): **Add local repository**, commit, **Publish repository**.

Check on GitHub: `package.json` and `wrangler.jsonc` are at the top level, and there is no
`node_modules` or `dist` folder. Avoid the web page's drag-and-drop upload, which easily misses
hidden files.

## Step 3: Connect Cloudflare

1. In the Cloudflare dashboard open **Workers & Pages**.
2. **Create application**, then **Import a repository**.
3. Connect GitHub. Allow access to the `qivaro` repository only.
4. Fill in:

| Setting | Value |
|---|---|
| Project name | `qivaro` (must equal `name` in `wrangler.jsonc`) |
| Production branch | `main` |
| Root directory | `/` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

5. **Save and Deploy**, and wait for the build log to finish.

Your address looks like `https://qivaro.YOUR-SUBDOMAIN.workers.dev`. If you need another project
name, change it in `wrangler.jsonc` too, commit and push.

## Step 4: Tell the site its own address

Without this there is no sitemap and no canonical link. Edit `site.config.json`, with no slash
at the end:

    "siteUrl": "https://qivaro.YOUR-SUBDOMAIN.workers.dev",

Publish the change:

    git add site.config.json
    git commit -m "Set site address"
    git push

If you will use your own domain, do step 5 first and put the domain here.

## Step 5: Your own domain (optional, recommended for SEO)

1. Buy a domain, then add it to Cloudflare and switch its nameservers as Cloudflare instructs.
2. Open the `qivaro` Worker, **Settings**, **Domains & Routes**, **Add**, **Custom domain**.
3. Set `siteUrl` to `https://yourdomain.com`, commit and push.
4. Once the domain works, you can turn off the second address by adding
   `"workers_dev": false,` to `wrangler.jsonc`, then commit and push.
5. Pick one of `yourdomain.com` or `www.yourdomain.com` and redirect the other to it with a
   Cloudflare redirect rule.

A domain costs money each year. Choose it early: moving addresses later loses search progress
for a while. Keep **Rocket Loader**, **Email Address Obfuscation** and automatic
**Web Analytics** injection off, because the site's security policy blocks added scripts.

## Step 6: Search engines

### Google

1. Open [Search Console](https://search.google.com/search-console) and **Add property**.
2. Choose **URL prefix** and enter your full address.
3. Under **HTML tag**, copy only the value inside `content="..."`.
4. Paste it into `site.config.json`:

       "googleSiteVerification": "the-value",

5. Commit, push, wait for the deploy, then press **Verify**. Leave the value in place.
6. Open **Sitemaps**, enter `sitemap.xml`, submit.
7. In **URL inspection**, paste your home page and request indexing. Repeat for a few main pages,
   such as `/generator/` and `/qr-code/wifi/`.

Use the HTML tag rather than the HTML file: this host may redirect `.html` addresses, and Google
does not follow redirects for the verification file.

### Bing

In [Bing Webmaster Tools](https://www.bing.com/webmasters) you can import the site from Search
Console. Or add it by hand, put the meta tag value in `bingSiteVerification`, push, verify and
submit the sitemap.

### After that

- Run your address through [PageSpeed Insights](https://pagespeed.web.dev) and
  [Rich Results Test](https://search.google.com/test/rich-results).
- Look at Search Console weekly: which pages are indexed, and which searches show them.
- Earn links honestly: share the tool, list it in relevant directories, write about real uses.
- Improve the pages people already find. Do not add fake reviews or ratings, or many thin pages.

Nobody can promise a ranking. "QR code generator" is very competitive, so narrower searches
such as Wi-Fi or menu QR codes are a more realistic start.

## Step 7: Check before telling users

- [ ] Home, generator and `/qr-code/wifi/` load on a phone and a computer.
- [ ] A made-up address shows "Page not found".
- [ ] `/sitemap.xml` and `/robots.txt` show your real address.
- [ ] Downloaded PNG, SVG and PDF codes scan, including a printed one.
- [ ] Browser console shows no errors.
- [ ] Safari (iPhone), Chrome (Android) and Firefox work.
- [ ] Privacy policy and terms are reviewed and show how to contact you (both are drafts).
- [ ] The name is free of trademark conflicts.

## Updating and undoing

    npm run dev          # try changes locally
    npm test
    npm run build
    git add .
    git commit -m "What changed"
    git push             # Cloudflare builds and publishes

To undo a bad release, roll back to an earlier entry in the Worker's **Deployments** list.
Then fix the code as well (`git revert HEAD`, then `git push`), or the next push brings the
problem back.

Protect both accounts with two-factor authentication. Never commit passwords or API tokens.

## If something fails

| What you see | What to do |
|---|---|
| Build cannot find `package.json` | The files are in a subfolder. Set Root directory to it |
| Deploy mentions a name mismatch | Make the project name and `wrangler.jsonc` `name` the same |
| Build fails at install | Run `npm install` locally, commit `package-lock.json`, push |
| No sitemap | `siteUrl` is empty. See step 4 |
| `git push` rejected | The repository was not empty. Run `git pull --rebase origin main`, then push |
| `remote origin already exists` | `git remote set-url origin https://github.com/YOUR-NAME/qivaro.git` |
| Google verification fails | Check the deploy finished, and the address matches the property exactly |

GitHub Pages is not needed. The workflow in `.github/workflows/pages.yml` runs only if you start
it by hand; you can delete it.
