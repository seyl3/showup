const ROOT_URL =
  process.env.NEXT_PUBLIC_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

/**
 * MiniApp configuration object. Must follow the Farcaster MiniApp specification.
 *
 * @see {@link https://miniapps.farcaster.xyz/docs/guides/publishing}
 */
export const minikitConfig = {
  accountAssociation: {
    header: "eyJmaWQiOjI5NDEwNiwidHlwZSI6ImF1dGgiLCJrZXkiOiIweDExNDcwNzQ5OEM0NDljMDc3QzhDM2VlNTQ0MUY4ZUQxNUYxNGVmOTgifQ",
    payload: "eyJkb21haW4iOiJzaG93dXAtYmFzZS52ZXJjZWwuYXBwIn0",
    signature: "yTYPyoHzTwSm9AazJsJB/5VUEJwX1YaNJFiSqBt2tkZNR6F70Dv1909KuvqyNYb7Pv9squkZQ0G5PKED0Z610hw="
  },
  miniapp: {
    version: "1",
    name: "ShowUp",
    subtitle: "Your Favorite Blockchain Social App",
    description: "Post authentically on time or get slashed!",
    screenshotUrls: [`${ROOT_URL}/screenshot-portrait.png`],
    iconUrl: `${ROOT_URL}/showupicon.png`,
    splashImageUrl: `${ROOT_URL}/showup-hero.png`,
    splashBackgroundColor: "#000000",
    homeUrl: ROOT_URL,
    webhookUrl: `${ROOT_URL}/api/webhook`,
    primaryCategory: "social",
    tags: ["social", "crypto", "staking", "notifications", "blockchain"],
    heroImageUrl: `${ROOT_URL}/showup-hero.png`,
    tagline: "Stay authentic, get rewarded",
    ogTitle: "ShowUp - Your Favorite Social App",
    ogDescription: "Post authentically with stake-based incentives",
    ogImageUrl: `${ROOT_URL}/blue-hero.png`,
  },
} as const;

