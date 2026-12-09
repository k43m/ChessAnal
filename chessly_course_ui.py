"""Original Obsidian & Burnished Gold Atelier progression tree component (Streamlit CCv2)."""

from __future__ import annotations

import base64
from collections.abc import Callable
from pathlib import Path
from typing import Any

import streamlit as st

_LOGO_ICON_PATH = Path(__file__).parent / "mobile" / "icon-192.png"


def _load_logo_data_uri() -> str:
    if not _LOGO_ICON_PATH.is_file():
        return ""
    encoded = base64.b64encode(_LOGO_ICON_PATH.read_bytes()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


_LOGO_DATA_URI = _load_logo_data_uri()

_COURSE_HTML = """
<div id="atelier-root" class="atelier-shell"></div>
"""

_COURSE_CSS = """
:host {
  display: block;
  font-family: var(--st-font, system-ui, -apple-system, "Segoe UI", sans-serif);
}

* {
  box-sizing: border-box;
}

@keyframes emberPulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(232, 168, 76, 0.45), 0 8px 22px rgba(224, 122, 63, 0.32); }
  50% { box-shadow: 0 0 0 8px rgba(232, 168, 76, 0), 0 10px 26px rgba(224, 122, 63, 0.48); }
}

.atelier-shell {
  position: relative;
  background:
    radial-gradient(ellipse at 12% 0%, rgba(232, 184, 90, 0.11), transparent 52%),
    radial-gradient(ellipse at 92% 100%, rgba(224, 122, 63, 0.09), transparent 50%),
    linear-gradient(165deg, #171310 0%, #110e0c 100%);
  border: 1px solid #3c3024;
  border-radius: 22px;
  padding: 22px 24px 24px;
  color: #f6efe2;
  box-shadow: 0 22px 48px rgba(6, 4, 2, 0.5);
  overflow: hidden;
}

.atelier-shell::before {
  content: "";
  position: absolute;
  top: 0;
  left: 8%;
  right: 8%;
  height: 2px;
  background: linear-gradient(90deg, transparent, #e8b85a 35%, #f5d78e 50%, #e07a3f 65%, transparent);
  opacity: 0.85;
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
  border-bottom: 1px solid rgba(232, 184, 90, 0.14);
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
  border-radius: 16px;
  background: linear-gradient(145deg, #2d2319 0%, #1d1610 100%);
  border: 1.5px solid #c99a45;
  display: grid;
  place-items: center;
  font-size: 26px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(245, 215, 142, 0.3);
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
  font-size: 21px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #faf4e8;
}

.atelier-sub {
  margin: 4px 0 0;
  font-size: 12.5px;
  color: #b7a690;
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
  border-radius: 12px;
  background: rgba(255, 245, 225, 0.045);
  border: 1px solid rgba(232, 184, 90, 0.22);
  font-size: 12.5px;
  font-weight: 750;
  color: #f3e6cf;
}

.hud-pill strong {
  color: #f3cb74;
}

.hud-pill.is-streak strong {
  color: #f29452;
}

.hud-rank {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 155px;
  padding: 7px 12px;
  border-radius: 12px;
  background: linear-gradient(145deg, rgba(232, 184, 90, 0.11), rgba(224, 122, 63, 0.06));
  border: 1px solid rgba(232, 184, 90, 0.28);
}

.hud-rank-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  font-weight: 800;
  color: #f7e4b6;
}

.hud-rank-bar {
  height: 5px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.42);
  overflow: hidden;
}

.hud-rank-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #e07a3f, #e8b85a, #f5df9c);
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
  stroke: rgba(232, 184, 90, 0.16);
  stroke-width: 5;
}

.ring-fg {
  fill: none;
  stroke: url(#atelierRingGrad);
  stroke-width: 5;
  stroke-linecap: round;
  transition: stroke-dashoffset 320ms ease;
}

.ring-label {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 850;
  color: #f5d78e;
}

/* Chapter Navigation Stage */
.chapter-stage {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) 40px;
  gap: 12px;
  align-items: start;
}

@media (max-width: 680px) {
  .atelier-shell {
    padding: 15px 14px 18px;
  }
  .chapter-stage {
    grid-template-columns: 32px minmax(0, 1fr) 32px;
    gap: 8px;
  }
}

.nav-arrow {
  width: 40px;
  height: 44px;
  margin-top: 12px;
  border-radius: 12px;
  border: 1px solid #3f3327;
  background: #221b16;
  color: #e9d7b9;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: all 140ms ease;
}

.nav-arrow:hover:not(:disabled) {
  background: #2e241c;
  border-color: #d4a34a;
  color: #fff6e5;
  transform: translateY(-1px);
}

.nav-arrow:disabled {
  opacity: 0.28;
  cursor: not-allowed;
}

.chapter-card {
  background: linear-gradient(180deg, #1f1914 0%, #171310 100%);
  border: 1px solid #443527;
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.36);
}

.chapter-banner {
  background:
    radial-gradient(circle at 50% -20%, rgba(232, 184, 90, 0.16), transparent 68%),
    linear-gradient(180deg, #2b2118 0%, #201812 100%);
  padding: 16px 20px 15px;
  text-align: center;
  border-bottom: 1px solid rgba(232, 184, 90, 0.2);
}

.chapter-kicker {
  display: inline-block;
  font-size: 10.5px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  font-weight: 850;
  color: #e8b85a;
  background: rgba(232, 184, 90, 0.1);
  border: 1px solid rgba(232, 184, 90, 0.25);
  padding: 3px 10px;
  border-radius: 999px;
  margin-bottom: 7px;
}

.chapter-title {
  margin: 0;
  font-size: 18.5px;
  font-weight: 800;
  color: #fcf7ee;
}

.chapter-subtitle {
  margin: 6px auto 0;
  max-width: 580px;
  font-size: 12.5px;
  color: #cbbba5;
  line-height: 1.45;
}

.studies-list {
  padding: 16px 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.study-block {
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid #352b22;
  background: #1a1511;
  transition: border-color 160ms ease;
}

.study-block.is-expanded {
  border-color: rgba(232, 184, 90, 0.5);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.34);
}

.study-bar {
  width: 100%;
  border: 0;
  background: linear-gradient(90deg, #251e18 0%, #1e1813 100%);
  color: #f6efe2;
  padding: 12px 15px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  text-align: left;
  font-family: inherit;
  transition: background 140ms ease;
}

.study-bar:hover {
  background: linear-gradient(90deg, #2e241b 0%, #241d17 100%);
}

.study-block.is-expanded .study-bar {
  background: linear-gradient(90deg, #32261a 0%, #251c14 100%);
  border-bottom: 1px solid rgba(232, 184, 90, 0.22);
}

.study-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 8px;
  background: rgba(232, 184, 90, 0.12);
  border: 1px solid rgba(232, 184, 90, 0.28);
  font-size: 10.5px;
  font-weight: 850;
  letter-spacing: 0.08em;
  color: #f0c975;
  white-space: nowrap;
}

.study-name {
  font-size: 14.5px;
  font-weight: 750;
  color: #fbf5ea;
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
  border-radius: 999px;
  background: #3b3127;
  border: 1px solid #574838;
}

.mini-dot.is-done {
  background: #e8b85a;
  border-color: #f6dc9b;
  box-shadow: 0 0 6px rgba(232, 184, 90, 0.55);
}

.mini-dot.is-current {
  background: #e07a3f;
  border-color: #f4a261;
}

.study-chevron {
  width: 26px;
  height: 26px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 900;
  background: rgba(255, 245, 225, 0.08);
  color: #d9c9b2;
}

.study-chevron.is-mastered {
  background: linear-gradient(135deg, #56c288, #3b9c69);
  color: #0b2416;
  box-shadow: 0 0 10px rgba(86, 194, 136, 0.4);
}

/* Expanded Illuminated Pathway (Constellation / Horizontal Skill Trail) */
.study-body {
  background:
    radial-gradient(circle at 50% 35%, rgba(232, 184, 90, 0.08), transparent 65%),
    #15110e;
  padding: 18px 20px 20px;
}

.study-summary {
  margin: 0 auto 20px;
  max-width: 600px;
  text-align: center;
  font-size: 13px;
  color: #cbbba5;
  line-height: 1.5;
}

.study-summary strong {
  color: #f3cb74;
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
  background: repeating-linear-gradient(90deg, #4b3d30 0 6px, transparent 6px 12px);
  border-radius: 999px;
}

.rail-seg.is-lit {
  background: linear-gradient(90deg, #e8b85a, #f5d88e);
  box-shadow: 0 0 12px rgba(232, 184, 90, 0.55);
}

.rail-seg.is-active {
  background: linear-gradient(90deg, #e8b85a 0%, #e07a3f 70%, #4b3d30 100%);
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
  border-radius: 999px;
  border: 2px solid #4d3f31;
  background: #201a15;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: transform 160ms ease, filter 160ms ease, border-color 160ms ease;
}

.medal-btn::after {
  content: "";
  position: absolute;
  inset: 5px;
  border-radius: 999px;
  border: 1px solid rgba(255, 245, 225, 0.12);
  pointer-events: none;
}

.medal-btn:hover:not(:disabled) {
  transform: translateY(-3px) scale(1.05);
}

.medal-btn:disabled {
  cursor: not-allowed;
}

.medal-btn.is-done {
  background: linear-gradient(145deg, #f3d280 0%, #d49d3b 100%);
  border-color: #fbe6ab;
  color: #211508;
  box-shadow: 0 8px 20px rgba(212, 157, 59, 0.36);
}

.medal-btn.is-done::after {
  border-color: rgba(33, 21, 8, 0.22);
}

.medal-btn.is-current {
  background: linear-gradient(145deg, #2e2219 0%, #1d1510 100%);
  border: 2.5px solid #e89b49;
  color: #f6c46e;
  animation: emberPulse 2.3s infinite;
}

.medal-btn.is-open {
  background: linear-gradient(145deg, #282018 0%, #1c1611 100%);
  border-color: #9e7a43;
  color: #e4c17a;
}

.medal-btn.is-locked {
  background: #1b1714;
  border-color: #383028;
  color: #776a5d;
  opacity: 0.78;
}

.medal-check {
  position: absolute;
  right: -2px;
  bottom: -2px;
  width: 21px;
  height: 21px;
  border-radius: 999px;
  background: #52b788;
  color: #0b2416;
  border: 2px solid #15110e;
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
  background: linear-gradient(90deg, #d96b34 0%, #e8a748 100%);
  color: #1c1106;
  font-size: 9.5px;
  font-weight: 900;
  letter-spacing: 0.08em;
  padding: 3px 9px;
  border-radius: 999px;
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(224, 122, 63, 0.45);
  pointer-events: none;
}

.node-step-num {
  margin-top: 9px;
  font-size: 10px;
  font-weight: 850;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #a9957b;
}

.node-title {
  margin-top: 2px;
  font-size: 13px;
  font-weight: 800;
  color: #f8f1e4;
}

.node-sub {
  margin-top: 2px;
  font-size: 11px;
  color: #9f8e79;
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
    border-radius: 12px;
    background: rgba(255, 245, 225, 0.025);
    border: 1px solid rgba(232, 184, 90, 0.1);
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
  border: 0;
  border-radius: 11px;
  padding: 10px 20px;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 850;
  cursor: pointer;
  transition: transform 120ms ease, filter 120ms ease;
}

.cta-btn:hover {
  transform: translateY(-1px);
  filter: brightness(1.06);
}

.cta-primary {
  background: linear-gradient(90deg, #e07a3f 0%, #e8b85a 100%);
  color: #1b1207;
  box-shadow: 0 8px 20px rgba(224, 145, 65, 0.34);
}

.cta-secondary {
  background: #272019;
  color: #ebdcc5;
  border: 1px solid #493b2d;
}

.chapter-dots {
  display: flex;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 16px;
}

.chapter-pill {
  border: 1px solid #3d3226;
  background: #1f1914;
  color: #baa992;
  border-radius: 999px;
  padding: 6px 13px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 750;
  cursor: pointer;
  transition: all 140ms ease;
}

.chapter-pill:hover {
  border-color: #d4a34a;
  color: #fff6e5;
}

.chapter-pill.is-active {
  background: linear-gradient(90deg, rgba(224, 122, 63, 0.24), rgba(232, 184, 90, 0.24));
  border-color: #e8b85a;
  color: #fff5df;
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

_CHESSLY_COURSE_COMPONENT = st.components.v2.component(
    "chessanal_chessly_course",
    html=_COURSE_HTML,
    css=_COURSE_CSS,
    js=_COURSE_JS,
    isolate_styles=True,
)


def chessly_course_navigator(
    course_data: dict[str, Any],
    *,
    key: str = "chessly_course_nav",
    on_action_change: Callable[[], None] | None = None,
) -> dict[str, Any] | None:
    """Render the Atelier Course -> Chapter -> Study progression pathway and return any triggered action."""
    if on_action_change is None:
        on_action_change = lambda: None
    payload = {**course_data, "logoUri": _LOGO_DATA_URI}
    result = _CHESSLY_COURSE_COMPONENT(
        data=payload,
        key=key,
        on_action_change=on_action_change,
    )
    return getattr(result, "action", None)
