import packageJson from "../../package.json";

/** Official County Barter version. Read from package.json, never from county config. */
export const APP_VERSION = packageJson.version;

export const OFFICIAL_REPO = "https://github.com/purazumadesigns/countybarter";
export const OFFICIAL_GOVERNANCE_URL = `${OFFICIAL_REPO}/blob/main/GOVERNANCE.md`;
