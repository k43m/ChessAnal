/**
 * ChessNuts Base Color Palette
 *
 * Grounded in the visual identity of Acorn Pawn ("The Rookie") and
 * Coach Squirrel ("Master Nutty"):
 * - Warm Wood & Acorn Gold: carved wooden pawn, acorn cap, brass glasses, oak crown
 * - Deep Forest Green: Stage 4 Mighty Oak cloak, sprouting oak leaves, woodland felt
 * - Rich Teal: interactive accents, tactical clarity, C.C.T. threat indicators
 * - Squirrel Russet & Parchment: Master Nutty's fur, tweed vest, clipboard paper
 */

export const palette = Object.freeze({
  /** Warm walnut, chestnut, and honey oak tones (Acorn Pawn & board framing) */
  wood: Object.freeze({
    950: '#120E0B',
    900: '#18130F',
    850: '#1F1813',
    800: '#282019',
    700: '#3B2F24',
    600: '#564333',
    500: '#7C5839',
    400: '#A67346',
    300: '#C9925B',
    200: '#E3BA8A',
    100: '#F3DFC1',
    50: '#FBF5EA',
  }),

  /** Deep pine to fresh oak-leaf greens (Mighty Oak cloak & growth stages) */
  forest: Object.freeze({
    950: '#0B1E16',
    900: '#112E22',
    800: '#194331',
    700: '#215A42',
    600: '#2D7554',
    500: '#3E9469',
    400: '#5BB47D',
    300: '#7DC96E',
    200: '#A9DF9C',
    100: '#D6F2CE',
  }),

  /** Rich woodland teal for focus, interactive highlights, and tactical cues */
  teal: Object.freeze({
    950: '#091F20',
    900: '#0F3436',
    800: '#144B4E',
    700: '#1A6669',
    600: '#218386',
    500: '#2CA3A6',
    400: '#4AC3C0',
    300: '#7ADCD9',
    200: '#B2ECEA',
    100: '#DFF7F6',
  }),

  /** Burnished brass & golden oak accents (glasses, magnifying glass, crown, XP) */
  acorn: Object.freeze({
    700: '#9A6719',
    600: '#C28524',
    500: '#E8B85A',
    400: '#F2CA74',
    300: '#F7DC9E',
    200: '#FBECC6',
  }),

  /** Energetic russet & amber inspired by Coach Squirrel's fur and streaks */
  squirrel: Object.freeze({
    700: '#8E431E',
    600: '#B85927',
    500: '#D97538',
    400: '#EA9354',
    300: '#F4B684',
  }),

  /** Warm parchment neutrals (Coach Squirrel's clipboard & crisp readable typography) */
  parchment: Object.freeze({
    50: '#FCF9F2',
    100: '#F7F1E3',
    200: '#EAE0CC',
    300: '#D4C6AE',
    400: '#B5A58E',
    500: '#8F7E68',
    600: '#695A47',
  }),

  /** High-contrast semantic feedback colors tuned for dark wood & parchment surfaces */
  feedback: Object.freeze({
    success: '#5BB47D',
    successStrong: '#2D7554',
    successSoft: '#173324',
    warning: '#EA9354',
    warningStrong: '#C26D27',
    warningSoft: '#362213',
    danger: '#E55353',
    dangerLight: '#FF8585',
    dangerStrong: '#B83232',
    dangerSoft: '#381818',
    info: '#4AC3C0',
    infoStrong: '#1A6669',
    infoSoft: '#103234',
  }),
});

export default palette;
