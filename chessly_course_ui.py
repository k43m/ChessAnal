"""Original Obsidian & Burnished Gold Atelier progression tree component (Streamlit CCv2)."""

from __future__ import annotations

import base64
from collections.abc import Callable
from pathlib import Path
from typing import Any

import streamlit as st

_LOGO_ICON_PATH = Path(__file__).parent / "mobile" / "icon-192.png"
_THEME_TOKENS_PATH = Path(__file__).parent / "src" / "theme" / "tokens.css"


def _load_theme_host_css() -> str:
    if not _THEME_TOKENS_PATH.is_file():
        return ""
    return _THEME_TOKENS_PATH.read_text(encoding="utf-8").replace(":root {", ":host {", 1)


def _load_logo_data_uri() -> str:
    if not _LOGO_ICON_PATH.is_file():
        return ""
    encoded = base64.b64encode(_LOGO_ICON_PATH.read_bytes()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


_LOGO_DATA_URI = _load_logo_data_uri()

_COURSE_HTML = """
<div id="atelier-root" class="atelier-shell"></div>
"""

_COURSE_CSS = _load_theme_host_css() + """
:host {
  display: block;
  font-family: var(--cn-font-body);
}

* {
  box-sizing: border-box;
}

button:focus-visible {
  outline: 2px solid var(--cn-border-focus);
  outline-offset: 2px;
}

@keyframes emberPulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(74, 195, 192, 0.42), 0 8px 22px rgba(26, 102, 105, 0.34); }
  50% { box-shadow: 0 0 0 8px rgba(74, 195, 192, 0), 0 10px 26px rgba(44, 163, 166, 0.48); }
}

.atelier-shell {
  position: relative;
  background:
    radial-gradient(ellipse at 12% 0%, rgba(44, 163, 166, 0.14), transparent 52%),
    radial-gradient(ellipse at 92% 100%, rgba(45, 117, 84, 0.14), transparent 50%),
    var(--cn-bg-canvas);
  border: 1px solid var(--cn-border-default);
  border-radius: var(--cn-radius-xl);
  padding: 22px 24px 24px;
  color: var(--cn-text-primary);
  box-shadow: var(--cn-shadow-elevated);
  overflow: hidden;
}

.atelier-shell::before {
  content: "";
  position: absolute;
  top: 0;
  left: 8%;
  right: 8%;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--cn-forest-400) 28%, var(--cn-acorn-500) 52%, var(--cn-teal-400) 76%, transparent);
  opacity: 0.9;
}

/* Top Gamification & Course Header */
.atelier-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--cn-border-subtle);
}

.atelier-brand {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.atelier-crest {
  width: 56px;
  height: 56px;
  border-radius: var(--cn-radius-md);
  background: var(--cn-bg-surface-elevated);
  border: 1.5px solid var(--cn-acorn-500);
  display: grid;
  place-items: center;
  font-size: 26px;
  box-shadow: var(--cn-shadow-card);
  overflow: hidden;
  flex-shrink: 0;
}

.atelier-crest img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.atelier-title {
  margin: 0;
  font-family: var(--cn-font-display);
  font-size: var(--cn-text-xl);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--cn-text-primary);
}

.atelier-sub {
  margin: 4px 0 0;
  font-size: var(--cn-text-xs);
  color: var(--cn-text-muted);
}

.atelier-hud {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.hud-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 12px;
  border-radius: var(--cn-radius-sm);
  background: var(--cn-bg-surface-teal);
  border: 1px solid var(--cn-border-teal);
  font-size: var(--cn-text-xs);
  font-weight: 700;
  color: var(--cn-text-primary);
}

.hud-pill strong {
  color: var(--cn-text-teal);
}

.hud-pill.is-streak strong {
  color: var(--cn-squirrel-400);
}

.hud-rank {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 155px;
  padding: 7px 12px;
  border-radius: var(--cn-radius-sm);
  background: var(--cn-bg-surface-forest);
  border: 1px solid var(--cn-border-forest);
}

.hud-rank-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  font-weight: 800;
  color: var(--cn-text-primary);
}

.hud-rank-bar {
  height: 6px;
  border-radius: var(--cn-radius-pill);
  background: var(--cn-bg-canvas);
  overflow: hidden;
}

.hud-rank-fill {
  height: 100%;
  border-radius: var(--cn-radius-pill);
  background: linear-gradient(90deg, var(--cn-forest-500), var(--cn-teal-400), var(--cn-acorn-500));
}

.ring-wrap {
  position: relative;
  width: 54px;
  height: 54px;
  flex-shrink: 0;
}

.ring-wrap svg {
  width: 54px;
  height: 54px;
  transform: rotate(-90deg);
}

.ring-bg {
  fill: none;
  stroke: var(--cn-border-forest);
  stroke-width: 5;
}

.ring-fg {
  fill: none;
  stroke: var(--cn-forest-400);
  stroke-width: 5;
  stroke-linecap: round;
  transition: stroke-dashoffset var(--cn-dur-normal) var(--cn-ease-standard);
}

.ring-label {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-family: var(--cn-font-mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--cn-text-accent);
}

/* Chapter Navigation Stage */
.chapter-stage {
  display: grid;
  grid-template-columns: var(--cn-touch-min) minmax(0, 1fr) var(--cn-touch-min);
  gap: 12px;
  align-items: start;
}

@media (max-width: 680px) {
  .atelier-shell {
    padding: 15px 14px 18px;
  }
  .chapter-stage {
    grid-template-columns: var(--cn-touch-min) minmax(0, 1fr) var(--cn-touch-min);
    gap: 8px;
  }
}

.nav-arrow {
  width: var(--cn-touch-min);
  height: var(--cn-touch-min);
  margin-top: 12px;
  border-radius: var(--cn-radius-sm);
  border: 1px solid var(--cn-border-default);
  background: var(--cn-bg-surface-elevated);
  color: var(--cn-text-primary);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: all var(--cn-dur-fast) var(--cn-ease-standard);
}

.nav-arrow:hover:not(:disabled) {
  background: var(--cn-bg-surface-teal);
  border-color: var(--cn-border-teal);
  color: var(--cn-text-teal);
  transform: translateY(-1px);
}

.nav-arrow:disabled {
  opacity: 0.28;
  cursor: not-allowed;
}

.chapter-card {
  background: var(--cn-bg-surface);
  border: 1px solid var(--cn-border-default);
  border-radius: var(--cn-radius-lg);
  overflow: hidden;
  box-shadow: var(--cn-shadow-card);
}

.chapter-banner {
  background:
    radial-gradient(circle at 50% -20%, rgba(91, 180, 125, 0.16), transparent 68%),
    var(--cn-bg-surface-elevated);
  padding: 16px 20px 15px;
  text-align: center;
  border-bottom: 1px solid var(--cn-border-subtle);
}

.chapter-kicker {
  display: inline-block;
  font-size: 10.5px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  font-weight: 800;
  color: var(--cn-text-teal);
  background: var(--cn-bg-surface-teal);
  border: 1px solid var(--cn-border-teal);
  padding: 3px 10px;
  border-radius: var(--cn-radius-pill);
  margin-bottom: 7px;
}

.chapter-title {
  margin: 0;
  font-family: var(--cn-font-display);
  font-size: var(--cn-text-lg);
  font-weight: 700;
  color: var(--cn-text-primary);
}

.chapter-subtitle {
  margin: 6px auto 0;
  max-width: 580px;
  font-size: var(--cn-text-xs);
  color: var(--cn-text-secondary);
  line-height: 1.45;
}

.studies-list {
  padding: 16px 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.study-block {
  border-radius: var(--cn-radius-md);
  overflow: hidden;
  border: 1px solid var(--cn-border-default);
  background: var(--cn-bg-surface);
  transition: border-color var(--cn-dur-fast) var(--cn-ease-standard);
}

.study-block.is-expanded {
  border-color: var(--cn-border-teal);
  box-shadow: var(--cn-shadow-card);
}

.study-bar {
  width: 100%;
  min-height: var(--cn-touch-comfort);
  border: 0;
  background: var(--cn-bg-surface-elevated);
  color: var(--cn-text-primary);
  padding: 12px 15px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  text-align: left;
  font-family: inherit;
  transition: background var(--cn-dur-fast) var(--cn-ease-standard);
}

.study-bar:hover {
  background: var(--cn-bg-surface-teal);
}

.study-block.is-expanded .study-bar {
  background: var(--cn-bg-surface-teal);
  border-bottom: 1px solid var(--cn-border-teal);
}

.study-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: var(--cn-radius-xs);
  background: var(--cn-bg-surface-forest);
  border: 1px solid var(--cn-border-forest);
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: var(--cn-forest-300);
  white-space: nowrap;
}

.study-name {
  font-size: var(--cn-text-sm);
  font-weight: 700;
  color: var(--cn-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
}

.mini-dots {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.mini-dot {
  width: 8px;
  height: 8px;
  border-radius: var(--cn-radius-pill);
  background: var(--cn-border-strong);
  border: 1px solid var(--cn-border-default);
}

.mini-dot.is-done {
  background: var(--cn-forest-400);
  border-color: var(--cn-forest-300);
}

.mini-dot.is-current {
  background: var(--cn-teal-400);
  border-color: var(--cn-teal-300);
}

.study-chevron {
  width: 26px;
  height: 26px;
  border-radius: var(--cn-radius-pill);
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 900;
  background: var(--cn-bg-surface);
  color: var(--cn-text-secondary);
}

.study-chevron.is-mastered {
  background: var(--cn-forest-500);
  color: var(--cn-wood-950);
}

/* Expanded Illuminated Pathway (Constellation / Horizontal Skill Trail) */
.study-body {
  background: var(--cn-bg-canvas);
  padding: 18px 20px 20px;
}

.study-summary {
  margin: 0 auto 20px;
  max-width: 600px;
  text-align: center;
  font-size: var(--cn-text-sm);
  color: var(--cn-text-secondary);
  line-height: 1.5;
}

.study-summary strong {
  color: var(--cn-text-accent);
}

.pathway-wrap {
  position: relative;
  max-width: 720px;
  margin: 14px auto 20px;
  padding: 20px 8px 6px;
}

.pathway-track {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  align-items: start;
}

.pathway-rail {
  position: absolute;
  top: 52px;
  left: 12.5%;
  right: 12.5%;
  height: 4px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  z-index: 1;
  pointer-events: none;
}

.rail-seg {
  height: 4px;
  background: repeating-linear-gradient(90deg, var(--cn-border-strong) 0 6px, transparent 6px 12px);
  border-radius: var(--cn-radius-pill);
}

.rail-seg.is-lit {
  background: linear-gradient(90deg, var(--cn-forest-500), var(--cn-forest-300));
  box-shadow: 0 0 12px var(--cn-mascot-happy-glow);
}

.rail-seg.is-active {
  background: linear-gradient(90deg, var(--cn-forest-400) 0%, var(--cn-teal-400) 70%, var(--cn-border-strong) 100%);
}

.path-node {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.medal-btn {
  position: relative;
  width: 66px;
  height: 66px;
  border-radius: var(--cn-radius-pill);
  border: 2px solid var(--cn-border-strong);
  background: var(--cn-bg-surface-elevated);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: transform var(--cn-dur-fast) var(--cn-ease-standard), border-color var(--cn-dur-fast) var(--cn-ease-standard);
}

.medal-btn::after {
  content: "";
  position: absolute;
  inset: 5px;
  border-radius: var(--cn-radius-pill);
  border: 1px solid var(--cn-border-subtle);
  pointer-events: none;
}

.medal-btn:hover:not(:disabled) {
  transform: translateY(-3px) scale(1.05);
}

.medal-btn:disabled {
  cursor: not-allowed;
}

.medal-btn.is-done {
  background: var(--cn-forest-600);
  border-color: var(--cn-forest-300);
  color: var(--cn-parchment-50);
  box-shadow: var(--cn-shadow-tactile-forest);
}

.medal-btn.is-current {
  background: var(--cn-teal-800);
  border: 2.5px solid var(--cn-teal-400);
  color: var(--cn-parchment-50);
  animation: emberPulse 2.3s infinite;
}

.medal-btn.is-open {
  background: var(--cn-bg-surface-elevated);
  border-color: var(--cn-acorn-500);
  color: var(--cn-text-accent);
}

.medal-btn.is-locked {
  background: var(--cn-bg-surface);
  border-color: var(--cn-border-default);
  color: var(--cn-text-muted);
  opacity: 0.72;
}

.medal-check {
  position: absolute;
  right: -2px;
  bottom: -2px;
  width: 21px;
  height: 21px;
  border-radius: var(--cn-radius-pill);
  background: var(--cn-success);
  color: var(--cn-wood-950);
  border: 2px solid var(--cn-bg-canvas);
  font-size: 11px;
  font-weight: 900;
  display: grid;
  place-items: center;
}

.active-crest {
  position: absolute;
  top: -24px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--cn-teal-500);
  color: var(--cn-wood-950);
  font-size: 9.5px;
  font-weight: 900;
  letter-spacing: 0.08em;
  padding: 3px 9px;
  border-radius: var(--cn-radius-pill);
  white-space: nowrap;
  pointer-events: none;
}

.node-step-num {
  margin-top: 9px;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--cn-text-muted);
}

.node-title {
  margin-top: 2px;
  font-size: var(--cn-text-sm);
  font-weight: 800;
  color: var(--cn-text-primary);
}

.node-sub {
  margin-top: 2px;
  font-size: var(--cn-text-xs);
  color: var(--cn-text-muted);
  max-width: 150px;
  line-height: 1.3;
}

@media (max-width: 620px) {
  .pathway-rail { display: none; }
  .pathway-track {
    grid-template-columns: 1fr;
    gap: 14px;
  }
  .path-node {
    flex-direction: row;
    text-align: left;
    gap: 14px;
    padding: 8px 10px;
    border-radius: var(--cn-radius-sm);
    background: var(--cn-bg-surface);
    border: 1px solid var(--cn-border-subtle);
  }
  .medal-btn { width: 54px; height: 54px; flex-shrink: 0; }
  .active-crest { top: -11px; left: 27px; }
  .node-step-num { margin-top: 0; }
  .node-sub { max-width: none; }
}

.study-actions {
  display: flex;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 8px;
}

.cta-btn {
  min-height: var(--cn-touch-min);
  border: 0;
  border-radius: var(--cn-radius-md);
  padding: 0 20px;
  font-family: inherit;
  font-size: var(--cn-text-sm);
  font-weight: 800;
  cursor: pointer;
  transition: transform var(--cn-dur-instant) var(--cn-ease-snap), background-color var(--cn-dur-fast) var(--cn-ease-standard);
}

.cta-btn:active {
  transform: translateY(2px);
}

.cta-primary {
  background: var(--cn-action-primary-bg);
  color: var(--cn-action-primary-text);
  box-shadow: var(--cn-shadow-tactile-primary);
}

.cta-primary:hover {
  background: var(--cn-action-primary-hover);
}

.cta-secondary {
  background: var(--cn-action-secondary-bg);
  color: var(--cn-action-secondary-text);
  border: 1px solid var(--cn-action-secondary-border);
}

.chapter-dots {
  display: flex;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 16px;
}

.chapter-pill {
  min-height: var(--cn-touch-min);
  border: 1px solid var(--cn-border-default);
  background: var(--cn-bg-surface-elevated);
  color: var(--cn-text-secondary);
  border-radius: var(--cn-radius-pill);
  padding: 0 14px;
  font-family: inherit;
  font-size: var(--cn-text-xs);
  font-weight: 700;
  cursor: pointer;
  transition: all var(--cn-dur-fast) var(--cn-ease-standard);
}

.chapter-pill:hover {
  border-color: var(--cn-border-teal);
  color: var(--cn-text-primary);
}

.chapter-pill.is-active {
  background: var(--cn-bg-surface-teal);
  border-color: var(--cn-border-teal);
  color: var(--cn-text-primary);
}

@media (prefers-reduced-motion: reduce) {
  .medal-btn.is-current { animation: none; }
  *, *::before, *::after { transition-duration: 0.01ms !important; }
}
"""

_COURSE_JS = """
const ICONS = {
  learn: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
  drill: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
  sparring: '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><line x1="19" y1="21" x2="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" y1="14" x2="9" y2="18"/><line x1="7" y1="17" x2="4" y2="20"/><line x1="3" y1="19" x2="5" y2="21"/></svg>',
  quiz: '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 18h20v2H2z"/><path d="M4 15l2-9 6 4 6-4 2 9z"/></svg>',
  lock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M18 8h-1V6a5 5 0 0 0-10 0v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2Zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm3.1-9H8.9V6a3.1 3.1 0 0 1 6.2 0v2Z"/></svg>',
  prev: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
  next: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
};

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const expandedStateMap = new WeakMap();

export default function (component) {
  const { data, parentElement, setTriggerValue } = component;
  const root = parentElement.querySelector("#atelier-root");
  if (!root || !data || !data.chapter) return;

  const keyForChapter = `${data.openingId}:${data.chapter.id}`;
  let localState = expandedStateMap.get(parentElement);
  if (!localState || localState.chapterKey !== keyForChapter) {
    const defaultExpanded = data.chapter.studies.find((s) => s.expanded)?.id || data.chapter.studies[0]?.id || null;
    localState = { chapterKey: keyForChapter, expandedId: defaultExpanded };
    expandedStateMap.set(parentElement, localState);
  }

  function emit(payload) {
    setTriggerValue("action", { ...payload, ts: Date.now() + Math.random() });
  }

  function render() {
    const ch = data.chapter;
    const opProg = data.openingProgress || { mastered_studies: 0, total_studies: 0, quizzes_done: 0, total_chapters: 0, percent: 0 };
    const gam = data.gamification || null;
    const colorIcon = data.color === "w" ? "♔" : "♚";
    const avatarHtml = data.logoUri ? `<img src="${esc(data.logoUri)}" alt="ChessNuts">` : colorIcon;
    const colorLabel = data.color === "w" ? "Répertoire Blancs" : "Répertoire Noirs";

    const circum = 2 * Math.PI * 22;
    const dashOffset = circum * (1 - (opProg.percent || 0) / 100);

    const hudGamHtml = gam
      ? `
        <div class="hud-rank" title="${esc(gam.xp)} XP · ${esc(gam.rank.elo_range || '')}">
          <div class="hud-rank-top">
            <span>${esc(gam.rank.icon)} ${esc(gam.rank.title)}</span>
            <span>${esc(gam.rank.elo_range || ('Stade ' + gam.rank.level))}</span>
          </div>
          <div class="hud-rank-bar"><div class="hud-rank-fill" style="width:${gam.rank_percent}%"></div></div>
        </div>
        <div class="hud-pill" title="Tes ChessNuts gagnées (monnaie de Gland Pion)">
          🌰 <strong>${gam.chessnuts_balance ?? 0}</strong>
        </div>
        <div class="hud-pill is-streak" title="Série quotidienne (record : ${gam.streak_best} j)">
          🔥 <strong>${gam.streak_current} j</strong>
        </div>
        <div class="hud-pill" title="Bocal à Gaffes : pièces sauvées cette semaine">
          🫙 <strong>${gam.blunder_jar?.week_saved ?? 0}</strong>
        </div>
      `
      : "";

    const studiesHtml = ch.studies
      .map((study) => {
        const isExpanded = study.id === localState.expandedId;
        const chevCls = study.mastered ? "study-chevron is-mastered" : "study-chevron";
        const chevSym = study.mastered ? "✓" : isExpanded ? "−" : "+";

        const miniDotsHtml = study.steps
          .map((st) => {
            const cls = st.done ? "mini-dot is-done" : st.isCurrent && st.unlocked ? "mini-dot is-current" : "mini-dot";
            return `<span class="${cls}" title="${esc(st.label)}"></span>`;
          })
          .join("");

        let bodyHtml = "";
        if (isExpanded) {
          const railSegs = [0, 1, 2]
            .map((segIdx) => {
              const prevDone = study.steps[segIdx]?.done;
              const nextCur = study.steps[segIdx + 1]?.isCurrent && study.steps[segIdx + 1]?.unlocked;
              const cls = prevDone && study.steps[segIdx + 1]?.done ? "rail-seg is-lit" : prevDone || nextCur ? "rail-seg is-active" : "rail-seg";
              return `<div class="${cls}"></div>`;
            })
            .join("");

          const nodesHtml = study.steps
            .map((step, idx) => {
              let cls = "is-locked";
              if (step.isCurrent && step.unlocked) cls = "is-current";
              else if (step.done) cls = "is-done";
              else if (step.unlocked) cls = "is-open";

              const iconSvg = step.unlocked ? (ICONS[step.id] || ICONS.learn) : ICONS.lock;
              const crest = step.isCurrent && step.unlocked ? '<span class="active-crest">EN COURS</span>' : "";
              const checkSeal = step.done ? '<span class="medal-check">✓</span>' : "";

              return `
                <div class="path-node">
                  <button
                    type="button"
                    class="medal-btn ${cls}"
                    data-launch-step="${esc(step.id)}"
                    data-study-id="${esc(study.id)}"
                    data-chapter-id="${esc(ch.id)}"
                    ${step.unlocked ? "" : "disabled"}
                    title="${esc(step.label)} — ${esc(step.subtitle)}"
                  >
                    ${crest}
                    ${iconSvg}
                    ${checkSeal}
                  </button>
                  <div>
                    <div class="node-step-num">ÉTAPE 0${idx + 1}</div>
                    <div class="node-title">${esc(step.label)}</div>
                    <div class="node-sub">${esc(step.subtitle)}</div>
                  </div>
                </div>
              `;
            })
            .join("");

          const activeStep =
            study.steps.find((st) => st.isCurrent && st.unlocked) ||
            study.steps.find((st) => st.unlocked) ||
            study.steps[0];

          bodyHtml = `
            <div class="study-body">
              <p class="study-summary">${esc(study.summary)} · <strong>${study.movesCount} coups clés</strong></p>
              <div class="pathway-wrap">
                <div class="pathway-rail">${railSegs}</div>
                <div class="pathway-track">${nodesHtml}</div>
              </div>
              <div class="study-actions">
                <button
                  type="button"
                  class="cta-btn cta-primary"
                  data-launch-step="${esc(activeStep.id)}"
                  data-study-id="${esc(study.id)}"
                  data-chapter-id="${esc(ch.id)}"
                >
                  Poursuivre : ${esc(activeStep.label)} →
                </button>
                ${
                  activeStep.id !== "learn"
                    ? `<button type="button" class="cta-btn cta-secondary" data-launch-step="learn" data-study-id="${esc(study.id)}" data-chapter-id="${esc(ch.id)}">Revoir la ligne</button>`
                    : ""
                }
              </div>
            </div>
          `;
        }

        return `
          <div class="study-block ${isExpanded ? "is-expanded" : ""}">
            <button type="button" class="study-bar" data-toggle-study="${esc(study.id)}">
              <span class="study-tag">ÉTUDE ${study.number}</span>
              <span class="study-name">${esc(study.title)}</span>
              <span class="mini-dots" aria-hidden="true">${miniDotsHtml}</span>
              <span class="${chevCls}">${chevSym}</span>
            </button>
            ${bodyHtml}
          </div>
        `;
      })
      .join("");

    const chapterPillsHtml = (data.chaptersNav || [])
      .map((item) => {
        const activeCls = item.index === data.chapterIndex ? "is-active" : "";
        const tick = item.done ? " 👑" : ` (${item.drilled}/${item.total})`;
        return `<button type="button" class="chapter-pill ${activeCls}" data-chapter-idx="${item.index}">Ch. ${item.number} · ${esc(item.title)}${tick}</button>`;
      })
      .join("");

    root.innerHTML = `
      <div class="atelier-top">
        <div class="atelier-brand">
          <div class="atelier-crest">${avatarHtml}</div>
          <div>
            <h3 class="atelier-title">${esc(data.openingName)}</h3>
            <p class="atelier-sub">${colorLabel} · ${opProg.mastered_studies}/${opProg.total_studies} études maîtrisées · ${opProg.quizzes_done}/${opProg.total_chapters} quiz validés</p>
          </div>
        </div>
        <div class="atelier-hud">
          ${hudGamHtml}
          <div class="ring-wrap" title="Progression de cette ouverture : ${opProg.percent}%">
            <svg viewBox="0 0 54 54">
              <defs>
                <linearGradient id="atelierRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#e07a3f" />
                  <stop offset="100%" stop-color="#f5d78e" />
                </linearGradient>
              </defs>
              <circle class="ring-bg" cx="27" cy="27" r="22" />
              <circle class="ring-fg" cx="27" cy="27" r="22" stroke-dasharray="${circum.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}" />
            </svg>
            <span class="ring-label">${opProg.percent}%</span>
          </div>
        </div>
      </div>

      <div class="chapter-stage">
        <button type="button" class="nav-arrow" data-nav-delta="-1" ${data.chapterIndex <= 0 ? "disabled" : ""} aria-label="Chapitre précédent">
          ${ICONS.prev}
        </button>

        <div class="chapter-card">
          <div class="chapter-banner">
            <div class="chapter-kicker">CHAPITRE ${ch.number} SUR ${data.chapterCount}</div>
            <h4 class="chapter-title">${esc(ch.title)}</h4>
            <p class="chapter-subtitle">${esc(ch.subtitle)}</p>
          </div>
          <div class="studies-list">${studiesHtml}</div>
        </div>

        <button type="button" class="nav-arrow" data-nav-delta="1" ${data.chapterIndex >= data.chapterCount - 1 ? "disabled" : ""} aria-label="Chapitre suivant">
          ${ICONS.next}
        </button>
      </div>

      <div class="chapter-dots">${chapterPillsHtml}</div>
    `;

    root.querySelectorAll("[data-toggle-study]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-toggle-study");
        localState.expandedId = localState.expandedId === sid ? null : sid;
        render();
      });
    });

    root.querySelectorAll("[data-launch-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        emit({
          type: "launch",
          step: btn.getAttribute("data-launch-step"),
          studyId: btn.getAttribute("data-study-id"),
          chapterId: btn.getAttribute("data-chapter-id"),
          chapterIndex: data.chapterIndex,
        });
      });
    });

    root.querySelectorAll("[data-nav-delta]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        const delta = Number(btn.getAttribute("data-nav-delta"));
        const nextIdx = Math.max(0, Math.min(data.chapterCount - 1, data.chapterIndex + delta));
        emit({ type: "chapter", chapterIndex: nextIdx });
      });
    });

    root.querySelectorAll("[data-chapter-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextIdx = Number(btn.getAttribute("data-chapter-idx"));
        emit({ type: "chapter", chapterIndex: nextIdx });
      });
    });
  }

  render();
}
"""

_COURSE_COMPONENT = st.components.v2.component(
    "chessnuts_course_navigator",
    html=_COURSE_HTML,
    css=_COURSE_CSS,
    js=_COURSE_JS,
    isolate_styles=True,
)


def chessnuts_course_navigator(
    course_data: dict[str, Any],
    *,
    key: str = "chessnuts_course_nav",
    on_action_change: Callable[[], None] | None = None,
) -> dict[str, Any] | None:
    """Render the ChessNuts Course -> Chapter -> Study progression pathway and return any triggered action."""
    if on_action_change is None:
        on_action_change = lambda: None
    payload = {**course_data, "logoUri": _LOGO_DATA_URI}
    result = _COURSE_COMPONENT(
        data=payload,
        key=key,
        on_action_change=on_action_change,
    )
    return getattr(result, "action", None)


# Backward-compatible alias for legacy callers
chessly_course_navigator = chessnuts_course_navigator
