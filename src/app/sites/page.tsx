import Link from "next/link";
import { groupCountySites } from "@/lib/sites";
import { APP_VERSION, OFFICIAL_GOVERNANCE_URL, OFFICIAL_REPO } from "@/lib/version";

export default function SitesPage() {
  const groups = groupCountySites();
  return (
    <main className="page sites-page">
      <Link className="back" href="/">
        ← Back
      </Link>
      <h1>County Barter sites</h1>
      <p className="site-version">Official County Barter v{APP_VERSION}</p>
      <p>
        Each county&apos;s County Barter site is independent and run by its own local organizer, who moderates it and
        cares for their own community. No single person or company controls the network, including the founder.
      </p>
      <p>
        Sites are linked only through this directory. They do not share data. That keeps County Barter local,
        decentralized, organic, and free.
      </p>
      <p>
        A site is listed when it runs the official County Barter code, any official version as long as it is reasonably
        current, and is run by a local organizer. Heavily modified copies are welcome to exist, but they are not listed
        as part of the County Barter network.
      </p>
      <p>
        To check that a site runs the official code, look for the Official County Barter version line and compare it
        with the version in the{" "}
        <a href={OFFICIAL_REPO}>official GitHub repo</a>.
      </p>
      <p>
        To get a county listed, open an issue or a pull request on the{" "}
        <a href={OFFICIAL_REPO}>County Barter GitHub repo</a>. Read{" "}
        <Link href="/governance">Governance</Link> or{" "}
        <a href={OFFICIAL_GOVERNANCE_URL}>GOVERNANCE.md</a> for how the official code is kept.
      </p>

      {groups.length === 0 ? (
        <p>No county sites are listed yet.</p>
      ) : (
        groups.map((group) => (
          <section className="card" key={`${group.state}-${group.stateName}`}>
            <h2>{group.stateName}</h2>
            <ul className="sites-list">
              {group.sites.map((site) => (
                <li key={`${site.state}-${site.county}`}>
                  <a href={site.url}>{site.county}</a>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </main>
  );
}
