/**
 * See oauth-redirect/README.md for what this is and how to get a real value.
 * Sign-in will not work until HA_OAUTH_CLIENT_ID points at a deployed page
 * declaring `<link rel="redirect_uri" href="core://auth">`.
 */
export const HA_OAUTH_CLIENT_ID = "cute-druid-f338e0.netlify.app";

// Must match `scheme` in app.config.ts.
export const HA_OAUTH_REDIRECT_SCHEME = "core";
export const HA_OAUTH_REDIRECT_URI = `${HA_OAUTH_REDIRECT_SCHEME}://auth`;
