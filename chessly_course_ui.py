"""Chessly-inspired Course -> Chapter -> Study isometric path component (Streamlit CCv2)."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

import streamlit as st

_COURSE_HTML = """
<div id="chessly-root" class="course-shell"></div>
"""

_COURSE_CSS = """
:host {
  display: block;
  font-family: var(--st-font, system-ui, -apple-system, "Segoe UI", sans-serif);
}

* {
  box-sizing: border-box;
}

.course-shell {
  background: linear-gradient(165deg, #212a3a 0%, #19212f 100%);
  border: 1px solid #2d3b52;
  border-radius: 20px;
  padding: 20px 22px 24px;
  color: #eef4f8;
  box-shadow: 0 18px 40px rgba(8, 13, 22, 0.35);
}

.course-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}

.course-title-wrap {
  display: flex;
  align-items: center;
  gap: 14px;
}

.course-avatar {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: linear-gradient(135deg, #5348d9 0%, #372fa6 100%);
  border: 2px solid rgba(255, 255, 255, 0.14);
  display: grid;
  place-items: center;
  font-size: 26px;
  box-shadow: 0 8px 20px rgba(55, 47, 166, 0.45);
  flex-shrink: 0;
}

.course-name {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #ffffff;
}

.course-sub {
  margin: 3px 0 0;
  font-size: 12.5px;
  color: #9cb0c9;
}

.course-progress-box {
  min-width: 190px;
  flex: 0 1 240px;
}

.progress-meta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 700;
  color: #b7c8dd;
  margin-bottom: 6px;
}

.progress-track {
  height: 8px;
  border-radius: 999px;
  background: #101622;
  overflow: hidden;
  border: 1px solid #2b3950;
}

.progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #16a39a 0%, #38d6f0 100%);
  transition: width 260ms ease;
}

.chapter-stage {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr) 42px;
  gap: 12px;
  align-items: start;
}

@media (max-width: 640px) {
  .course-shell {
    padding: 14px;
  }
  .chapter-stage {
    grid-template-columns: 34px minmax(0, 1fr) 34px;
    gap: 8px;
  }
}

.nav-arrow {
  width: 42px;
  height: 46px;
  margin-top: 8px;
  border-radius: 12px;
  border: 1px solid #303d54;
  background: #253042;
  color: #d7e4f2;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease, transform 120ms ease;
}

.nav-arrow:hover:not(:disabled) {
  background: #2f3e56;
  border-color: #2aa3a5;
  transform: translateY(-1px);
}

.nav-arrow:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.chapter-card {
  background: #1c2433;
  border: 1.5px solid #136f73;
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 12px 32px rgba(6, 12, 20, 0.38);
}

