import { palette } from './palette.js';

/**
 * Semantic surface, text, border, and action tokens for Dark (default)
 * and Light (parchment daylight) modes.
 */
export const colorModes = Object.freeze({
  dark: Object.freeze({
    bgCanvas: palette.wood[950],
    bgCanvasGlow: '#243025',
    bgSurface: palette.wood[850],
    bgSurfaceElevated: palette.wood[800],
    bgSurfaceForest: palette.forest[900],
    bgSurfaceTeal: palette.teal[900],
    bgOverlay: 'rgba(18, 14, 11, 0.78)',

    textPrimary: palette.parchment[100],
    textSecondary: palette.parchment[300],
    textMuted: palette.parchment[400],
    textInverse: palette.wood[950],
    textAccent: palette.acorn[400],
    textTeal: palette.teal[400],

    borderSubtle: 'rgba(232, 184, 90, 0.14)',
    borderDefault: palette.wood[700],
    borderStrong: palette.wood[600],
    borderForest: palette.forest[700],
    borderTeal: palette.teal[600],
    borderFocus: palette.teal[400],

    actionPrimaryBg: palette.acorn[500],
    actionPrimaryHover: palette.acorn[400],
    actionPrimaryShadow: palette.acorn[700],
    actionPrimaryText: palette.wood[950],

    actionForestBg: palette.forest[600],
    actionForestHover: palette.forest[500],
    actionForestShadow: palette.forest[800],
    actionForestText: palette.parchment[50],

    actionTealBg: palette.teal[600],
    actionTealHover: palette.teal[500],
    actionTealShadow: palette.teal[800],
    actionTealText: palette.parchment[50],

    actionSecondaryBg: palette.wood[800],
    actionSecondaryHover: palette.wood[700],
    actionSecondaryBorder: palette.wood[600],
    actionSecondaryText: palette.acorn[300],
  }),

  light: Object.freeze({
    bgCanvas: palette.parchment[50],
    bgCanvasGlow: palette.wood[100],
    bgSurface: '#FFFFFF',
    bgSurfaceElevated: palette.parchment[100],
    bgSurfaceForest: palette.forest[100],
    bgSurfaceTeal: palette.teal[100],
    bgOverlay: 'rgba(24, 19, 15, 0.55)',

    textPrimary: palette.wood[900],
    textSecondary: palette.wood[600],
    textMuted: palette.parchment[600],
    textInverse: palette.parchment[50],
    textAccent: palette.acorn[700],
    textTeal: palette.teal[700],

    borderSubtle: 'rgba(86, 67, 51, 0.14)',
    borderDefault: palette.parchment[200],
    borderStrong: palette.parchment[300],
    borderForest: palette.forest[400],
    borderTeal: palette.teal[400],
    borderFocus: palette.teal[600],

    actionPrimaryBg: palette.acorn[500],
    actionPrimaryHover: palette.acorn[400],
    actionPrimaryShadow: palette.acorn[700],
    actionPrimaryText: palette.wood[950],

    actionForestBg: palette.forest[600],
    actionForestHover: palette.forest[500],
    actionForestShadow: palette.forest[800],
    actionForestText: palette.parchment[50],

    actionTealBg: palette.teal[600],
    actionTealHover: palette.teal[500],
    actionTealShadow: palette.teal[800],
    actionTealText: palette.parchment[50],

    actionSecondaryBg: palette.parchment[100],
    actionSecondaryHover: palette.parchment[200],
    actionSecondaryBorder: palette.parchment[300],
    actionSecondaryText: palette.wood[800],
  }),
});

/**
 * Interactive Chessboard color themes & move-feedback tokens.
 * Default is "woodland" (warm parchment ivory + deep forest sage) for
 * maximum piece contrast on mobile screens.
 */
export const boardThemes = Object.freeze({
  woodland: Object.freeze({
    id: 'woodland',
    labelKey: 'theme.board.woodland',
    lightSquare: '#EFEAD8',
    darkSquare: '#557E64',
    frame: palette.wood[700],
    coordOnLight: '#42664F',
    coordOnDark: '#EFEAD8',
  }),
  oakWood: Object.freeze({
    id: 'oakWood',
    labelKey: 'theme.board.oakWood',
    lightSquare: '#E7CFA8',
    darkSquare: '#8B5A32',
    frame: palette.wood[800],
    coordOnLight: '#6F4423',
    coordOnDark: '#F4E5CA',
  }),
  tealClub: Object.freeze({
    id: 'tealClub',
    labelKey: 'theme.board.tealClub',
    lightSquare: '#E8EFEA',
    darkSquare: '#2A6D6F',
    frame: palette.teal[900],
    coordOnLight: '#1E5456',
    coordOnDark: '#E8EFEA',
  }),
});

