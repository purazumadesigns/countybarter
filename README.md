# County Barter

County Barter is a free, local board for sharing and bartering by county. Neighbors post what they have or want, message each other, and meet in person. There are no ads, no fees, and no checkout.

The spirit is simple: a community is richer when people share what they have. Eggs for firewood, a borrowed tool, extra garden produce, a skill, or a hand for a neighbor all belong here. Money is not part of the trade.

Each county copy is run by a local organizer. People can browse as guests, join with a name and email, and keep the board useful for their own county.

## What people can do

- Join with a name, email, password, state, and county
- Browse, search, and filter Have / Want listings
- Include nearby counties or browse another county
- Post, edit, mark traded, or delete their own listings
- Message the person who posted a listing
- Keep a simple profile and give a thumbs-up after messaging
- Report a listing or neighbor
- Reset a forgotten password, or ask the organizer for a one-time reset link

Sample listings are marked **Sample**. They are examples, not real offers. A signed-in person can remove them from the Me page.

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
