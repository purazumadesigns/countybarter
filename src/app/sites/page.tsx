import Link from "next/link";
import { groupCountySites } from "@/lib/sites";

const GITHUB_REPO = "https://github.com/purazumadesigns/countybarter";

export default function SitesPage() {
  const groups = groupCountySites();
  return (
    <main className="page sites-page">
      <Link className="back" href="/">
        ← Back
      </Link>
      <h1>County Barter sites</h1>
      <p>
        Each county&apos;s County Barter site is independent and run by its own local organizer, who moderates it and
        cares for their own community. No single person or company controls the network, including the founder.
      </p>
      <p>
        Sites are linked only through this directory. They do not share data. That keeps County Barter local,
        decentralized, organic, and free.
      </p>
      <p>
        To get a county listed, open an issue or a pull request on the{" "}
        <a href={GITHUB_REPO}>County Barter GitHub repo</a>.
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
