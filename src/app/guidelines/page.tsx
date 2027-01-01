"use client";

import Link from "next/link";
import { useSiteConfig } from "@/components/SiteConfigProvider";
import { useMe } from "@/components/AuthGate";

export default function GuidelinesPage() {
  const { me } = useMe();
  const site = useSiteConfig();
  return (
    <main className={`page${me ? "" : " no-nav"}`}>
      <Link className="back" href={me ? "/" : "/"}>
        ← Back
      </Link>
      <h1>Community guidelines</h1>
      <p>These short rules help {site.appName} stay useful and safe.</p>
      <Link className="btn btn-secondary" href="/about">
        About {site.appName}
      </Link>
      <Link className="btn btn-secondary" href="/mission">
        Mission
      </Link>
      <div className="card">
        <h2>Neighbors sharing and bartering</h2>
        <p>
          {site.appName} is for neighbors sharing and bartering. Ads and business promotion do not belong here. New posts
          may be briefly reviewed by the local organizer.
        </p>
      </div>
      <div className="card">
        <h2>Be honest</h2>
        <p>Describe what you have or want in plain words. Do not promise what you cannot do.</p>
      </div>
      <div className="card">
        <h2>Meet in public places</h2>
        <p>Meet at a public spot, such as a library, store, or community center. Bring a friend if you like. Do not share more personal details than you need to.</p>
        <div className="meeting-note">
          <strong>Safe meeting spot</strong>
          <p>{site.safeMeetingSpot}</p>
        </div>
      </div>
      <div className="card">
        <h2>No illegal items or weapons</h2>
        <p>Do not list illegal items, weapons, or anything that could hurt people or animals.</p>
      </div>
      <div className="card">
        <h2>Be kind</h2>
        <p>Treat neighbors with respect. If something feels wrong, use Report on the listing or profile.</p>
      </div>
      <div className="card">
        <h2>Sample listings</h2>
        <p>Some posts are marked Sample. They are examples so the board does not look empty. They are not real offers.</p>
      </div>
    </main>
  );
}