/** Shared chessboard overlay & tactical highlight tokens */
export const boardHighlights = Object.freeze({
  selectedSquare: 'rgba(232, 184, 90, 0.56)',
  lastMoveFrom: 'rgba(232, 184, 90, 0.32)',
  lastMoveTo: 'rgba(232, 184, 90, 0.46)',
  legalMoveDot: 'rgba(26, 102, 105, 0.58)',
  legalCaptureRing: 'rgba(26, 102, 105, 0.65)',
  hintArrow: palette.forest[400],
  bestMoveSquare: 'rgba(91, 180, 125, 0.45)',
  blunderSquare: 'rgba(229, 83, 83, 0.52)',
  blunderArrow: palette.feedback.danger,
  brilliantSquare: 'rgba(74, 195, 192, 0.48)',
});

/**
 * C.C.T. (Checks, Captures, Threats) anti-blunder drill tokens.
 * Each category carries its own distinct high-contrast accent and i18n label key.
 */
export const cctTokens = Object.freeze({
  check: Object.freeze({
    id: 'check',
    labelKey: 'cct.checks.label',
    accent: palette.feedback.danger,
    text: palette.feedback.dangerLight,
    surface: palette.feedback.dangerSoft,
    border: 'rgba(229, 83, 83, 0.45)',
  }),
  capture: Object.freeze({
    id: 'capture',
    labelKey: 'cct.captures.label',
    accent: palette.squirrel[400],
    text: palette.squirrel[300],
    surface: palette.feedback.warningSoft,
    border: 'rgba(234, 147, 84, 0.45)',
  }),
  threat: Object.freeze({
    id: 'threat',
    labelKey: 'cct.threats.label',
    accent: palette.teal[400],
    text: palette.teal[300],
    surface: palette.feedback.infoSoft,
    border: 'rgba(74, 195, 192, 0.45)',
  }),
});

/**
 * Mascot reaction state tokens for Coach Squirrel ("Master Nutty")
 * and Acorn Pawn ("The Rookie").
 * Covers the required core states (`happy`, `shocked`, `thinking`)
 * plus `idle` for calm resting moments.
 */
export const mascotStates = Object.freeze({
  idle: Object.freeze({
    id: 'idle',
    labelKey: 'mascot.state.idle',
    ringColor: palette.acorn[500],
    surfaceBg: palette.wood[800],
    glowColor: 'rgba(232, 184, 90, 0.22)',
    badgeBg: palette.wood[700],
    badgeText: palette.acorn[300],
    animation: 'cn-mascot-idle',
  }),
  happy: Object.freeze({
    id: 'happy',
    labelKey: 'mascot.state.happy',
    ringColor: palette.forest[400],
    surfaceBg: palette.forest[900],
    glowColor: 'rgba(91, 180, 125, 0.38)',
    badgeBg: palette.forest[600],
    badgeText: palette.parchment[50],
    animation: 'cn-mascot-happy',
  }),
  shocked: Object.freeze({
    id: 'shocked',
    labelKey: 'mascot.state.shocked',
    ringColor: palette.feedback.danger,
    surfaceBg: palette.feedback.dangerSoft,
    glowColor: 'rgba(229, 83, 83, 0.42)',
    badgeBg: palette.feedback.danger,
    badgeText: palette.parchment[50],
    animation: 'cn-mascot-shocked',
  }),
  thinking: Object.freeze({
    id: 'thinking',
    labelKey: 'mascot.state.thinking',
    ringColor: palette.teal[400],
    surfaceBg: palette.teal[900],
    glowColor: 'rgba(74, 195, 192, 0.36)',
    badgeBg: palette.teal[600],
    badgeText: palette.parchment[50],
    animation: 'cn-mascot-thinking',
  }),
});

/**
 * Acorn-to-Oak player progression stage tokens (Acorn -> Sprout -> Sapling -> Mighty Oak).
 * Asset paths and copy keys are referenced symbolically so UI stays i18n-pure.
 */
