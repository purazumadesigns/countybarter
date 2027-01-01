"use client";

import Link from "next/link";
import { useMe } from "@/components/AuthGate";

export default function MissionPage() {
  const { me } = useMe();
  return (
    <main className={`page about-page${me ? "" : " no-nav"}`}>
      <Link className="back" href={me ? "/me" : "/"}>
        ← Back
      </Link>
      <h1>Our Mission</h1>
      <p>
        County Barter exists to help neighbors share what they have and trade for what they need, without money changing
        hands.
      </p>
      <p>
        <strong>Free, always.</strong> No fees, no subscriptions, no ads, and no selling your information. It costs
        nothing to join, and it always will.
      </p>
      <p>
        <strong>Simple on purpose.</strong> One photo per post, plain pages, and nothing to download. If your grandmother
        can&apos;t use it on her phone, we&apos;ve made it too complicated.
      </p>
      <p>
        <strong>Run by neighbors, not a company.</strong> Every county runs its own independent County Barter, with a
        local organizer who knows the people and keeps the board friendly. No central office owns your community.
      </p>
      <p>
        <strong>Open to everyone.</strong> The code is free and open source, so any county can start its own. A shared
        directory connects them, and changes to the official version are decided together by the county organizers.
      </p>
      <p>
        <strong>Built on trust.</strong> Real people, verified by a phone call, meeting face to face at safe places like
        the Grange.
      </p>
      <p>
        We believe a community is richer when we take care of each other. This is just a tool to make that a little
        easier.
      </p>
    </main>
  );
}
