"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useMe } from "@/components/AuthGate";
import { CountyPicker } from "@/components/CountyPicker";
import { InstallBanner } from "@/components/InstallApp";
import { Logo } from "@/components/Logo";
import { ListingPhoto } from "@/components/ListingPhoto";
import { NameWithBadge } from "@/components/OrganizerBadge";
import { useSiteConfig } from "@/components/SiteConfigProvider";
import { CATEGORIES } from "@/lib/categories";
import { api, formatDate } from "@/lib/client";

type Listing = {
  id: string;
  kind: "have" | "want";
  title: string;
  categoryLabel: string;
  photoId: string | null;
  countyLabel: string;
  createdAt: string;
  isSample: boolean;
  ownerName: string;
  ownerIsOrganizer: boolean;
  ownerIsVerified?: boolean;
};

export function BrowseListings() {
  const { me } = useMe();
  const site = useSiteConfig();
  const [listings, setListings] = useState<Listing[]>([]);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const [category, setCategory] = useState("");
  const [nearby, setNearby] = useState(false);
  const [countyFips, setCountyFips] = useState("");
  const [countyLabel, setCountyLabel] = useState("");
  const [picking, setPicking] = useState(false);
  const [nearbyCount, setNearbyCount] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (me) {
      setCountyFips(me.countyFips);
      setCountyLabel(me.countyLabel);
      return;
    }
    setCountyFips(site.homeCountyFips);
    setCountyLabel(site.homeCountyLabel);
  }, [me, site.homeCountyFips, site.homeCountyLabel]);

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (countyFips) params.set("county", countyFips);
    if (nearby) params.set("nearby", "1");
    if (kind) params.set("kind", kind);
    if (category) params.set("category", category);
    if (q.trim()) params.set("q", q.trim());
    return params.toString();
  }, [countyFips, nearby, kind, category, q]);

  useEffect(() => {
    if (!countyFips) return;
    api<{ county: { neighbors: { fips: string }[] } }>(`/api/geo/counties?fips=${countyFips}`)
      .then((data) => setNearbyCount(data.county.neighbors.length))
      .catch(() => setNearbyCount(0));
  }, [countyFips]);

  useEffect(() => {
    if (!countyFips) return;
    setLoading(true);
    api<{ listings: Listing[] }>(`/api/listings?${query}`)
      .then((data) => {
        setListings(data.listings);
        setError("");
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [countyFips, query]);

  const hasSamples = listings.some((item) => item.isSample);
  const homeCounty = me?.countyFips ?? site.homeCountyFips;
  const homeLabel = me?.countyLabel ?? site.homeCountyLabel;

  return (
    <main className={`page${me ? "" : " no-nav"}`}>
      {!me ? (
        <Link className="back" href="/">
          ← Back
        </Link>
      ) : null}
      <div className="brand-lockup">
        <Logo variant="icon" />
        <div>
          <div className="brand-name">{site.appName}</div>
          <div className="small muted">{countyLabel || homeLabel}</div>
        </div>
      </div>
      {!me ? (
        <div className="guest-bar">
          <Link className="btn btn-primary" href="/join">
            Join your county
          </Link>
          <Link className="btn btn-secondary" href="/signin">
            Sign in
          </Link>
        </div>
      ) : null}

      <InstallBanner />
      {hasSamples ? (
        <div className="banner">
          {me
            ? "Sample listings are examples, not real offers. You can remove them from the Me page when you are ready."
            : "Sample listings are examples, not real offers."}
        </div>
      ) : null}

      <label className="field">
        Search
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Eggs, firewood, tools…" />
      </label>

      <div className="choice-grid" style={{ margin: "12px 0" }}>
        <button type="button" className={`choice${kind === "have" ? " on-have" : ""}`} onClick={() => setKind(kind === "have" ? "" : "have")}>
          Have
        </button>
        <button type="button" className={`choice${kind === "want" ? " on-want" : ""}`} onClick={() => setKind(kind === "want" ? "" : "want")}>
          Want
        </button>
      </div>

      <div className="chips" aria-label="Categories">
        <button type="button" className={`chip${category === "" ? " on" : ""}`} onClick={() => setCategory("")}>
          All
        </button>
        {CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`chip${category === item.id ? " on" : ""}`}
            onClick={() => setCategory(category === item.id ? "" : item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <label className="switch">
        <input type="checkbox" checked={nearby} onChange={(e) => setNearby(e.target.checked)} />
        Include nearby counties
      </label>
      {nearby ? (
        <p className="muted">
          Showing {countyLabel || homeLabel}
          {nearbyCount ? ` and ${nearbyCount} nearby ${nearbyCount === 1 ? "county" : "counties"}` : ""}.
        </p>
      ) : null}
      <button type="button" className="btn btn-secondary" onClick={() => setPicking((v) => !v)}>
        {picking ? "Close county picker" : "Browse another county"}
      </button>
      {countyFips && countyFips !== homeCounty ? (
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setCountyFips(homeCounty);
            setCountyLabel(homeLabel);
            setNearby(false);
          }}
        >
          {me ? "Back to my county" : `Back to ${site.homeCountyName}`}
        </button>
      ) : null}
      {picking ? (
        <div style={{ marginTop: 12 }}>
          <CountyPicker
            onPicked={(county) => {
              setCountyFips(county.fips);
              setCountyLabel(`${county.name}, ${county.state}`);
              setPicking(false);
            }}
          />
        </div>
      ) : null}

      {error ? <div className="error">{error}</div> : null}
      {loading ? <p>Loading listings…</p> : null}
      {!loading && listings.length === 0 ? (
        <div className="card">
          <p>No listings here yet. Be the first to post something.</p>
          <Link className="btn btn-primary" href={me ? "/post" : "/join"}>
            {me ? "Post a listing" : "Join your county"}
          </Link>
        </div>
      ) : null}

      {listings.map((item) => (
        <div key={item.id} className="card listing-card">
          {item.photoId ? <ListingPhoto photoId={item.photoId} alt={item.title} /> : null}
          <Link href={`/listings/${item.id}`} className="listing-card">
          <div className="row" style={{ marginBottom: 8 }}>
            <span className={`badge ${item.kind === "have" ? "badge-have" : "badge-want"}`}>
              {item.kind === "have" ? "HAVE" : "WANT"}
            </span>
            {item.isSample ? <span className="badge badge-sample">Sample</span> : null}
          </div>
          <h2>{item.title}</h2>
          <p className="small muted">
            {item.categoryLabel} · {item.countyLabel}
            <br />
            <NameWithBadge name={item.ownerName} organizer={item.ownerIsOrganizer} verified={item.ownerIsVerified} /> · {formatDate(item.createdAt)}
          </p>
          </Link>
        </div>
      ))}
    </main>
  );
}
