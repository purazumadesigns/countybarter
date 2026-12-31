# Start County Barter in your county

This guide is for a local organizer and for a Grok Bot helping that organizer. County Barter is a free county board for sharing and bartering. No ads. No fees. Neighbors trade goods, skills, and help.

Each county runs its own copy. Linking counties together (federation) is a planned future step. Until then, your copy stands on its own.

## 1. Fork the project

1. Start from the public `countybarter` repository when it is published.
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

## 4. Optional: password-reset email

Password reset works without email if the organizer uses **Help a neighbor sign in** to make a one-time link.

To let people request a reset email themselves:

1. Create a Resend account and add your sending domain.
2. Add the DNS records Resend shows, and wait until the domain is verified.
3. Add `RESEND_API_KEY` in the app's secrets. The key starts with `re_`.
4. Set `EMAIL_FROM` to an address on that verified domain.
5. Republish if the host needs a new publish to pick up the settings, then try Forgot password with the organizer's own email.

Until the key is set, Forgot password tells people to ask the organizer.

## 5. Moderation tips

- Read reports. The app saves them; it does not decide them for you.
- Remove listings that are illegal, unsafe, or not a real offer.
- Ask people to meet in public. Keep the safe-meeting note current.
- Do not ask neighbors for money, card numbers, or passwords.
- The organizer can look up a member and make a one-time reset link. The organizer never sees or sets anyone's password.
- Sample listings can be removed from the Me page when real posts are up.
- Keep the Organizer badge on the organizer account only. Do not share that sign-in.

## 6. List your county later

A shared directory of county copies is planned, but it is not built yet. When it exists, a listing will likely need:

- County and state
- Public site URL
- Organizer contact that you are willing to publish
- Whether the board is open to new members

Linking counties together (federation) is a planned future step. Do not promise neighbors that they can already browse another county's separate copy from your site. Inside one copy, people can already browse nearby counties on that same board.

## For a Grok Bot

1. Fork or copy the repo.
2. Create `config/county.json` from `config/county.example.json` and fill in the organizer's real county settings.
3. Keep secrets, `.env` files, `config/county.json`, `.pglite/`, and any member data out of git.
4. Deploy on Grok Build with the database enabled.
5. Set the same config as environment values on the published app.
6. Add `RESEND_API_KEY` only if the organizer wants reset emails.
7. Check the live pages, then confirm the existing organizer account still shows the Organizer badge.
8. Leave federation and the shared directory as future work.