export const growthStages = Object.freeze({
  acorn: Object.freeze({
    id: 'acorn',
    order: 1,
    titleKey: 'progression.stage.acorn.title',
    accent: palette.wood[300],
    surface: palette.wood[850],
    border: palette.wood[600],
    glow: 'rgba(201, 146, 91, 0.32)',
  }),
  sprout: Object.freeze({
    id: 'sprout',
    order: 2,
    titleKey: 'progression.stage.sprout.title',
    accent: palette.forest[300],
    surface: palette.forest[950],
    border: palette.forest[600],
    glow: 'rgba(125, 201, 110, 0.34)',
  }),
  sapling: Object.freeze({
    id: 'sapling',
    order: 3,
    titleKey: 'progression.stage.sapling.title',
    accent: palette.teal[400],
    surface: palette.teal[950],
    border: palette.teal[600],
    glow: 'rgba(74, 195, 192, 0.34)',
  }),
  mightyOak: Object.freeze({
    id: 'mightyOak',
    order: 4,
    titleKey: 'progression.stage.mightyOak.title',
    accent: palette.acorn[500],
    secondaryAccent: palette.forest[500],
    surface: palette.forest[900],
    border: palette.acorn[500],
    glow: 'rgba(232, 184, 90, 0.42)',
  }),
});

/** Typography scale optimized for friendly mobile-first readability */
export const typography = Object.freeze({
  fontFamily: Object.freeze({
    display: "'Fredoka', 'Nunito', 'Segoe UI', system-ui, -apple-system, sans-serif",
    body: "'Nunito', 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
    mono: "'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, monospace",
  }),
  size: Object.freeze({
    xs: '0.75rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.125rem',
    xl: '1.375rem',
    '2xl': '1.75rem',
    '3xl': '2.25rem',
  }),
  weight: Object.freeze({
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  }),
  lineHeight: Object.freeze({
    tight: 1.15,
    snug: 1.3,
    normal: 1.5,
    relaxed: 1.65,
  }),
});

/** Spacing, mobile-first touch targets, radii, shadows, and motion tokens */
export const layout = Object.freeze({
  spacing: Object.freeze({
    0: '0px',
    1: '4px',
    2: '8px',
    3: '12px',
    4: '16px',
    5: '20px',
    6: '24px',
    8: '32px',
    10: '40px',
    12: '48px',
    16: '64px',
  }),
  touchTargets: Object.freeze({
    min: '44px',
    comfortable: '48px',
    large: '56px',
    boardSquareMin: '40px',
  }),
  radii: Object.freeze({
    xs: '6px',
    sm: '10px',
    md: '14px',
    lg: '18px',
    xl: '24px',
    pill: '9999px',
  }),
  maxWidth: Object.freeze({
    mobileShell: '480px',
    board: '440px',
    tabletShell: '640px',
  }),
  zIndex: Object.freeze({
    base: 1,
    boardOverlay: 10,
    stickyHud: 20,
    mascotToast: 30,
    modal: 40,
    dragGhost: 50,
  }),
});

export const shadows = Object.freeze({
  card: '0 14px 34px rgba(0, 0, 0, 0.36)',
  elevated: '0 20px 48px rgba(0, 0, 0, 0.48)',
  tactilePrimary: `0 4px 0 ${palette.acorn[700]}`,
  tactileForest: `0 4px 0 ${palette.forest[800]}`,
  tactileTeal: `0 4px 0 ${palette.teal[800]}`,
  glowAcorn: '0 0 20px rgba(232, 184, 90, 0.34)',
  glowForest: '0 0 20px rgba(91, 180, 125, 0.34)',
  glowTeal: '0 0 20px rgba(74, 195, 192, 0.34)',
});

export const motion = Object.freeze({
  duration: Object.freeze({
    instant: '100ms',
    fast: '180ms',
    normal: '280ms',
    slow: '420ms',
    mascot: '520ms',
  }),
  easing: Object.freeze({
    standard: 'cubic-bezier(0.22, 1, 0.36, 1)',
    bounce: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    snap: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
  }),
});

/** Master ChessNuts theme object */
export const theme = Object.freeze({
  palette,
  modes: colorModes,
  boardThemes,
  boardHighlights,
  cct: cctTokens,
  mascotStates,
  growthStages,
  typography,
  layout,
  shadows,
  motion,
});

/**
 * Applies the selected color mode and chessboard theme attributes to a DOM root
 * (e.g., `document.documentElement`) for CSS Custom Property integration.
 *
 * @param {object} [options]
 * @param {'dark' | 'light'} [options.mode='dark']
 * @param {'woodland' | 'oakWood' | 'tealClub'} [options.board='woodland']
 * @param {HTMLElement | null} [options.target]
 */
export function applyThemeToDocument({
  mode = 'dark',
  board = 'woodland',
  target = typeof document !== 'undefined' ? document.documentElement : null,
} = {}) {
  if (!target) return;
  const resolvedMode = colorModes[mode] ? mode : 'dark';
  const resolvedBoard = boardThemes[board] ? board : 'woodland';
  target.setAttribute('data-theme', resolvedMode);
  target.setAttribute('data-board-theme', resolvedBoard);
}

export default theme;
