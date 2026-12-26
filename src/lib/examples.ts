import type { Verdict } from '@shared/types'

/**
 * Real, documented cases for the landing page, each linked to the fact-check or official source that settled it.
 * Wording of posts is quoted as reported by the linked sources. Photos are only ones that are public domain (NASA
 * photos, and AI-generated fakes, which have no copyright in the US); AI fakes are always shown blurred and stamped,
 * so the page never spreads them clean. Everything else is drawn as a stand-in. Credits: public/examples/CREDITS.md
 */
export type Example = { verdict: Verdict; source: string; url: string; why: string } & (
  | { type: 'x'; name: string; handle: string; badge: 'gov' | 'blue'; text: string; date: string }
  | { type: 'article'; outlet: string; headline: string; dek: string; date: string; photo?: string }
  | { type: 'image'; caption: string; where: string; date: string; motif: 'smoke' | 'portrait'; photo?: string }
  | { type: 'message'; app: 'WhatsApp'; text: string }
  | { type: 'video'; caption: string; where: string; date: string }
  | { type: 'claim'; text: string }
)

export const EXAMPLES: Example[] = [
  {
    type: 'x',
    name: 'U.S. Securities and Exchange Commission',
    handle: 'SECGov',
    badge: 'gov',
    text: 'Today the SEC grants approval for #Bitcoin ETFs for listing on all registered national securities exchanges.',
    date: 'Jan 9, 2024',
    verdict: 'fake',
    why: 'Account was hacked. The SEC Chair denied it within the hour.',
    source: 'The Register',
    url: 'https://www.theregister.com/2024/01/09/sec_bitcoin_etf_hacked/',
  },
  {
    type: 'article',
    outlet: 'NASA JPL',
    headline: 'Ice Confirmed at the Moon’s Poles',
    photo: '/examples/moon.webp',
    dek: 'Scientists directly observed definitive evidence of water ice in the darkest, coldest parts of the Moon’s polar regions.',
    date: 'Aug 20, 2018',
    verdict: 'real',
    why: 'Official NASA release, peer-reviewed in PNAS.',
    source: 'NASA JPL',
    url: 'https://www.jpl.nasa.gov/news/ice-confirmed-at-the-moons-poles',
  },
  {
    type: 'image',
    caption: 'Pope Francis in a white designer puffer jacket',
    where: 'Viral on X and Reddit',
    date: 'Mar 2023',
    motif: 'portrait',
    photo: '/examples/pope.webp',
    verdict: 'fake',
    why: 'Made with Midjourney. First posted to r/midjourney.',
    source: 'Full Fact',
    url: 'https://fullfact.org/news/puffer-coat-pope-ai-generated/',
  },
  {
    type: 'video',
    caption: 'CCTV: the moment the earthquake hits Turkey',
    where: 'Shared on social media',
    date: 'Feb 2023',
    verdict: 'misleading',
    why: 'A real Turkish earthquake, but the footage is from 2020.',
    source: 'Full Fact',
    url: 'https://fullfact.org/online/old-video-turkey-earthquake-izmir/',
  },
  {
    type: 'x',
    name: 'Gary Gensler',
    handle: 'GaryGensler',
    badge: 'gov',
    text: 'The @SECGov twitter account was compromised, and an unauthorized tweet was posted. The SEC has not approved the listing and trading of spot bitcoin exchange-traded products.',
    date: 'Jan 9, 2024',
    verdict: 'real',
    why: 'Confirmed by the SEC. The FBI investigated the hack.',
    source: 'Engadget',
    url: 'https://www.engadget.com/the-secs-x-account-was-apparently-compromised-to-falsely-claim-bitcoin-etfs-were-approved-230034839.html',
  },
  {
    type: 'image',
    caption: 'Large explosion near the Pentagon complex',
    where: 'Shared by blue-check accounts',
    date: 'May 22, 2023',
    motif: 'smoke',
    verdict: 'fake',
    why: 'Likely AI-generated. Arlington fire department: no incident.',
    source: 'NPR',
    url: 'https://www.npr.org/2023/05/22/1177590231/fake-viral-images-of-an-explosion-at-the-pentagon-were-probably-created-by-ai',
  },
  {
    type: 'article',
    outlet: 'Axios',
    headline: 'SEC approves spot Bitcoin ETFs after much hype',
    dek: 'Eleven spot Bitcoin funds were cleared to trade, a day after a hacked SEC post announced it early.',
    date: 'Jan 10, 2024',
    verdict: 'real',
    why: 'SEC approval order published the same day.',
    source: 'Axios',
    url: 'https://www.axios.com/2024/01/10/sec-approves-spot-bitcoin-etfs-after-much-hype',
  },
  {
    type: 'message',
    app: 'WhatsApp',
    text: 'WhatsApp will start charging from tomorrow. Forward this to 10 contacts and your account stays free!!',
    verdict: 'fake',
    why: 'Recycled hoax since 2012. WhatsApp: “It is a hoax.”',
    source: 'WhatsApp',
    url: 'https://blog.whatsapp.com/it-is-a-hoax-really-it-is',
  },
  {
    type: 'video',
    caption: 'Tsunami hits Turkey after the earthquake',
    where: 'Viral video',
    date: 'Feb 2023',
    verdict: 'fake',
    why: 'Filmed in Durban, South Africa, in 2017.',
    source: 'Full Fact',
    url: 'https://fullfact.org/online/turkey-earthquake-2023-tsunami-durban/',
  },
  {
    type: 'article',
    outlet: 'NASA',
    headline: 'NASA’s Webb Telescope Launches to See First Galaxies, Distant Worlds',
    photo: '/examples/webb.webp',
    dek: 'The James Webb Space Telescope lifted off on Christmas morning on an Ariane 5 rocket from French Guiana.',
    date: 'Dec 25, 2021',
    verdict: 'real',
    why: 'Launched on an Ariane 5 from French Guiana.',
    source: 'NASA',
    url: 'https://science.nasa.gov/missions/webb/nasas-webb-telescope-launches-to-see-first-galaxies-distant-worlds/',
  },
  {
    type: 'claim',
    text: 'The Great Wall of China is the only man-made object you can see from space with the naked eye.',
    verdict: 'fake',
    why: 'A myth. NASA: generally not visible to the unaided eye from orbit.',
    source: 'Scientific American',
    url: 'https://www.scientificamerican.com/article/is-chinas-great-wall-visible-from-space/',
  },
]

/** The four the hero card cycles through, one of each look. */
export const HERO_EXAMPLES = [EXAMPLES[0], EXAMPLES[1], EXAMPLES[2], EXAMPLES[3]]
