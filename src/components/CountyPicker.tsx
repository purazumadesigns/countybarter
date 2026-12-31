"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";

type StateInfo = { fips: string; abbr: string; name: string };
type CountyInfo = { fips: string; name: string; state: string };

export function CountyPicker({
  onPicked,
  initialState,
}: {
  onPicked: (county: CountyInfo) => void;
  initialState?: string;
}) {
  const [states, setStates] = useState<StateInfo[]>([]);
  const [state, setState] = useState(initialState ?? "");
  const [counties, setCounties] = useState<CountyInfo[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ states: StateInfo[] }>("/api/geo/states")
      .then((data) => setStates(data.states))
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!state) {
      setCounties([]);
      return;
    }
    api<{ counties: CountyInfo[] }>(`/api/geo/counties?state=${encodeURIComponent(state)}`)
      .then((data) => setCounties(data.counties))
      .catch((err: Error) => setError(err.message));
  }, [state]);

  const filteredStates = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return states;
    return states.filter((s) => s.name.toLowerCase().includes(q) || s.abbr.toLowerCase().includes(q));
  }, [states, query]);

  const filteredCounties = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return counties;
    return counties.filter((c) => c.name.toLowerCase().includes(q));
  }, [counties, query]);

  return (
    <div className="stack">
      {error ? <div className="error">{error}</div> : null}
      {!state ? (
        <>
          <label className="field">
            Find your state
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type a state name"
            />
          </label>
          <div className="picker-list">
            {filteredStates.map((item) => (
              <button
                key={item.abbr}
                type="button"
                className="picker-item"
                onClick={() => {
                  setState(item.abbr);
                  setQuery("");
                }}
              >
                {item.name}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <button type="button" className="btn btn-secondary" onClick={() => { setState(""); setQuery(""); }}>
            Change state
          </button>
          <label className="field">
            Find your county
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type a county name"
            />
          </label>
          <div className="picker-list">
            {filteredCounties.map((item) => (
              <button key={item.fips} type="button" className="picker-item" onClick={() => onPicked(item)}>
                {item.name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
