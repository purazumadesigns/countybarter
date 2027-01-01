"use client";

import Link from "next/link";
import { useMe } from "@/components/AuthGate";
import { useSiteConfig } from "@/components/SiteConfigProvider";
import { phoneHref } from "@/lib/siteDefaults";
import { OFFICIAL_GOVERNANCE_URL } from "@/lib/version";

function ContactText({ text, phone }: { text: string; phone: string }) {
  const href = phoneHref(phone);
  if (!phone || !href || !text.includes(phone)) return <p>{text}</p>;
  const [before, after] = text.split(phone);
  return (
    <p>
      {before}
      <a href={href}>{phone}</a>
      {after}
    </p>
  );
}

export default function AboutPage() {
  const { me } = useMe();
  const site = useSiteConfig();
  return (
    <main className={`page about-page${me ? "" : " no-nav"}`}>
      <Link className="back" href={me ? "/me" : "/"}>
        ← Back
      </Link>
      <h1>About {site.appName}</h1>
      <p>{site.aboutIntro}</p>
      <p>
        More than bartering. Of course you can trade eggs for firewood or a tool for a tune-up. But this is also a place
        for sharing: giving away extra garden produce, lending a ladder, passing along a good tip, or offering a hand to a
        neighbor who needs it. No money needed, ever.
      </p>
      <p>
        This board is for neighbors sharing and bartering. Ads and business promotion do not belong here. New posts may be
        briefly reviewed by the local organizer.
      </p>
      <ContactText text={site.aboutContact} phone={site.organizerPhone} />
      <p>Our promises to you:</p>
      <ul className="about-promises">
        <li>{site.appName} is free, and it will never ask you for money or card details.</li>
        <li>We never sell your information.</li>
        <li>Look for the Organizer badge. It means a listing or message really comes from me.</li>
      </ul>
      <p>{site.aboutMeeting}</p>
      <p>Thanks for being part of it. Let&apos;s take care of each other.</p>
      <p>
        <strong>{site.aboutSignoff}</strong>
      </p>
      <p>
        <Link href="/mission">Read our mission</Link>
      </p>
      <p>
        <Link href="/sites">County Barter sites</Link>
      </p>
      <p>
        <Link href="/governance">Governance</Link>
        {" · "}
        <a href={OFFICIAL_GOVERNANCE_URL}>GOVERNANCE.md</a>
      </p>
    </main>
  );
}
