# Start County Barter in your county

This guide is for a local organizer and for a Grok Bot helping that organizer. County Barter is a free county board for sharing and bartering. No ads. No fees. Neighbors trade goods, skills, and help.

Each county runs its own copy. Linking counties together (federation) is a planned future step. Until then, your copy stands on its own.

## Independent by design

Each county's County Barter site is independent and run by its own local organizer, who moderates it and cares for their own community. No single person or company controls the network, including the founder. Sites are linked only through the County Barter sites directory. They do not share data. That keeps County Barter local, decentralized, organic, and free.

## 1. Fork the project

1. Start from the official code at [github.com/purazumadesigns/countybarter](https://github.com/purazumadesigns/countybarter).
2. Fork or copy it into the organizer's own account.
3. Keep the AGPL-3.0 license. If you change the code and run it as a public site, people who use that site must be able to get the source.

## 2. Set your county's config

Copy the example and edit it:

```bash
cp config/county.example.json config/county.json
```

`config/county.json` stays on your machine or host. Do not commit it if it contains a personal phone number or email you do not want in the public repo. You can also set the same values as environment variables. Environment variables override the file.

Fill in:

| Setting | Environment variable | What to put |
| --- | --- | --- |
| Brand name | `APP_NAME` | Usually `County Barter` |
| Tagline | `APP_TAGLINE` | Short line under the name |
| Short name | `APP_SHORT_NAME` | Short label, such as `Barter` |
| Public site URL | `APP_PUBLIC_URL` | The address people will open, no trailing slash |
| From address | `EMAIL_FROM` | Optional. Example: `County Barter <hello@example.com>` |
| Organizer email | `ORGANIZER_EMAIL` | Optional. The Organizer badge stays on the account already marked organizer. A new signup does not receive it just by using this email |
| Organizer name | `ORGANIZER_NAME` | The name neighbors should see |
| Organizer phone | `ORGANIZER_PHONE` | A number the organizer is willing to publish |
| Home state | `HOME_STATE` | Two-letter state, such as `WA` |
| Home state name | `HOME_STATE_NAME` | Full state name |
| Home county FIPS | `HOME_COUNTY_FIPS` | The Census county code for your county |
| Home county name | `HOME_COUNTY_NAME` | County name shown to guests |
| Safe meeting spot | `SAFE_MEETING_SPOT` | A public place in your county |
| About intro | `ABOUT_INTRO` | Who you are and why you started the board |
| About contact | `ABOUT_CONTACT` | How neighbors can reach you. Include the phone number exactly as `ORGANIZER_PHONE` if you want it to be a tap-to-call link |
| About meeting | `ABOUT_MEETING` | Your safe-meeting note |
| About signoff | `ABOUT_SIGNOFF` | The name at the bottom of the About page |

Also edit the sample listings in `config/county.json` so the examples sound like your county. Sample posts are marked Sample and are not real offers.

If you rename the app, also update `public/manifest.webmanifest` and the logo files in `public/`.

The home county FIPS code must be a real Census code. The example file uses `00000` as a placeholder and will not match a real county until you replace it.

## 3. Deploy on Grok Build

1. Put the project in a repository Grok Build can publish.
2. Publish the web app. County Barter stores accounts and listings in its own database, so the published copy needs that database.
3. Set the config values from the table above as the app's environment settings. Do not put a Resend key or any password in the repository.
4. Open the published site and check the landing page, About page, and guest browse. They should show your county, not the example placeholders.
5. Confirm the existing organizer account still shows the Organizer badge. A new signup should not receive it.

## 4. Help a neighbor sign in

The recommended default for a county site is organizer-assisted password reset. When a neighbor forgets a password, they ask the organizer. The organizer opens **Help a neighbor sign in**, finds that neighbor, and makes a one-time reset link. The link works once and expires in 1 hour. The organizer never sees or sets the neighbor's password.

This keeps each organizer personally in touch with their members and in control of who gets back into an account.

Email reset through Resend is optional, for sites that grow large enough that the organizer cannot answer every reset request. Until that is set up, Forgot password tells people to ask the organizer.

To add optional reset email later:

1. Create a Resend account and add your sending domain.
2. Add the DNS records Resend shows, and wait until the domain is verified.
3. Add `RESEND_API_KEY` in the app's secrets. The key starts with `re_`.
4. Set `EMAIL_FROM` to an address on that verified domain.
5. Republish if the host needs a new publish to pick up the settings, then try Forgot password with the organizer's own email.

## 5. Screen new posts

Every new listing, and every edit, is checked before it is public. Posts that look like ordinary neighbor sharing or bartering go up normally. Posts that look like spam, ads, or scams are held as pending review and are not shown on the board. The poster sees a friendly note that the local organizer will take a quick look.

The built-in rules need no key and cost nothing. They look for web links, phone numbers, or emails from members who have not completed a trade yet; sales language such as “call now” or “free quote”; excessive capitals, emoji, or repeated characters; duplicate posts; and a burst of posts from one account. Brand-new accounts can post a couple of listings a day.

An optional AI check can also read the title and description. Set `AI_SCREENING_API_KEY` only if you want that extra check. You can also set `AI_SCREENING_BASE_URL` and `AI_SCREENING_MODEL`. The defaults use an OpenAI-compatible chat endpoint at `https://api.x.ai/v1` and a current small Grok model. If the key is missing, or the check fails or times out, the site uses the built-in rules only and still accepts posts.

On the organizer Me page, open the review queue to approve or reject held posts. A reject can include a short note for the poster. Approving a post can also mark that member trusted, so later posts skip the link and phone checks. The optional AI check still runs if it is enabled.

Neighbors can optionally share a phone number that only the local organizer sees, for a welcome call. After that call, the organizer can mark the member **Called and verified**. Verified neighbors show a small checkmark on their listings and profile, and they are trusted for screening the same way an approved post trusts them. The organizer tools also list members who are not verified yet.

## 6. Moderation tips

- Read reports. The app saves them; it does not decide them for you.
- Remove listings that are illegal, unsafe, or not a real offer.
- Ask people to meet in public. Keep the safe-meeting note current.
- Do not ask neighbors for money, card numbers, or passwords.
- The organizer can look up a member and make a one-time reset link. The organizer never sees or sets anyone's password.
- Sample listings can be removed from the Me page when real posts are up.
- Keep the Organizer badge on the organizer account only. Do not share that sign-in.
- A member phone number is only for the organizer. Do not show it on listings, profiles, or messages.

## 7. Get listed in the directory

When your site is live, ask to be added to the County Barter sites directory. Open an issue or a pull request on [github.com/purazumadesigns/countybarter](https://github.com/purazumadesigns/countybarter). Include the state, county, and public site URL. Do not put a personal email in the directory.

Sites are listed when they run the official County Barter code, any official version as long as it is reasonably current, and are run by a local organizer. Heavily modified copies are welcome to exist, but they are not listed as part of the County Barter network. See [GOVERNANCE.md](GOVERNANCE.md).

The directory only links to independent county sites. It does not share listings, accounts, or messages between counties.

Linking counties together (federation) is a planned future step. Do not promise neighbors that they can already browse another county's separate copy from your site. Inside one copy, people can already browse nearby counties on that same board.

## For a Grok Bot

1. Fork or copy the repo.
2. Create `config/county.json` from `config/county.example.json` and fill in the organizer's real county settings.
3. Keep secrets, `.env` files, `config/county.json`, `.pglite/`, and any member data out of git.
4. Deploy on Grok Build with the database enabled.
5. Set the same config as environment values on the published app.
6. Leave Resend unset unless the site grows large. The default is **Help a neighbor sign in**.
7. Leave `AI_SCREENING_API_KEY` unset unless the organizer wants the optional AI check. Built-in screening works without it.
8. Check the live pages, then confirm the existing organizer account still shows the Organizer badge.
9. When the site is live, get listed in the directory by opening an issue or pull request on the GitHub repo.
10. Leave federation as future work.
