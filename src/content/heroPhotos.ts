/**
 * The home hero, hand-picked. The first set is what every visitor sees first;
 * the hero then moves through the list in order.
 *
 * `wide` fills landscape screens and `tall` fills phones held upright, so a
 * face is never cropped away to fit. The focus values are CSS object-position:
 * which part of the photo stays in view when the screen crops it. For `tall`
 * the second number only matters in the short Profile band on phones.
 * `left` and `right` sit beside the hero photo in the Profile band.
 */
export interface HeroSet {
  wide: string;
  wideFocus?: string;
  tall: string;
  tallFocus?: string;
  left: string;
  right: string;
}

export const heroPhotos: HeroSet[] = [
  {
    wide: "/gallery/jkt48-stage-day1/IMG_7234.webp",
    tall: "/gallery/jkt48-stage-day1/IMG_7195.webp",
    tallFocus: "50% 22%",
    left: "/gallery/jkt48-stage-day1/IMG_7162.webp",
    right: "/gallery/jkt48-stage-day1/IMG_7197.webp",
  },
  {
    wide: "/gallery/jkt48-don-bon-day2/IMG_6846.webp",
    tall: "/gallery/jkt48-don-bon-day2/SCRL_0030.webp",
    tallFocus: "48% 20%",
    left: "/gallery/jkt48-don-bon-day2/SCRL_0030.webp",
    right: "/gallery/jkt48-don-bon-day2/IMG_6844.webp",
  },
  {
    wide: "/gallery/jkt48-kilau-raya-mnctv-35/11.webp",
    wideFocus: "40% 50%",
    tall: "/gallery/jkt48-kilau-raya-mnctv-35/14.webp",
    tallFocus: "30% 43%",
    left: "/gallery/jkt48-kilau-raya-mnctv-35/14.webp",
    right: "/gallery/jkt48-kilau-raya-mnctv-35/13.webp",
  },
  {
    wide: "/gallery/klp48-performance-day1/IMG_6205.webp",
    tall: "/gallery/klp48-performance-day1/IMG_6113.webp",
    tallFocus: "50% 41%",
    left: "/gallery/klp48-performance-day1/IMG_6118.webp",
    right: "/gallery/klp48-performance-day1/IMG_6175.webp",
  },
  {
    wide: "/gallery/JKT48DonOboriDay2/IMG_6295.webp",
    tall: "/gallery/jkt48-stage-day1/IMG_7197.webp",
    tallFocus: "38% 24%",
    left: "/gallery/jkt48-stage-day1/IMG_7195.webp",
    right: "/gallery/jkt48-stage-day1/IMG_7234.webp",
  },
  {
    wide: "/gallery/klp48-teater-opening/31.webp",
    tall: "/gallery/klp48-teater-opening/23.webp",
    tallFocus: "50% 18%",
    left: "/gallery/klp48-teater-opening/71.webp",
    right: "/gallery/klp48-teater-opening/23.webp",
  },
];
