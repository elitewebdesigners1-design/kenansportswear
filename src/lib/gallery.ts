/* Previous work gallery. Only real Kenan Sportswear photos already in the project. */

export type GalleryImage = {
  src: string;
  alt: string;
  label: string;
};

export type GalleryProject = {
  slug: string;
  title: string;
  collection: string;
  category: string;
  year: string;
  summary: string;
  description: string;
  colors: { name: string; hex: string }[];
  images: GalleryImage[];
};

export const galleryProjects: GalleryProject[] = [
  {
    slug: 'ethiopia-match-kit-black',
    title: 'Ethiopia Match Kit — Black',
    collection: 'Gothia Cup · Road to Internationalism',
    category: 'Football kits',
    year: '2026',
    summary:
      'Black match jersey with a green, yellow and red geometric pattern. Made for the Double Pass Ethiopia squad.',
    description:
      'The home match kit uses a black base with a repeat geometric pattern in the Ethiopian colours. The sleeves carry green, yellow and red bands, and the chest holds the ETHIOPIA wordmark. The squad wore the kit through the Gothia Cup campaign.',
    colors: [
      { name: 'Black', hex: '#111315' },
      { name: 'Green', hex: '#15803D' },
      { name: 'Yellow', hex: '#FACC15' },
      { name: 'Red', hex: '#D92027' },
      { name: 'White', hex: '#FFFFFF' },
    ],
    images: [
      {
        src: '/assets/images/fe0a426b7e49e9a4c69c8f9f69d1c1fa.webp',
        alt: 'Double Pass Ethiopia team photo in black match jerseys',
        label: 'Squad photo',
      },
      {
        src: '/assets/images/team-jersey.webp',
        alt: 'Three players in black Kenean match jerseys',
        label: 'Kit close-up',
      },
      {
        src: '/assets/images/footballer-jersey.webp',
        alt: 'Player in black Kenean match jersey during play',
        label: 'In play',
      },
    ],
  },
  {
    slug: 'double-pass-navy-tracksuit',
    title: 'Double Pass FC Tracksuit — Navy',
    collection: 'Gothia Cup · Road to Internationalism',
    category: 'Tracksuits',
    year: '2026',
    summary:
      'Navy presentation tracksuit with a yellow collar and chevron sleeve panels for the Double Pass FC squad.',
    description:
      'The presentation layer for travel, warm-ups and team photos. Deep navy fleece with a yellow zip collar, light chevron marks on the sleeves and the Double Pass FC crest on the chest. The back carries the team name.',
    colors: [
      { name: 'Navy', hex: '#1E3A6E' },
      { name: 'Yellow', hex: '#F0C63C' },
      { name: 'Light blue', hex: '#9FC4E8' },
      { name: 'White', hex: '#FFFFFF' },
    ],
    images: [
      {
        src: '/assets/images/753b0aff971bdf7542f0b529ba4bb665.webp',
        alt: 'Double Pass team portrait in navy tracksuits',
        label: 'Team portrait',
      },
      {
        src: '/assets/images/65cec450e446d8debc4f8874f9f049c5.webp',
        alt: 'Close view of navy Kenean tracksuit tops',
        label: 'Collar and crest detail',
      },
      {
        src: '/assets/images/d52b87f05ff163606e4a9dbf8674b719.webp',
        alt: 'Players walking onto the pitch in navy tracksuit tops',
        label: 'Walkout, back view',
      },
    ],
  },
  {
    slug: 'ethiopia-away-kit-white',
    title: 'Ethiopia Away Kit — White',
    collection: 'Gothia Cup · Road to Internationalism',
    category: 'Football kits',
    year: '2026',
    summary:
      'White away jersey with the same geometric identity pattern, plus an orange goalkeeper jersey in the same family.',
    description:
      'The away kit moves the geometric pattern onto a clean white base. The goalkeeper set uses an orange version of the same design. Both kits keep the Tri-colour sleeve bands and the ETHIOPIA chest wordmark.',
    colors: [
      { name: 'White', hex: '#FFFFFF' },
      { name: 'Orange', hex: '#EA580C' },
      { name: 'Green', hex: '#15803D' },
      { name: 'Yellow', hex: '#FACC15' },
      { name: 'Red', hex: '#D92027' },
    ],
    images: [
      {
        src: '/assets/images/07355e7eb5d7861fa564565173e970c0.webp',
        alt: 'Double Pass Ethiopia team photo in white away kits',
        label: 'Squad photo, away kit and orange goalkeeper kit',
      },
    ],
  },
];

export function findGalleryProject(slug: string): GalleryProject | undefined {
  return galleryProjects.find((project) => project.slug === slug);
}
