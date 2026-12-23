/**
 * What is public right now. Everything marked "Coming soon" on the page follows from this file.
 * The Pages workflow sets the repository URL by itself. On Vercel, set the same variables by hand.
 */
export const repoUrl = process.env.NEXT_PUBLIC_REPO_URL || null;
const npmPublished = process.env.NEXT_PUBLIC_NPM_PUBLISHED === 'true';
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || null;

/** Launch facts. This site is the only place that publishes them, so leave them empty until they are real. */
export const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || null;
export const xUrl = process.env.NEXT_PUBLIC_X_URL || null;

/** The install command that works today, or null when there is none to show. */
export const installCommand = npmPublished
  ? 'npm install -g hexanova'
  : repoUrl
    ? `npm install -g git+${repoUrl}.git`
    : null;
