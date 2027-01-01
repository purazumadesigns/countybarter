"use client";

import Link from "next/link";
import { InstallButton } from "@/components/InstallApp";
import { Logo } from "@/components/Logo";
import { useSiteConfig } from "@/components/SiteConfigProvider";

export function Landing() {
  const site = useSiteConfig();
  const startingIn =
    site.homeCountyName && site.homeStateName && site.homeCountyFips
      ? `${site.appName} is starting in ${site.homeCountyName}, ${site.homeStateName}.`
      : `${site.appName} is starting in your county.`;
  return (
    <main className="page no-nav landing">
      <header className="landing-top">
        <Logo variant="full" />
      </header>

      <section className="landing-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="landing-hero-art" src="/hero-farm.svg" alt="Rolling hills, a red barn, and a garden" />
        <div className="landing-hero-copy">
          <h1>Share, swap, and barter with your neighbors</h1>
          <p>
            Trade goods, skills, and extras with people in your county. {startingIn}
          </p>
          <div className="stack">
            <Link className="btn btn-primary" href="/join">
              Join your county
            </Link>
            <Link className="landing-browse" href="/browse">
              Browse listings
            </Link>
          </div>
        </div>
      </section>

      <section className="how-it-works" aria-labelledby="how-heading">
        <h2 id="how-heading">How it works</h2>
        <ol className="how-steps">
          <li>
            <span className="how-num" aria-hidden>
              1
            </span>
            <strong>Post what you have</strong>
            <span>Share extra food, tools, skills, or a hand for a neighbor.</span>
          </li>
          <li>
            <span className="how-num" aria-hidden>
              2
            </span>
            <strong>Find what you need</strong>
            <span>Look through Have and Want listings in your county.</span>
          </li>
          <li>
            <span className="how-num" aria-hidden>
              3
            </span>
            <strong>Meet up safely</strong>
            <span>Message in the app, then meet in a public place.</span>
          </li>
        </ol>
      </section>

      <div className="meeting-note">
        <strong>Safe meeting spot</strong>
        <p>{site.safeMeetingSpot}</p>
      </div>

      <div className="stack landing-links">
        <Link className="btn btn-secondary" href="/signin">
          I already have an account
        </Link>
        <InstallButton />
        <Link className="btn btn-secondary" href="/about">
          About {site.appName}
        </Link>
        <Link className="btn btn-secondary" href="/mission">
          Mission
        </Link>
        <Link className="btn btn-ghost" href="/guidelines">
          Read the community guidelines
        </Link>
      </div>
    </main>
  );
}
