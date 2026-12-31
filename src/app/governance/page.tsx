import Link from "next/link";
import { APP_VERSION, OFFICIAL_GOVERNANCE_URL, OFFICIAL_REPO } from "@/lib/version";

export default function GovernancePage() {
  return (
    <main className="page">
      <Link className="back" href="/">
        ← Back
      </Link>
      <h1>Governance</h1>
      <p>
        Official County Barter v{APP_VERSION}. The genuine official code lives at{" "}
        <a href={OFFICIAL_REPO}>github.com/purazumadesigns/countybarter</a>.
      </p>
      <p>
        Anyone may copy and modify it under the AGPL-3.0 license. Anyone running a modified version publicly must share
        their changes.
      </p>
      <h2>Big changes</h2>
      <p>
        New features, and anything touching privacy, safety, moderation, or how member data is handled, are proposed
        openly as a GitHub issue or pull request. A proposal stays open for discussion for at least 14 days. Each county
        organizer listed in the sites directory gets one vote. It passes with a clear majority of votes cast and no
        unresolved safety objection.
      </p>
      <p>Bug fixes and security patches can be merged quickly without a vote, then announced.</p>
      <h2>While the network is small</h2>
      <p>
        While fewer than 3 counties are listed, the founding maintainer stewards the official code and still discusses
        big changes openly. Once 3 or more counties are listed, the organizer vote applies.
      </p>
      <h2>The spirit we keep</h2>
      <p>
        County Barter stays free, open, clean, and simple. No ads. Community first. Decentralized, with no one
        controlling the network.
      </p>
      <p>
        Read the full note in{" "}
        <a href={OFFICIAL_GOVERNANCE_URL}>GOVERNANCE.md</a> on the official GitHub repo.
      </p>
      <p>
        <Link href="/sites">County Barter sites</Link>
      </p>
    </main>
  );
}