.chapter-banner {
  background: linear-gradient(180deg, #0b5a55 0%, #094847 100%);
  padding: 16px 20px;
  text-align: center;
  border-bottom: 1px solid #14797b;
}

.chapter-kicker {
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-weight: 800;
  color: #8ee5dc;
  margin: 0 0 4px;
}

.chapter-title {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  color: #ffffff;
}

.chapter-subtitle {
  margin: 6px auto 0;
  max-width: 540px;
  font-size: 12.5px;
  color: #c5ece9;
  line-height: 1.4;
}

.studies-list {
  padding: 16px 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.study-block {
  border-radius: 13px;
  overflow: hidden;
}

.study-bar {
  width: 100%;
  border: 1px solid #166a78;
  background: linear-gradient(90deg, #0c566b 0%, #0f6277 100%);
  color: #ffffff;
  border-radius: 12px;
  padding: 11px 14px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  text-align: left;
  transition: filter 140ms ease, border-color 140ms ease;
}

.study-bar:hover {
  filter: brightness(1.08);
  border-color: #36c5d8;
}

.study-bar.is-expanded {
  background: linear-gradient(90deg, #0a5449 0%, #0b6054 100%);
  border-color: #1da592;
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
}

.study-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 8px;
  background: rgba(56, 214, 240, 0.18);
  border: 1px solid rgba(56, 214, 240, 0.28);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #aaf3ff;
  white-space: nowrap;
}

.study-bar.is-expanded .study-tag {
  background: rgba(45, 224, 195, 0.2);
  border-color: rgba(45, 224, 195, 0.36);
  color: #9fffe9;
}

.study-name {
  font-size: 14.5px;
  font-weight: 750;
  color: #ffffff;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
}

.study-status {
  width: 24px;
  height: 24px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 900;
  background: rgba(255, 255, 255, 0.14);
  color: #dbe8f5;
}

.study-status.is-mastered {
  background: #4fe3f7;
  color: #0b2633;
  box-shadow: 0 0 12px rgba(79, 227, 247, 0.45);
}

.study-body {
  background: radial-gradient(circle at 50% 42%, rgba(25, 134, 146, 0.18), rgba(21, 29, 42, 0.96) 72%);
  border: 1px solid #165e61;
  border-top: 0;
  border-bottom-left-radius: 13px;
  border-bottom-right-radius: 13px;
  padding: 16px 18px 20px;
}

.study-summary {
  margin: 0 auto 14px;
  max-width: 520px;
  text-align: center;
  font-size: 13px;
  color: #b7cae0;
  line-height: 1.45;
}

.iso-stage {
  position: relative;
  width: min(100%, 420px);
  margin: 12px auto 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 18px 0 8px;
}

.iso-row {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  gap: 24px;
}

.iso-row.shift-left {
  transform: translateX(-34px);
}

.iso-row.shift-right {
  transform: translateX(34px);
}

@media (max-width: 480px) {
  .iso-row.shift-left { transform: translateX(-18px); }
  .iso-row.shift-right { transform: translateX(18px); }
}

.node-slot {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
}

.node-slot.label-left {
  flex-direction: row-reverse;
  text-align: right;
}

.diamond-btn {
  position: relative;
  width: 78px;
  height: 54px;
  border: 0;
  background: transparent;
  padding: 0;
  cursor: pointer;
  flex-shrink: 0;
  transition: transform 150ms ease, filter 150ms ease;
}

.diamond-btn:hover:not(:disabled) {
  transform: translateY(-3px) scale(1.04);
}

.diamond-btn:disabled {
  cursor: not-allowed;
}

.diamond-plate {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}

.diamond-shape {
  width: 52px;
  height: 52px;
  border-radius: 12px;
  transform: rotate(45deg) skew(-14deg, -14deg);
  transition: box-shadow 160ms ease, background 160ms ease;
}

/* Completed tile (bright cyan like Chessly) */
.diamond-btn.is-done .diamond-shape {
  background: linear-gradient(135deg, #6ef2ff 0%, #24c6e6 100%);
  border: 2px solid #a8f8ff;
  box-shadow: 0 7px 0 #1084a1, 0 12px 22px rgba(36, 198, 230, 0.35);
}

/* Current active tile ("VOUS ÊTES ICI" — dark teal with cyan glow) */
.diamond-btn.is-current .diamond-shape {
  background: linear-gradient(135deg, #223544 0%, #192836 100%);
  border: 2.5px solid #28d3be;
  box-shadow: 0 7px 0 #117a74, 0 0 28px rgba(45, 224, 210, 0.65);
}

/* Unlocked but not current/done */
.diamond-btn.is-open .diamond-shape {
  background: linear-gradient(135deg, #223244 0%, #1a2736 100%);
  border: 2px solid #249e98;
  box-shadow: 0 7px 0 #126163, 0 10px 18px rgba(0, 0, 0, 0.32);
}

/* Locked tile (frosted slate) */
.diamond-btn.is-locked .diamond-shape {
  background: linear-gradient(135deg, #3c4658 0%, #2c3545 100%);
  border: 2px solid #4e5a70;
  box-shadow: 0 7px 0 #1d2430;
  opacity: 0.85;
}

.diamond-icon {
  position: relative;
  z-index: 2;
  display: grid;
  place-items: center;
  color: #ffffff;
  pointer-events: none;
  transform: translateY(-2px);
}

.diamond-btn.is-done .diamond-icon {
  color: #082d3b;
}

.diamond-btn.is-current .diamond-icon {
  color: #3be8d2;
}

.diamond-btn.is-open .diamond-icon {
  color: #4ce1c9;
}

.diamond-btn.is-locked .diamond-icon {
  color: #a8b5c9;
}

.here-pill {
  position: absolute;
  top: -26px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(90deg, #0e7d6c 0%, #12947f 100%);
  color: #ffffff;
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.08em;
  padding: 4px 10px;
  border-radius: 999px;
  white-space: nowrap;
  box-shadow: 0 6px 16px rgba(10, 140, 122, 0.55);
  border: 1px solid #40e8d0;
  z-index: 5;
  pointer-events: none;
}

.step-caption {
  min-width: 145px;
  max-width: 195px;
}

.step-title {
  font-size: 13.5px;
  font-weight: 800;
  color: #eef6ff;
  display: flex;
  align-items: center;
  gap: 6px;
}

.node-slot.label-left .step-title {
  justify-content: flex-end;
}

.step-sub {
  font-size: 11.5px;
  color: #8da4be;
  margin-top: 2px;
}

.step-badge-done {
  font-size: 11px;
  color: #5be8fa;
  font-weight: 900;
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
  padding: 10px 18px;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 800;
  cursor: pointer;
  transition: transform 120ms ease, filter 120ms ease;
}

.cta-btn:hover {
  transform: translateY(-1px);
  filter: brightness(1.07);
}

.cta-primary {
  background: linear-gradient(90deg, #16b8a2 0%, #27d3dc 100%);
  color: #07222b;
  box-shadow: 0 6px 18px rgba(32, 203, 198, 0.32);
}

.cta-secondary {
  background: #273549;
  color: #dce9f7;
  border: 1px solid #3c4f6b;
}

.chapter-dots {
  display: flex;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 16px;
}

.chapter-pill {
  border: 1px solid #304057;
  background: #222d3f;
  color: #a9bdd4;
  border-radius: 999px;
  padding: 6px 12px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 140ms ease;
}

.chapter-pill:hover {
  border-color: #29b3b8;
  color: #ffffff;
}

.chapter-pill.is-active {
  background: #0d5e5d;
  border-color: #36d7ce;
  color: #ffffff;
}
"""

_COURSE_JS = """
const ICONS = {
  learn: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>',
  drill: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11"/><path d="M21 21l-1-1"/><path d="M3 3l1 1"/><path d="M18 22l4-4"/><path d="M2 6l4-4"/><path d="M3 10l7-7"/><path d="M14 21l7-7"/></svg>',
  sparring: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><line x1="19" y1="21" x2="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" y1="14" x2="9" y2="18"/><line x1="7" y1="17" x2="4" y2="20"/><line x1="3" y1="19" x2="5" y2="21"/></svg>',
  quiz: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
  lock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M18 8h-1V6a5 5 0 0 0-10 0v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2Zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm3.1-9H8.9V6a3.1 3.1 0 0 1 6.2 0v2Z"/></svg>',
  book: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15ZM6.5 19A.5.5 0 0 0 6 19.5a.5.5 0 0 0 .5.5H20v-1H6.5Z"/></svg>',
  prev: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
  next: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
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
  const root = parentElement.querySelector("#chessly-root");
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
    const opProg = data.openingProgress || { mastered_studies: 0, total_studies: 0, percent: 0 };
    const colorIcon = data.color === "w" ? "♔" : "♚";
    const colorLabel = data.color === "w" ? "Répertoire Blancs" : "Répertoire Noirs";

    const studiesHtml = ch.studies
      .map((study) => {
        const isExpanded = study.id === localState.expandedId;
        const statusClass = study.mastered ? "study-status is-mastered" : "study-status";
        const statusSymbol = study.mastered ? "✓" : isExpanded ? "−" : "+";

        let bodyHtml = "";
        if (isExpanded) {
          const stepsRows = study.steps
            .map((step, idx) => {
              const rowShift = idx % 2 === 0 ? "shift-left" : "shift-right";
              const slotDir = idx % 2 === 0 ? "label-right" : "label-left";
              let tileState = "is-locked";
              if (step.isCurrent && step.unlocked) tileState = "is-current";
              else if (step.done) tileState = "is-done";
              else if (step.unlocked) tileState = "is-open";

              const iconSvg = step.unlocked ? (ICONS[step.id] || ICONS.learn) : ICONS.lock;
              const hereBadge = step.isCurrent && step.unlocked ? '<div class="here-pill">VOUS ÊTES ICI</div>' : "";
              const doneMark = step.done ? '<span class="step-badge-done">✓</span>' : "";

              return `
                <div class="iso-row ${rowShift}">
                  <div class="node-slot ${slotDir}">
                    <button
                      type="button"
                      class="diamond-btn ${tileState}"
                      data-launch-step="${esc(step.id)}"
                      data-study-id="${esc(study.id)}"
                      data-chapter-id="${esc(ch.id)}"
                      ${step.unlocked ? "" : "disabled"}
                      title="${esc(step.label)} — ${esc(step.subtitle)}"
                    >
                      ${hereBadge}
                      <span class="diamond-plate"><span class="diamond-shape"></span></span>
                      <span class="diamond-icon">${iconSvg}</span>
                    </button>
                    <div class="step-caption">
                      <div class="step-title">${esc(step.label)} ${doneMark}</div>
                      <div class="step-sub">${esc(step.subtitle)}</div>
                    </div>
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
              <p class="study-summary">${esc(study.summary)} · <strong>${study.movesCount} coups</strong></p>
              <div class="iso-stage">${stepsRows}</div>
              <div class="study-actions">
                <button
                  type="button"
                  class="cta-btn cta-primary"
                  data-launch-step="${esc(activeStep.id)}"
                  data-study-id="${esc(study.id)}"
                  data-chapter-id="${esc(ch.id)}"
                >
                  Lancer : ${esc(activeStep.label)} →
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
          <div class="study-block">
            <button
              type="button"
              class="study-bar ${isExpanded ? "is-expanded" : ""}"
              data-toggle-study="${esc(study.id)}"
            >
              <span class="study-tag">${ICONS.book} ÉTUDE ${study.number}</span>
              <span class="study-name">${esc(study.title)}</span>
              <span class="${statusClass}">${statusSymbol}</span>
            </button>
            ${bodyHtml}
          </div>
        `;
      })
      .join("");

    const chapterPillsHtml = (data.chaptersNav || [])
      .map((item) => {
        const activeCls = item.index === data.chapterIndex ? "is-active" : "";
        const tick = item.done ? " 🏆" : ` (${item.drilled}/${item.total})`;
        return `<button type="button" class="chapter-pill ${activeCls}" data-chapter-idx="${item.index}">Ch. ${item.number} · ${esc(item.title)}${tick}</button>`;
      })
      .join("");

    root.innerHTML = `
      <div class="course-header">
        <div class="course-title-wrap">
          <div class="course-avatar">${colorIcon}</div>
          <div>
            <h3 class="course-name">${esc(data.openingName)}</h3>
            <p class="course-sub">${colorLabel} · ${opProg.mastered_studies}/${opProg.total_studies} études maîtrisées · ${opProg.quizzes_done}/${opProg.total_chapters} quiz validés</p>
          </div>
        </div>
        <div class="course-progress-box">
          <div class="progress-meta"><span>Progression du cours</span><span>${opProg.percent}%</span></div>
          <div class="progress-track"><div class="progress-fill" style="width:${opProg.percent}%"></div></div>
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
    """Render the Chessly-style Course -> Chapter -> Study path and return any triggered action."""
    if on_action_change is None:
        on_action_change = lambda: None
    result = _CHESSLY_COURSE_COMPONENT(
        data=course_data,
        key=key,
        on_action_change=on_action_change,
    )
    return getattr(result, "action", None)
