export type SequenceDisplay = "filmstrip" | "stack" | "slideshow" | "collage";

export interface Photo {
  title: string;
  story: string;
  src?: string;            // "/photos/{event-slug}/001.jpg" — optional,
                           // falls back to a generated placeholder gradient
  sequence?: string;       // group name — photos with the same sequence form a set
  sequenceDisplay?: SequenceDisplay;  // how the sequence renders (default: filmstrip)
  lens?: string;
  aperture?: string;
  shutter?: string;
  iso?: number;
  width?: number;
  height?: number;
}

export type EventLayout = "classic" | "magazine" | "filmstrip" | "masonry" | "spotlight" | "fullbleed" | "timeline" | "polaroid" | "honeycomb" | "diagonal" | "splitscroll" | "carousel" | "stacked" | "mosaic" | "infinite";

export interface Event {
  slug: string;         // URL segment, e.g. "onstage-jul"
  title: string;
  group?: string;       // e.g. "JKT48", "KLP48", "Quadlips" — shown as tag on card
  tateText: string;     // short vertical decorative label, e.g. "第七巻 · 舞台"
  location: string;
  date: string;
  gear: string;
  subtitle: string;     // one-line teaser on the home card
  description: string;  // full story on the event page
  featured: boolean;    // shown in the Featured row on home
  cover?: string;       // card image; falls back to first photo
  coverFocus?: string;  // CSS object-position: what stays in view when the event page crops a landscape cover
  layout?: EventLayout;              // event page layout style (default: classic)
  groupedInLayout?: boolean;         // also show grouped photos in the main layout grid
  disableGrouping?: boolean;         // ignore all sequences, show everything in layout
  seoTitle?: string;                 // custom SEO page title (falls back to title)
  seoDescription?: string;          // custom meta description (falls back to subtitle)
  photos: Photo[];
}
