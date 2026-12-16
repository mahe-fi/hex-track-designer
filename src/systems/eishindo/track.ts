import type { Sizes, TrackLook, TrackSystem } from '../types';

// Eishindo's T gauge track, laid on the T gauge hex system (issue #73). Sources: docs/background/eishindo-track-lineup.md
// and docs/background/clearances-t.md.

/** Eishindo's sectional track with raised roadbed. */
export const EISHINDO_TRACK: TrackSystem = { name: 'Eishindo' };

/**
 * docs/background/clearances-t.md: levels 30 mm apart and 8 mm tiles leave 18.4 mm over the lower rail; track keeps half
 * the 12.5 mm roadbed (6.25 mm) clear of the posts; curve drag is N's rule scaled by gauge; 4% for short trains; R120,
 * Eishindo's smallest curve and stated minimum, as the safe radius. Joints more than 2 mm off are pointed out, as for the
 * other systems, until a test fit gives a figure (issue #62).
 */
export const EISHINDO_SIZES: Sizes = {
  levelSpacing: 30,
  tileThickness: 8,
  postSide: 8,
  trackHalfWidth: 6.25,
  curveDrag: 1.6,
  defaultGradeLimit: 4,
  safeRadius: 120,
  jointTolerance: 2,
};

/** Hex TRAK's drawing widths scaled from KATO's 25 mm roadbed to Eishindo's 12.5 mm. */
export const EISHINDO_LOOK: TrackLook = { bedWidth: 6, railWidth: 3.5 };

/**
 * The maker, as shown before catalog numbers in the parts list. No joint parts: every Eishindo end carries the male half
 * of its joint on the left rail, as KATO's Unijoiners do, so tiles join with the track's own joiners
 * (docs/background/eishindo-track-lineup.md, to confirm in the test fit, issue #78).
 */
export const EISHINDO_VENDOR = 'Eishindo';
