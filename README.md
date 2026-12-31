# County Barter

County Barter is a free, local board for sharing and bartering by county. Neighbors post what they have or want, message each other, and meet in person. There are no ads, no fees, and no checkout.

The spirit is simple: a community is richer when people share what they have. Eggs for firewood, a borrowed tool, extra garden produce, a skill, or a hand for a neighbor all belong here. Money is not part of the trade.

Each county copy is run by a local organizer. People can browse as guests, join with a name and email, and keep the board useful for their own county.

## Independent by design

Each county's County Barter site is independent and run by its own local organizer, who moderates it and cares for their own community. No single person or company controls the network, including the founder. Sites are linked only through the County Barter sites directory. They do not share data. That keeps County Barter local, decentralized, organic, and free.

The official County Barter code lives at [github.com/purazumadesigns/countybarter](https://github.com/purazumadesigns/countybarter). See [GOVERNANCE.md](GOVERNANCE.md) for how the official code is kept, and [CHANGELOG.md](CHANGELOG.md) for each release.

A county is listed in the sites directory when it runs the official code, any official version as long as it is reasonably current, and is run by a local organizer. Heavily modified copies are welcome to exist, but they are not listed as part of the County Barter network. To get a county listed, open an issue or a pull request on the official repo.

The recommended way to help a neighbor who forgot a password is **Help a neighbor sign in**. The organizer makes a one-time reset link and stays personally in touch with members. Email reset through Resend is optional, for sites that grow large.

## What people can do

- Join with a name, email, password, state, and county
- Browse, search, and filter Have / Want listings
- Include nearby counties or browse another county
- Post, edit, mark traded, or delete their own listings
- Message the person who posted a listing
- Keep a simple profile and give a thumbs-up after messaging
- Report a listing or neighbor
- Ask the organizer for a one-time reset link if a password is forgotten

Sample listings are marked **Sample**. They are examples, not real offers. A signed-in person can remove them from the Me page.

New posts are screened for spam, ads, and scams. Suspicious posts wait for the local organizer and are not shown on the board.

## Run a copy

See [START_YOUR_COUNTY.md](START_YOUR_COUNTY.md) for a plain-language guide to launching a copy for another county.

Local development:

```bash
cp config/county.example.json config/county.json
# edit config/county.json for your county
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Local data is stored in `.pglite/`, which is not committed.

Settings can also come from environment variables. See [.env.example](.env.example). Environment variables override `config/county.json`.

## License

County Barter is free software under the [GNU Affero General Public License v3.0](LICENSE). If you run a modified copy as a public site, you must offer the source of that copy to the people who use it.

Linking counties together (federation) is a planned future step. Until then, each county runs its own copy.
