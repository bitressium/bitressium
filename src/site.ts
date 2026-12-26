/** Cloudflare's public always-pass key. The real one only works on bitressium.com, so local previews use this. */
export const turnstileTestKey = '1x00000000000000000000AA';

// Facts about the company. A null value shows a "Still needed" marker on the page,
// and scripts/launch-check.mjs refuses to pass while any marker is left.
export const site = {
  name: 'Bitressium',
  tagline: 'Where Ideas Turn Into Intelligent Systems.',
  description:
    'Bitressium designs, builds and supports custom software systems. Tell us what you need and get a reply within 2 working days.',
  email: 'hello@bitressium.com',
  phone: '+63 956 810 4939' as string | null,
  /** Public key of the Cloudflare Turnstile widget. Null uses the test key below. */
  turnstileSiteKey: '0x4AAAAAAHA37x_jlszY01gx' as string | null,
  /** How long a brief that doesn't become a project is kept, e.g. '12 months'. */
  briefRetention: '12 months' as string | null,
  founder: {
    name: 'Cyanne Justin Vega' as string | null,
    background:
      'Full-stack developer with a BS in Information Technology. Past work includes the ISPSC Tagudin campus website, online booking for 1625 Autolab, and the website, bots and staff dashboard behind ChoPaeng.' as string | null,
  },
};
