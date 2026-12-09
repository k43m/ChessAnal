import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

const $ = (id) => document.getElementById(id);
const HISTORY_KEY = "chessanal-opening-history";
const SYNC_CONFIG_KEY = "chessanal-sync-config";
const DEFAULT_SYNC_PROFILE = "HK43M";
const GITHUB_API = "https://api.github.com";
let syncInFlight = false;
let syncDebounceTimer = null;

let library = null;
let openingsById = new Map();
let game = null;
let session = null;
let selectedSquare = null;
let mini = null;
let miniSelected = null;
let pointerDrag = null;
let suppressClick = false;
let childMode = localStorage.getItem("chessanal-child-mode") === "true" || new URLSearchParams(location.search).get("junior") === "1";
let totalStars = Number(localStorage.getItem("chessanal-stars") || 0);
let activeSetupTab = "course";
const courseUiState = { chapterByOpening: {}, expandedByChapter: {}, unlockAll: false };
let nextStepAction = null;

const COURSE_ICONS = {
  learn: '<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>',
  drill: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11"/><path d="M21 21l-1-1"/><path d="M3 3l1 1"/><path d="M18 22l4-4"/><path d="M2 6l4-4"/><path d="M3 10l7-7"/><path d="M14 21l7-7"/></svg>',
  sparring: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><line x1="19" y1="21" x2="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" y1="14" x2="9" y2="18"/><line x1="7" y1="17" x2="4" y2="20"/><line x1="3" y1="19" x2="5" y2="21"/></svg>',
  quiz: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
  lock: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M18 8h-1V6a5 5 0 0 0-10 0v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2Zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm3.1-9H8.9V6a3.1 3.1 0 0 1 6.2 0v2Z"/></svg>',
};

function escHtml(v) {
  return String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function fenKey(fen) {
  return fen.split(" ").slice(0, 3).join(" ");
}

function eloBand(elo) {
  if (elo < 1000) return "low";
  if (elo < 1400) return "mid";
  return "high";
}

function eloDescription(elo) {
  if (elo < 1000) return "Bibliothèque de réponses classiques débutant (< 1000 ELO)";
  if (elo < 1400) return "Bibliothèque de réponses classiques club (< 1400 ELO)";
  return "Réponses théoriques avancées (>= 1400 ELO)";
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return { version: 2, mistakes: {}, sessions: [], courseProgress: { studies: {}, chapters: {} } };
    const parsed = JSON.parse(raw);
    return {
      version: 2,
      mistakes: parsed.mistakes || {},
      sessions: parsed.sessions || [],
      courseProgress: {
        studies: parsed.courseProgress?.studies || {},
        chapters: parsed.courseProgress?.chapters || {},
      },
    };
  } catch {
    return { version: 2, mistakes: {}, sessions: [], courseProgress: { studies: {}, chapters: {} } };
  }
}

function getStudyProgress(history, studyId) {
  const raw = history.courseProgress?.studies?.[studyId] || {};
  return { learn: Boolean(raw.learn), drill: Boolean(raw.drill), sparring: Boolean(raw.sparring) };
}

function getChapterProgress(history, chapter) {
  const studies = chapter.studies || [];
  let drilled = 0;
  for (const st of studies) {
    if (getStudyProgress(history, st.id).drill) drilled++;
  }
  const quiz = Boolean(history.courseProgress?.chapters?.[chapter.id]?.quiz);
  return {
    total: studies.length,
    drilled,
    quiz,
    quizUnlocked: studies.length > 0 && drilled >= studies.length,
  };
}

function getOpeningProgress(history, opening) {
  const chapters = opening.chapters || [];
  let totalStudies = 0;
  let masteredStudies = 0;
  let quizzesDone = 0;
  for (const ch of chapters) {
    const cp = getChapterProgress(history, ch);
    totalStudies += cp.total;
    masteredStudies += cp.drilled;
    if (cp.quiz) quizzesDone++;
  }
  const totalUnits = totalStudies + chapters.length;
  const doneUnits = masteredStudies + quizzesDone;
  return {
    totalStudies,
    masteredStudies,
    totalChapters: chapters.length,
    quizzesDone,
    percent: totalUnits ? Math.round((doneUnits / totalUnits) * 100) : 0,
  };
}

function markStudyStep(studyId, step) {
  const history = loadHistory();
  const entry = history.courseProgress.studies[studyId] || { learn: false, drill: false, sparring: false };
  entry[step] = true;
  if (step === "drill") entry.learn = true;
  entry.updatedAt = new Date().toISOString();
  history.courseProgress.studies[studyId] = entry;
  saveHistory(history);
}

function markChapterQuiz(chapterId) {
  const history = loadHistory();
  history.courseProgress.chapters[chapterId] = { quiz: true, updatedAt: new Date().toISOString() };
  saveHistory(history);
}

function findStudyById(opening, studyId) {
  if (!opening?.chapters || !studyId) return null;
  for (const ch of opening.chapters) {
    const st = (ch.studies || []).find((s) => s.id === studyId);
    if (st) return { chapter: ch, study: st };
  }
  return null;
}

function renderCourseView() {
  const root = $("course-root");
  if (!root || !library) return;
  const openingId = $("course-opening")?.value || library.openings[0]?.id;
  const opening = openingsById.get(openingId);
  if (!opening || !opening.chapters?.length) return;

  const history = loadHistory();
  const chapters = opening.chapters;
  const rawIdx = courseUiState.chapterByOpening[opening.id] ?? 0;
  const chIdx = Math.max(0, Math.min(rawIdx, chapters.length - 1));
  courseUiState.chapterByOpening[opening.id] = chIdx;

  const ch = chapters[chIdx];
  const chProg = getChapterProgress(history, ch);
  const opProg = getOpeningProgress(history, opening);
  const chKey = `${opening.id}:${ch.id}`;
  if (!(chKey in courseUiState.expandedByChapter)) {
    const firstTodo = ch.studies.find((s) => !getStudyProgress(history, s.id).drill) || ch.studies[0];
    courseUiState.expandedByChapter[chKey] = firstTodo?.id || null;
  }
  const expandedId = courseUiState.expandedByChapter[chKey];
  const unlockAll = courseUiState.unlockAll;

  const studiesHtml = ch.studies
    .map((study) => {
      const sp = getStudyProgress(history, study.id);
      const isExp = study.id === expandedId;
      const statusCls = sp.drill ? "c-study-status is-mastered" : "c-study-status";
      const statusSym = sp.drill ? "✓" : isExp ? "−" : "+";

      let bodyHtml = "";
      if (isExp) {
        const steps = [
          { id: "learn", label: "Découvrir", sub: "Ligne guidée + flèches", done: sp.learn, unlocked: true },
          { id: "drill", label: "Drill mémoire", sub: "Sans erreur", done: sp.drill, unlocked: unlockAll || sp.learn },
          { id: "sparring", label: "Sparring", sub: "Milieu de jeu (6 coups)", done: sp.sparring, unlocked: unlockAll || sp.drill },
          {
            id: "quiz",
            label: "Quiz du chapitre",
            sub: chProg.quizUnlocked || unlockAll ? `Mélange des ${chProg.total} études` : `Maîtrise ${chProg.drilled}/${chProg.total} études`,
            done: chProg.quiz,
            unlocked: unlockAll || chProg.quizUnlocked,
          },
        ];
        const currentStep = !sp.learn
          ? "learn"
          : !sp.drill
            ? "drill"
            : !sp.sparring
              ? "sparring"
              : (chProg.quizUnlocked || unlockAll) && !chProg.quiz
                ? "quiz"
                : "done";

        const rowsHtml = steps
          .map((step, idx) => {
            const isCur = step.id === currentStep && step.unlocked;
            const tileCls = isCur ? "is-current" : step.done ? "is-done" : step.unlocked ? "is-open" : "is-locked";
            const shift = idx % 2 === 0 ? "shift-left" : "shift-right";
            const dir = idx % 2 === 0 ? "label-right" : "label-left";
            const icon = step.unlocked ? COURSE_ICONS[step.id] : COURSE_ICONS.lock;
            return `
              <div class="c-iso-row ${shift}">
                <div class="c-node-slot ${dir}">
                  <button type="button" class="c-diamond ${tileCls}" data-launch="${step.id}" data-study="${escHtml(study.id)}" data-chapter="${escHtml(ch.id)}" ${step.unlocked ? "" : "disabled"}>
                    ${isCur ? '<span class="c-here-pill">VOUS ÊTES ICI</span>' : ""}
                    <span class="c-diamond-plate"><span class="c-diamond-shape"></span></span>
                    <span class="c-diamond-icon">${icon}</span>
                  </button>
                  <div class="c-step-cap">
                    <div class="c-step-title">${escHtml(step.label)}${step.done ? " ✓" : ""}</div>
                    <div class="c-step-sub">${escHtml(step.sub)}</div>
                  </div>
                </div>
              </div>
            `;
          })
          .join("");

        const primaryStep = steps.find((s) => s.id === currentStep && s.unlocked) || steps.find((s) => s.unlocked) || steps[0];
        bodyHtml = `
          <div class="c-study-body">
            <p class="c-study-summary">${escHtml(study.summary)} · <strong>${study.user_moves_count || Math.floor(study.moves.length / 2)} coups</strong></p>
            <div class="c-iso-stage">${rowsHtml}</div>
            <div class="c-cta-row">
              <button type="button" class="c-cta-primary" data-launch="${primaryStep.id}" data-study="${escHtml(study.id)}" data-chapter="${escHtml(ch.id)}">Lancer : ${escHtml(primaryStep.label)} →</button>
              ${primaryStep.id !== "learn" ? `<button type="button" class="c-cta-secondary" data-launch="learn" data-study="${escHtml(study.id)}" data-chapter="${escHtml(ch.id)}">Revoir la ligne</button>` : ""}
            </div>
          </div>
        `;
      }

      return `
        <div>
          <button type="button" class="c-study-bar ${isExp ? "is-expanded" : ""}" data-toggle-study="${escHtml(study.id)}">
            <span class="c-study-tag">ÉTUDE ${study.number}</span>
            <span class="c-study-name">${escHtml(study.title)}</span>
            <span class="${statusCls}">${statusSym}</span>
          </button>
          ${bodyHtml}
        </div>
      `;
    })
    .join("");

  const pillsHtml = chapters
    .map((item, idx) => {
      const cp = getChapterProgress(history, item);
      const tick = cp.quiz ? " 🏆" : ` (${cp.drilled}/${cp.total})`;
      return `<button type="button" class="c-ch-pill ${idx === chIdx ? "is-active" : ""}" data-ch-idx="${idx}">Ch. ${item.number}${tick}</button>`;
    })
    .join("");

  root.innerHTML = `
    <div class="c-head">
      <div class="c-avatar">${opening.color === "w" ? "♔" : "♚"}</div>
      <div>
        <h3 class="c-title">${escHtml(opening.name)}</h3>
        <p class="c-sub">${opProg.masteredStudies}/${opProg.totalStudies} études maîtrisées · ${opProg.quizzesDone}/${opProg.totalChapters} quiz 🏆</p>
      </div>
    </div>
    <div class="c-prog-wrap">
      <div class="c-prog-meta"><span>Progression du cours</span><span>${opProg.percent}%</span></div>
      <div class="c-prog-track"><div class="c-prog-fill" style="width:${opProg.percent}%"></div></div>
    </div>
    <div class="c-ch-nav">
      <button type="button" class="c-arrow" data-ch-delta="-1" ${chIdx <= 0 ? "disabled" : ""} aria-label="Chapitre précédent">‹</button>
      <div class="c-ch-card">
        <div class="c-ch-banner">
          <div class="c-ch-kicker">CHAPITRE ${ch.number} SUR ${chapters.length}</div>
          <h4 class="c-ch-title">${escHtml(ch.title)}</h4>
          <p class="c-ch-sub">${escHtml(ch.subtitle)}</p>
        </div>
        <div class="c-studies">${studiesHtml}</div>
      </div>
      <button type="button" class="c-arrow" data-ch-delta="1" ${chIdx >= chapters.length - 1 ? "disabled" : ""} aria-label="Chapitre suivant">›</button>
    </div>
    <div class="c-ch-pills">${pillsHtml}</div>
  `;

  root.querySelectorAll("[data-toggle-study]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sid = btn.dataset.toggleStudy;
      courseUiState.expandedByChapter[chKey] = expandedId === sid ? null : sid;
      renderCourseView();
    });
  });
  root.querySelectorAll("[data-ch-delta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      courseUiState.chapterByOpening[opening.id] = Math.max(0, Math.min(chapters.length - 1, chIdx + Number(btn.dataset.chDelta)));
      renderCourseView();
    });
  });
  root.querySelectorAll("[data-ch-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      courseUiState.chapterByOpening[opening.id] = Number(btn.dataset.chIdx);
      renderCourseView();
    });
  });
  root.querySelectorAll("[data-launch]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      const step = btn.dataset.launch;
      const sid = btn.dataset.study;
      const cid = btn.dataset.chapter;
      const chapter = chapters.find((c) => c.id === cid);
      const study = chapter?.studies?.find((s) => s.id === sid);
      if (step === "learn" && chapter && study) startLearn(opening, chapter, study);
      else if (step === "drill" && chapter && study) {
        startDrill(opening, {
          elo: Number($("elo").value || 1100),
          targetMoves: study.user_moves_count || Math.floor(study.moves.length / 2),
          targetVariationId: study.id,
          forcedMoves: study.moves,
          studyId: study.id,
          chapterId: chapter.id,
        });
      } else if (step === "sparring" && chapter && study) startSparring(opening, chapter, study);
      else if (step === "quiz" && chapter) startChapterQuiz(opening, chapter);
    });
  });
}

function saveHistory(history, { skipSync = false } = {}) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  if (!skipSync) scheduleAutoSync();
}

function sanitizeSyncProfile(profile) {
  const cleaned = String(profile || "").trim().replace(/[^A-Za-z0-9_-]+/g, "");
  return cleaned || DEFAULT_SYNC_PROFILE;
}

function gistFilename(profile) {
  return `chessanal-progress-${sanitizeSyncProfile(profile).toLowerCase()}.json`;
}

function loadSyncConfig() {
  try {
    const raw = localStorage.getItem(SYNC_CONFIG_KEY);
    if (!raw) return { token: "", profile: DEFAULT_SYNC_PROFILE, gistId: "", lastSync: "", dirty: false };
    const parsed = JSON.parse(raw);
    return {
      token: String(parsed.token || "").trim(),
      profile: sanitizeSyncProfile(parsed.profile),
      gistId: String(parsed.gistId || "").trim(),
      lastSync: String(parsed.lastSync || ""),
      dirty: Boolean(parsed.dirty),
    };
  } catch {
    return { token: "", profile: DEFAULT_SYNC_PROFILE, gistId: "", lastSync: "", dirty: false };
  }
}

function saveSyncConfig(cfg) {
  const next = {
    token: String(cfg.token || "").trim(),
    profile: sanitizeSyncProfile(cfg.profile),
    gistId: String(cfg.gistId || "").trim(),
    lastSync: String(cfg.lastSync || ""),
    dirty: Boolean(cfg.dirty),
  };
  localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(next));
  return next;
}

function toCanonicalHistory(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const mistakes = {};
  for (const [k, v] of Object.entries(src.mistakes || {})) {
    if (!v || typeof v !== "object") continue;
    const openingId = v.opening_id ?? v.openingId ?? "";
    const fKey = v.fen_key ?? v.fenKey ?? "";
    const key = k || `${openingId}::${fKey}`;
    mistakes[key] = {
      key,
      opening_id: openingId,
      opening_name: v.opening_name ?? v.openingName ?? "",
      variation_id: v.variation_id !== undefined ? v.variation_id : (v.variationId ?? null),
      variation_label: v.variation_label ?? v.variationLabel ?? "Ligne principale",
      fen: v.fen ?? "",
      fen_key: fKey,
      user_color: v.user_color ?? v.userColor ?? "w",
      moves_san: [...(v.moves_san ?? v.movesSan ?? [])],
      moves_uci: [...(v.moves_uci ?? v.movesUci ?? [])],
      played_san: v.played_san ?? v.playedSan ?? "",
      best_uci: v.best_uci ?? v.bestUci ?? "",
      best_san: v.best_san ?? v.bestSan ?? "",
      note: v.note ?? "",
      elo: Number(v.elo ?? 1100),
      loss_cp: v.loss_cp !== undefined ? v.loss_cp : (v.lossCp ?? null),
      mistakes_count: Number(v.mistakes_count ?? v.mistakesCount ?? 1),
      rework_successes: Number(v.rework_successes ?? v.reworkSuccesses ?? 0),
      mastered: Boolean(v.mastered),
      last_seen: String(v.last_seen ?? v.lastSeen ?? ""),
      last_reviewed: String(v.last_reviewed ?? v.lastReviewed ?? ""),
    };
  }
  const sessions = (src.sessions || []).filter((s) => s && typeof s === "object").map((s) => {
    const total = Number(s.total_moves ?? s.totalMoves ?? 0);
    const firstTry = Number(s.first_try_correct ?? s.firstTryCorrect ?? 0);
    const errs = Number(s.mistakes_count ?? s.mistakesCount ?? 0);
    const acc = s.accuracy !== undefined ? Number(s.accuracy) : (total ? Math.round((firstTry / total) * 100) : 0);
    return {
      date: String(s.date ?? ""),
      opening_id: s.opening_id ?? s.openingId ?? "",
      opening_name: s.opening_name ?? s.openingName ?? "",
      variation_id: s.variation_id !== undefined ? s.variation_id : (s.variationId ?? null),
      variation_label: s.variation_label ?? s.variationLabel ?? "Ligne principale",
      elo: Number(s.elo ?? 1100),
      total_moves: total,
      first_try_correct: firstTry,
      mistakes_count: errs,
      accuracy: acc,
      mastered: Boolean(s.mastered ?? (errs === 0 && total > 0)),
    };
  });
  const cpSrc = src.course_progress ?? src.courseProgress ?? {};
  const studies = {};
  for (const [sid, sv] of Object.entries(cpSrc.studies || {})) {
    if (!sv || typeof sv !== "object") continue;
    studies[sid] = {
      learn: Boolean(sv.learn),
      drill: Boolean(sv.drill),
      sparring: Boolean(sv.sparring),
      updated_at: String(sv.updated_at ?? sv.updatedAt ?? ""),
    };
  }
  const chapters = {};
  for (const [cid, cv] of Object.entries(cpSrc.chapters || {})) {
    if (!cv || typeof cv !== "object") continue;
    chapters[cid] = {
      quiz: Boolean(cv.quiz),
      updated_at: String(cv.updated_at ?? cv.updatedAt ?? ""),
    };
  }
  return { version: 2, mistakes, sessions, course_progress: { studies, chapters } };
}

function fromCanonicalHistory(canon) {
  const c = toCanonicalHistory(canon);
  const mistakes = {};
  for (const [k, m] of Object.entries(c.mistakes)) {
    mistakes[k] = {
      key: m.key,
      openingId: m.opening_id,
      openingName: m.opening_name,
      variationId: m.variation_id,
      variationLabel: m.variation_label,
      fen: m.fen,
      fenKey: m.fen_key,
      userColor: m.user_color,
      movesSan: m.moves_san,
      movesUci: m.moves_uci,
      playedSan: m.played_san,
      bestUci: m.best_uci,
      bestSan: m.best_san,
      note: m.note,
      elo: m.elo,
      mistakesCount: m.mistakes_count,
      reworkSuccesses: m.rework_successes,
      mastered: m.mastered,
      lastSeen: m.last_seen,
      lastReviewed: m.last_reviewed,
    };
  }
  const sessions = c.sessions.map((s) => ({
    date: s.date,
    openingId: s.opening_id,
    openingName: s.opening_name,
    variationId: s.variation_id,
    variationLabel: s.variation_label,
    elo: s.elo,
    totalMoves: s.total_moves,
    firstTryCorrect: s.first_try_correct,
    mistakesCount: s.mistakes_count,
    accuracy: s.accuracy,
    mastered: s.mastered,
  }));
  const studies = {};
  for (const [sid, sv] of Object.entries(c.course_progress.studies)) {
    studies[sid] = { learn: sv.learn, drill: sv.drill, sparring: sv.sparring, updatedAt: sv.updated_at };
  }
  const chapters = {};
  for (const [cid, cv] of Object.entries(c.course_progress.chapters)) {
    chapters[cid] = { quiz: cv.quiz, updatedAt: cv.updated_at };
  }
  return { version: 2, mistakes, sessions, courseProgress: { studies, chapters } };
}

function maxIso(a, b) {
  const sa = String(a || ""), sb = String(b || "");
  return sa >= sb ? sa : sb;
}

function mergeCanonicalHistories(localRaw, remoteRaw) {
  const local = toCanonicalHistory(localRaw);
  const remote = toCanonicalHistory(remoteRaw);

  const studies = {};
  for (const sid of new Set([...Object.keys(local.course_progress.studies), ...Object.keys(remote.course_progress.studies)])) {
    const ls = local.course_progress.studies[sid] || {};
    const rs = remote.course_progress.studies[sid] || {};
    const drill = Boolean(ls.drill) || Boolean(rs.drill);
    studies[sid] = {
      learn: Boolean(ls.learn) || Boolean(rs.learn) || drill,
      drill,
      sparring: Boolean(ls.sparring) || Boolean(rs.sparring),
      updated_at: maxIso(ls.updated_at, rs.updated_at),
    };
  }

  const chapters = {};
  for (const cid of new Set([...Object.keys(local.course_progress.chapters), ...Object.keys(remote.course_progress.chapters)])) {
    const lc = local.course_progress.chapters[cid] || {};
    const rc = remote.course_progress.chapters[cid] || {};
    chapters[cid] = {
      quiz: Boolean(lc.quiz) || Boolean(rc.quiz),
      updated_at: maxIso(lc.updated_at, rc.updated_at),
    };
  }

  const mistakes = {};
  for (const key of new Set([...Object.keys(local.mistakes), ...Object.keys(remote.mistakes)])) {
    const lm = local.mistakes[key];
    const rm = remote.mistakes[key];
    if (lm && !rm) { mistakes[key] = { ...lm }; continue; }
    if (rm && !lm) { mistakes[key] = { ...rm }; continue; }
    const lTs = maxIso(lm.last_seen, lm.last_reviewed);
    const rTs = maxIso(rm.last_seen, rm.last_reviewed);
    const newer = lTs >= rTs ? lm : rm;
    const older = lTs >= rTs ? rm : lm;
    mistakes[key] = {
      ...newer,
      mistakes_count: Math.max(lm.mistakes_count, rm.mistakes_count),
      rework_successes: Math.max(lm.rework_successes, rm.rework_successes),
      last_seen: maxIso(lm.last_seen, rm.last_seen),
      last_reviewed: maxIso(lm.last_reviewed, rm.last_reviewed),
      note: newer.note || older.note || "",
      variation_id: newer.variation_id || older.variation_id || null,
    };
  }

  const combined = [...local.sessions, ...remote.sessions].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const seen = new Set();
  const sessions = [];
  for (const s of combined) {
    const sig = `${String(s.date || "").slice(0, 19)}|${s.opening_id}|${s.variation_label}|${s.total_moves}|${s.mistakes_count}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    sessions.push(s);
    if (sessions.length >= 100) break;
  }

  return { version: 2, mistakes, sessions, course_progress: { studies, chapters } };
}

function updateSyncUi({ message = "", state = "" } = {}) {
  const cfg = loadSyncConfig();
  const btn = $("sync-btn");
  const statusEl = $("sync-status");
  if ($("sync-profile") && !$("sync-profile").matches(":focus")) $("sync-profile").value = cfg.profile;
  if ($("sync-token") && !$("sync-token").matches(":focus")) $("sync-token").value = cfg.token;
  if ($("sync-now")) $("sync-now").hidden = !cfg.token;
  if ($("sync-disconnect")) $("sync-disconnect").hidden = !cfg.token;

  if (btn) {
    btn.classList.remove("is-synced", "is-pending", "is-error");
    if (state === "error") {
      btn.classList.add("is-error");
      btn.textContent = "☁️ Erreur";
    } else if (!cfg.token) {
      btn.textContent = "☁️ Sync";
    } else if (cfg.dirty || !navigator.onLine) {
      btn.classList.add("is-pending");
      btn.textContent = "☁️ En attente";
    } else {
      btn.classList.add("is-synced");
      btn.textContent = "☁️ OK";
    }
  }
  if (statusEl) {
    if (message) {
      statusEl.textContent = message;
    } else if (!cfg.token) {
      statusEl.textContent = "Non configurée — synchronise ton Parcours et tes erreurs via un GitHub Gist privé.";
    } else if (cfg.dirty && !navigator.onLine) {
      statusEl.textContent = `Profil ${cfg.profile} · Hors ligne (synchronisation auto dès le retour du réseau).`;
    } else if (cfg.lastSync) {
      const hhmm = new Date(cfg.lastSync).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
      statusEl.textContent = `Connecté (${cfg.profile}) · Dernière sync à ${hhmm}.`;
    } else {
      statusEl.textContent = `Profil ${cfg.profile} prêt à synchroniser.`;
    }
  }
}

function githubHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

async function extractGistJson(gistObj, filename, headers) {
  const fileEntry = gistObj?.files?.[filename];
  if (!fileEntry) return null;
  if (fileEntry.truncated && fileEntry.raw_url) {
    const rawResp = await fetch(fileEntry.raw_url, { headers });
    if (!rawResp.ok) throw new Error(`HTTP ${rawResp.status}`);
    return await rawResp.json();
  }
  if (!fileEntry.content || !fileEntry.content.trim()) return null;
  try {
    return JSON.parse(fileEntry.content);
  } catch {
    return null;
  }
}

async function syncWithGist({ quiet = false } = {}) {
  const cfg = loadSyncConfig();
  if (!cfg.token) {
    updateSyncUi();
    return false;
  }
  if (!navigator.onLine) {
    saveSyncConfig({ ...cfg, dirty: true });
    updateSyncUi({ state: "pending" });
    return false;
  }
  if (syncInFlight) return false;
  syncInFlight = true;
  if (!quiet) updateSyncUi({ message: "Synchronisation avec GitHub Gist…" });

  try {
    const headers = githubHeaders(cfg.token);
    const filename = gistFilename(cfg.profile);
    const localCanon = toCanonicalHistory(loadHistory());
    let resolvedId = cfg.gistId;
    let remoteRaw = null;
    let created = false;

    if (resolvedId) {
      const resp = await fetch(`${GITHUB_API}/gists/${encodeURIComponent(resolvedId)}`, { headers });
      if (resp.ok) {
        const gistObj = await resp.json();
        remoteRaw = await extractGistJson(gistObj, filename, headers);
        if (remoteRaw === null) resolvedId = "";
      } else if (resp.status === 401 || resp.status === 403) {
        throw new Error("AUTH");
      } else {
        resolvedId = "";
      }
    }

    if (!resolvedId) {
      const listResp = await fetch(`${GITHUB_API}/gists?per_page=100`, { headers });
      if (listResp.status === 401 || listResp.status === 403) throw new Error("AUTH");
      if (!listResp.ok) throw new Error(`HTTP ${listResp.status}`);
      const list = await listResp.json();
      const match = list.find((g) => g.files && filename in g.files);
      if (match) {
        const fullResp = await fetch(`${GITHUB_API}/gists/${encodeURIComponent(match.id)}`, { headers });
        if (!fullResp.ok) throw new Error(`HTTP ${fullResp.status}`);
        const gistObj = await fullResp.json();
        resolvedId = gistObj.id;
        remoteRaw = (await extractGistJson(gistObj, filename, headers)) || {};
      } else {
        const now = new Date().toISOString();
        const payload = { ...localCanon, profile: cfg.profile, updated_at: now };
        const createResp = await fetch(`${GITHUB_API}/gists`, {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({
            description: `ChessAnal Sync (${cfg.profile})`,
            public: false,
            files: { [filename]: { content: JSON.stringify(payload, null, 2) } },
          }),
        });
        if (createResp.status === 401 || createResp.status === 403) throw new Error("AUTH");
        if (!createResp.ok) throw new Error(`HTTP ${createResp.status}`);
        const createdObj = await createResp.json();
        resolvedId = createdObj.id;
        remoteRaw = payload;
        created = true;
      }
    }

    const mergedCanon = mergeCanonicalHistories(localCanon, remoteRaw);
    const remoteCanon = toCanonicalHistory(remoteRaw);
    const now = new Date().toISOString();

    saveHistory(fromCanonicalHistory(mergedCanon), { skipSync: true });

    if (!created && JSON.stringify(mergedCanon) !== JSON.stringify(remoteCanon)) {
      const payload = { ...mergedCanon, profile: cfg.profile, updated_at: now };
      const patchResp = await fetch(`${GITHUB_API}/gists/${encodeURIComponent(resolvedId)}`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          files: { [filename]: { content: JSON.stringify(payload, null, 2) } },
        }),
      });
      if (!patchResp.ok) throw new Error(`HTTP ${patchResp.status}`);
    }

    saveSyncConfig({ ...cfg, gistId: resolvedId, lastSync: now, dirty: false });
    updateSyncUi();
    renderCourseView();
    renderReworkList();
    return true;
  } catch (err) {
    const isAuth = err?.message === "AUTH";
    const msg = isAuth
      ? "Token GitHub invalide ou sans droit `gist`."
      : "Synchronisation impossible (hors ligne ou erreur réseau).";
    saveSyncConfig({ ...cfg, dirty: true });
    updateSyncUi({ message: msg, state: isAuth ? "error" : "pending" });
    return false;
  } finally {
    syncInFlight = false;
  }
}

function scheduleAutoSync() {
  const cfg = loadSyncConfig();
  if (!cfg.token) return;
  saveSyncConfig({ ...cfg, dirty: true });
  updateSyncUi();
  if (syncDebounceTimer) window.clearTimeout(syncDebounceTimer);
  syncDebounceTimer = window.setTimeout(() => {
    syncDebounceTimer = null;
    syncWithGist({ quiet: true });
  }, 1200);
}

function mistakeKey(openingId, posKey) {
  return `${openingId}::${posKey}`;
}

function recordMistake(payload) {
  const history = loadHistory();
  const key = mistakeKey(payload.openingId, payload.fenKey);
  const prev = history.mistakes[key];
  const now = new Date().toISOString();
  history.mistakes[key] = {
    key,
    openingId: payload.openingId,
    openingName: payload.openingName,
    variationId: payload.variationId || prev?.variationId || null,
    variationLabel: payload.variationLabel || prev?.variationLabel || "Ligne principale",
    fen: payload.fen,
    fenKey: payload.fenKey,
    userColor: payload.userColor,
    movesSan: [...payload.movesSan],
    movesUci: [...payload.movesUci],
    playedSan: payload.playedSan,
    bestUci: payload.bestUci,
    bestSan: payload.bestSan,
    note: payload.note || prev?.note || "",
    elo: payload.elo,
    mistakesCount: (prev?.mistakesCount || 0) + 1,
    reworkSuccesses: prev?.reworkSuccesses || 0,
    mastered: false,
    lastSeen: now,
  };
  saveHistory(history);
}

function recordReworkSuccess(openingId, posKey) {
  const history = loadHistory();
  const key = mistakeKey(openingId, posKey);
  if (!history.mistakes[key]) return false;
  history.mistakes[key].reworkSuccesses = (history.mistakes[key].reworkSuccesses || 0) + 1;
  history.mistakes[key].mastered = true;
  history.mistakes[key].lastReviewed = new Date().toISOString();
  saveHistory(history);
  return true;
}

function recordSessionSummary(s) {
  const history = loadHistory();
  history.sessions.unshift({
    date: new Date().toISOString(),
    openingId: s.opening.id,
    openingName: s.opening.name,
    variationLabel: s.variationLabel,
    elo: s.elo,
    totalMoves: s.userMoves,
    firstTryCorrect: s.firstTryCorrect,
    mistakesCount: s.mistakesCount,
    mastered: s.mistakesCount === 0 && s.userMoves > 0,
  });
  history.sessions = history.sessions.slice(0, 60);
  saveHistory(history);
}

function getUnmasteredMistakes() {
  const history = loadHistory();
  return Object.values(history.mistakes)
    .filter((item) => !item.mastered)
    .sort((a, b) => (b.mistakesCount - a.mistakesCount) || String(b.lastSeen).localeCompare(String(a.lastSeen)));
}

function weightedChoice(options, band) {
  const total = options.reduce((sum, opt) => sum + Math.max(1, Number(opt.weights?.[band] ?? 1)), 0);
  let r = Math.random() * total;
  for (const opt of options) {
    r -= Math.max(1, Number(opt.weights?.[band] ?? 1));
    if (r <= 0) return opt;
  }
  return options[options.length - 1];
}

function findVariationLabel(opening, varId) {
  if (!opening || !varId) return null;
  return opening.variations?.find((v) => v.id === varId)?.label || null;
}

function detectVariation(opening, movesUci) {
  if (!opening?.variations) return { id: null, label: "Ligne principale" };
  let best = null;
  let bestLen = 0;
  for (const v of opening.variations) {
    let common = 0;
    while (common < movesUci.length && common < v.moves.length && movesUci[common] === v.moves[common]) common++;
    if (common > bestLen) {
      bestLen = common;
      best = v;
    }
  }
  if (best && bestLen >= 2) return { id: best.id, label: best.label };
  return { id: null, label: "Réponses classiques" };
}

function populateVariations() {
  const op = openingsById.get($("opening").value);
  const select = $("variation");
  select.innerHTML = "";
  select.add(new Option("Aléatoire (réponses classiques selon l'ELO)", ""));
  if (op?.variations) {
    for (const v of op.variations) select.add(new Option(v.label, v.id));
  }
  $("opening-desc").textContent = op?.description || "";
}

function renderReworkList() {
  const items = getUnmasteredMistakes();
  $("rework-badge").textContent = String(items.length);
  $("start-rework-all").hidden = items.length === 0;
  $("start-rework-all").textContent = `Réviser toutes les erreurs (${items.length})`;
  const history = loadHistory();
  $("clear-history").hidden = Object.keys(history.mistakes).length === 0 && history.sessions.length === 0;

  const container = $("rework-list");
  container.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "small-note";
    empty.textContent = "Aucune erreur enregistrée. Tes positions ratées apparaîtront ici pour les retravailler.";
    container.append(empty);
    return;
  }

  for (const item of items) {
    const card = document.createElement("div");
    card.className = "rework-card";

    const title = document.createElement("strong");
    title.textContent = `${item.openingName} · ${item.variationLabel}`;
    card.append(title);

    const meta = document.createElement("div");
    meta.className = "rework-meta";
    meta.textContent = `${item.elo} ELO · ${item.mistakesCount} erreur(s) · Dernière erreur : ${item.playedSan}`;
    card.append(meta);

    if (item.movesSan?.length) {
      const moves = document.createElement("div");
      moves.className = "rework-moves";
      moves.textContent = item.movesSan.join(" ");
      card.append(moves);
    }

    const actions = document.createElement("div");
    actions.className = "rework-actions";

    const btnPos = document.createElement("button");
    btnPos.type = "button";
    btnPos.className = "primary";
    btnPos.textContent = "Rejouer position";
    btnPos.addEventListener("click", () => startRework([item]));
    actions.append(btnPos);

    const btnLine = document.createElement("button");
    btnLine.type = "button";
    btnLine.className = "secondary";
    btnLine.textContent = "Depuis le début";
    btnLine.addEventListener("click", () => {
      const op = openingsById.get(item.openingId);
      if (op) {
        startDrill(op, {
          elo: item.elo || 1100,
          targetMoves: Math.max(6, Math.floor((item.movesUci?.length || 6) / 2) + 2),
          targetVariationId: item.variationId || null,
          forcedMoves: item.movesUci || null,
        });
      }
    });
    actions.append(btnLine);

    card.append(actions);
    container.append(card);
  }
}

function setSetupTab(tab) {
  activeSetupTab = tab;
  document.querySelectorAll(".tab").forEach((el) => el.classList.toggle("active", el.dataset.tab === tab));
  $("tab-course").hidden = tab !== "course";
  $("tab-train").hidden = tab !== "train";
  $("tab-rework").hidden = tab !== "rework";
  if (tab === "course") renderCourseView();
  if (tab === "rework") renderReworkList();
}

function applyMode() {
  document.body.classList.toggle("junior", childMode);
  document.title = childMode ? "ChessAnal Junior" : "ChessAnal";
  $("child-mode").setAttribute("aria-pressed", String(childMode));
  $("child-mode").textContent = childMode ? "Mode classique" : "Mode enfant 🌟";
  $("setup-eyebrow").textContent = childMode ? "MISSION DU JOUR" : "TON ENTRAÎNEMENT";
  $("setup-title").textContent = childMode ? "Quel mini-jeu choisis-tu ?" : "Travaille tes ouvertures.";
  $("intro-copy").textContent = childMode
    ? "Fais courir tes pions jusqu’à l’arrivée ou ramasse toutes les étoiles avec la dame !"
    : "Joue uniquement les meilleurs coups face aux réponses classiques (< 1400 ELO). Chaque erreur indique le coup manqué et s'enregistre pour être retravaillée.";
  $("opening-label-form").textContent = childMode ? "Choisis ton ouverture" : "Ouverture";
  $("limit-label").textContent = childMode ? "Combien de tes coups veux-tu essayer ?" : "Tes coups à entraîner";
  $("start").textContent = childMode ? "C'est parti !" : "Commencer";
  $("score-label").textContent = childMode ? "Étoiles" : "1er coup juste";
  $("progress-label").textContent = childMode ? "Coups du défi" : "Coups";
  $("continue").textContent = childMode ? "Continuer à jouer !" : "Continuer la partie";
  $("game-menu").hidden = !childMode;
  $("opening-setup").hidden = childMode;
  $("elo-wrap").hidden = childMode;
  $("variation-wrap").hidden = childMode;
  $("setup-tabs").hidden = childMode;
  $("stars-total").hidden = !childMode;
  $("stars-total").textContent = `⭐ Tes étoiles : ${totalStars}`;
  if (childMode) setSetupTab("train");
  else setSetupTab(activeSetupTab);
}

function pickSmartBotMove() {
  const legal = game.moves({ verbose: true });
  if (!legal.length) return null;
  const val = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const center = new Set(["d4", "e4", "d5", "e5"]);
  const scored = legal.map((mv) => {
    let score = 0;
    if (mv.captured) score += 10 * (val[mv.captured] || 1) - (val[mv.piece] || 1);
    if (center.has(mv.to)) score += 3;
    if (mv.san.includes("+")) score += 4;
    if (mv.san === "O-O" || mv.san === "O-O-O") score += 6;
    return { mv, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const pool = scored.slice(0, Math.min(3, scored.length));
  const chosen = pool[Math.floor(Math.random() * pool.length)].mv;
  return game.move(chosen.san);
}

function makeUciMove(uci) {
  const result = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return result;
}

function pickOpponentMove() {
  if (!session || session.mode !== "drill") return null;
  const ply = game.history().length;
  if (session.forcedMoves && ply < session.forcedMoves.length) {
    const forced = makeUciMove(session.forcedMoves[ply]);
    if (forced) return { move: forced, source: "Ligne à retravailler" };
  }
  const node = session.opening.nodes[fenKey(game.fen())];
  const oppList = node?.opponent || [];
  if (oppList.length) {
    let pool = oppList;
    if (session.targetVariationId) {
      const matching = oppList.filter((o) => o.variation_ids?.includes(session.targetVariationId));
      if (matching.length) pool = matching;
    }
    const chosen = weightedChoice(pool, eloBand(session.elo));
    const move = makeUciMove(chosen.uci);
    if (move) {
      const varIds = chosen.variation_ids || [];
      if (varIds.length === 1) {
        session.variationId = varIds[0];
        session.variationLabel = findVariationLabel(session.opening, varIds[0]) || chosen.label;
      } else if (chosen.label && !session.variationId) {
        session.variationLabel = chosen.label;
      }
      return { move, source: `Bibliothèque (${session.elo} ELO)` };
    }
  }
  if (session.phase === "game") {
    const move = pickSmartBotMove();
    if (move) return { move, source: "Bot local" };
  }
  return null;
}

function setNextStepButton(label, handler) {
  const btn = $("next-step-btn");
  nextStepAction = handler || null;
  if (label && handler) {
    btn.textContent = label;
    btn.hidden = false;
  } else {
    btn.hidden = true;
  }
}

function studyNoteForPly(opening, study, ply) {
  const direct = study?.notes?.[String(ply)];
  if (direct) return direct;
  return opening?.nodes?.[fenKey(game.fen())]?.note || "";
}

function startLearn(opening, chapter, study) {
  game = new Chess();
  const studyMoves = [...(study.moves || [])];
  const movesSan = [];
  const movesUci = [];
  let lastMove = null;

  if (opening.color === "b" && studyMoves.length) {
    const mv = makeUciMove(studyMoves[0]);
    if (mv) {
      movesSan.push(`1. ${mv.san}`);
      movesUci.push(studyMoves[0]);
      lastMove = studyMoves[0];
    }
  }

  const ply = game.history().length;
  const expectedUci = studyMoves[ply] || null;
  const expectedSan = expectedUci ? uciToSan(expectedUci) : "";
  const note = expectedUci ? studyNoteForPly(opening, study, ply) : "";

  session = {
    mode: "learn",
    opening,
    chapter,
    study,
    studyMoves,
    userColor: opening.color,
    userMoves: 0,
    targetMoves: study.user_moves_count || Math.floor(studyMoves.length / 2),
    movesSan,
    movesUci,
    lastMove,
    hintMove: expectedUci,
    wrongMove: null,
    expectedSan,
    phase: expectedUci ? "learn" : "complete",
    statusKind: "",
    statusText: expectedUci ? `Joue ${expectedSan} (${expectedUci.slice(0, 2)} → ${expectedUci.slice(2, 4)}). ${note}` : "Ligne complète.",
  };

  setNextStepButton(null, null);
  $("setup").hidden = true;
  $("trainer").hidden = false;
  $("continue").hidden = true;
  $("replay-btn").hidden = true;
  $("hint-btn").hidden = true;
  render();
}

function startSparring(opening, chapter, study) {
  game = new Chess();
  const movesSan = [];
  const movesUci = [];
  let lastMove = null;
  for (const uci of study.moves || []) {
    const turn = game.turn();
    const num = Number(game.fen().split(" ")[5] || 1);
    const mv = makeUciMove(uci);
    if (!mv) break;
    movesSan.push(formatMoveSan(turn, num, mv.san));
    movesUci.push(uci);
    lastMove = uci;
  }

  if (!game.isGameOver() && game.turn() !== opening.color) {
    const turn = game.turn();
    const num = Number(game.fen().split(" ")[5] || 1);
    const mv = pickSmartBotMove();
    if (mv) {
      const u = `${mv.from}${mv.to}${mv.promotion || ""}`;
      movesSan.push(formatMoveSan(turn, num, mv.san));
      movesUci.push(u);
      lastMove = u;
    }
  }

  session = {
    mode: "sparring",
    opening,
    chapter,
    study,
    userColor: opening.color,
    sparringMoves: 0,
    targetSparringMoves: 6,
    sparringValidated: false,
    movesSan,
    movesUci,
    lastMove,
    hintMove: null,
    wrongMove: null,
    phase: "sparring",
    statusKind: "",
    statusText: `Position issue de ${study.title}. Joue 6 coups contre le bot pour valider le Sparring !`,
  };

  setNextStepButton(null, null);
  $("setup").hidden = true;
  $("trainer").hidden = false;
  $("continue").hidden = true;
  $("replay-btn").hidden = false;
  $("hint-btn").hidden = true;
  render();
}

function initQuizRound(opening, study) {
  game = new Chess();
  const studyMoves = [...(study.moves || [])];
  const movesSan = [];
  const movesUci = [];
  let lastMove = null;
  if (opening.color === "b" && studyMoves.length) {
    const mv = makeUciMove(studyMoves[0]);
    if (mv) {
      movesSan.push(`1. ${mv.san}`);
      movesUci.push(studyMoves[0]);
      lastMove = studyMoves[0];
    }
  }
  return {
    study,
    studyMoves,
    totalUserMoves: study.user_moves_count || Math.floor(studyMoves.length / 2),
    userMoves: 0,
    movesSan,
    movesUci,
    lastMove,
  };
}

function startChapterQuiz(opening, chapter) {
  const queue = [...(chapter.studies || [])];
  if (!queue.length) return;
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  const firstRound = initQuizRound(opening, queue[0]);
  session = {
    mode: "quiz",
    opening,
    chapter,
    userColor: opening.color,
    elo: Number($("elo").value || 1100),
    queue,
    roundIndex: 0,
    roundsClean: 0,
    roundFailed: false,
    currentFailed: false,
    totalMistakes: 0,
    round: firstRound,
    movesSan: firstRound.movesSan,
    movesUci: firstRound.movesUci,
    lastMove: firstRound.lastMove,
    hintMove: null,
    wrongMove: null,
    phase: "quiz",
    statusKind: "",
    statusText: `Ligne 1/${queue.length} : identifie la réponse adverse et joue ton répertoire sans erreur !`,
  };

  setNextStepButton(null, null);
  $("setup").hidden = true;
  $("trainer").hidden = false;
  $("continue").hidden = true;
  $("replay-btn").hidden = true;
  $("hint-btn").hidden = true;
  render();
}

function startDrill(opening, options = {}) {
  const elo = options.elo ?? Number($("elo").value);
  const targetMoves = options.targetMoves ?? Number($("limit").value);
  const targetVariationId = options.targetVariationId ?? ($("variation").value || null);
  const forcedMoves = options.forcedMoves || null;
  const studyId = options.studyId || null;
  const chapterId = options.chapterId || null;

  game = new Chess();
  session = {
    mode: "drill",
    opening,
    studyId,
    chapterId,
    userColor: opening.color,
    elo,
    targetMoves,
    targetVariationId,
    forcedMoves,
    variationId: targetVariationId,
    variationLabel: findVariationLabel(opening, targetVariationId) || "Réponses classiques",
    userMoves: 0,
    firstTryCorrect: 0,
    mistakesCount: 0,
    currentFailed: false,
    earnedStars: 0,
    movesSan: [],
    movesUci: [],
    phase: "opening",
    hintMove: null,
    wrongMove: null,
    statusText: childMode ? "À toi de jouer : trouve le meilleur coup !" : "À toi de jouer : trouve le meilleur coup.",
    statusKind: "",
    lastMove: null,
    sessionSaved: false,
  };

  if (opening.color === "b") {
    const reply = pickOpponentMove();
    if (reply?.move) {
      session.movesSan.push(`1. ${reply.move.san}`);
      session.movesUci.push(`${reply.move.from}${reply.move.to}${reply.move.promotion || ""}`);
      session.lastMove = session.movesUci.at(-1);
    }
  }

  setNextStepButton(null, null);
  $("setup").hidden = true;
  $("trainer").hidden = false;
  $("continue").hidden = true;
  $("replay-btn").hidden = true;
  $("hint-btn").hidden = false;
  render();
}

function startRework(items) {
  if (!items.length) return;
  const first = items[0];
  game = new Chess(first.fen);
  session = {
    mode: "rework",
    queue: items.map((x) => ({ ...x })),
    index: 0,
    solvedClean: 0,
    opening: openingsById.get(first.openingId),
    userColor: first.userColor,
    elo: first.elo || 1100,
    variationLabel: first.variationLabel || "Ligne principale",
    currentFailed: false,
    movesSan: [...(first.movesSan || [])],
    movesUci: [...(first.movesUci || [])],
    phase: "rework",
    hintMove: null,
    wrongMove: null,
    statusText: "Retrouve le meilleur coup sans erreur pour valider cette position.",
    statusKind: "",
    lastMove: first.movesUci?.at(-1) || null,
  };
  setNextStepButton(null, null);
  $("setup").hidden = true;
  $("trainer").hidden = false;
  $("continue").hidden = true;
  $("replay-btn").hidden = true;
  $("hint-btn").hidden = false;
  render();
}

function formatMoveSan(turnBefore, moveNumber, san) {
  return turnBefore === "w" ? `${moveNumber}. ${san}` : `${moveNumber}... ${san}`;
}

function getExpectedForCurrentPosition() {
  if (!session) return null;
  if (session.mode === "rework") {
    const item = session.queue[session.index];
    const node = session.opening?.nodes?.[fenKey(game.fen())];
    const list = node?.best ? [...node.best] : [];
    if (item?.bestUci && !list.includes(item.bestUci)) list.unshift(item.bestUci);
    return { best: list, note: item?.note || node?.note || "" };
  }
  const node = session.opening?.nodes?.[fenKey(game.fen())];
  if (!node?.best?.length) return null;
  return { best: node.best, note: node.note || "" };
}

function uciToSan(uci) {
  const move = game.moves({ verbose: true }).find(
    (m) => m.from === uci.slice(0, 2) && m.to === uci.slice(2, 4) && (!uci[4] || m.promotion === uci[4])
  );
  return move ? move.san : uci;
}

function playMove(moveObj) {
  if (!session || !moveObj) return;
  const uci = `${moveObj.from}${moveObj.to}${moveObj.promotion || ""}`;
  const turnBefore = game.turn();
  const moveNumBefore = Number(game.fen().split(" ")[5] || 1);
  const posKey = fenKey(game.fen());
  const posFen = game.fen();

  if (session.mode === "learn" && session.phase === "learn") {
    if (uci !== session.hintMove) {
      session.wrongMove = uci;
      session.statusKind = "is-error";
      session.statusText = `Mode guidé : suis la flèche verte pour jouer ${session.expectedSan}.`;
      render();
      return;
    }
    const played = game.move(moveObj.san);
    if (!played) return;
    session.userMoves++;
    session.wrongMove = null;
    session.movesSan.push(formatMoveSan(turnBefore, moveNumBefore, played.san));
    session.movesUci.push(uci);
    session.lastMove = uci;
    const anim = [uci];

    const plyAfter = game.history().length;
    if (plyAfter < session.studyMoves.length && game.turn() !== session.userColor) {
      const oppTurn = game.turn();
      const oppNum = Number(game.fen().split(" ")[5] || 1);
      const oppUci = session.studyMoves[plyAfter];
      const oppMv = makeUciMove(oppUci);
      if (oppMv) {
        session.movesSan.push(formatMoveSan(oppTurn, oppNum, oppMv.san));
        session.movesUci.push(oppUci);
        session.lastMove = oppUci;
        anim.push(oppUci);
      }
    }

    const nextPly = game.history().length;
    if (nextPly < session.studyMoves.length && game.turn() === session.userColor) {
      const nextUci = session.studyMoves[nextPly];
      session.hintMove = nextUci;
      session.expectedSan = uciToSan(nextUci);
      const note = studyNoteForPly(session.opening, session.study, nextPly);
      session.statusKind = "is-success";
      session.statusText = `Bien ! Maintenant joue ${session.expectedSan} (${nextUci.slice(0, 2)} → ${nextUci.slice(2, 4)}). ${note}`;
    } else {
      session.hintMove = null;
      session.phase = "complete";
      markStudyStep(session.study.id, "learn");
      session.statusKind = "is-success";
      session.statusText = "Ligne découverte ! Le Drill mémoire est maintenant déverrouillé.";
      setNextStepButton("Passer au Drill mémoire →", () => {
        startDrill(session.opening, {
          elo: Number($("elo").value || 1100),
          targetMoves: session.study.user_moves_count || Math.floor(session.studyMoves.length / 2),
          targetVariationId: session.study.id,
          forcedMoves: session.study.moves,
          studyId: session.study.id,
          chapterId: session.chapter.id,
        });
      });
      $("replay-btn").hidden = false;
    }
    render(anim);
    return;
  }

  if (session.mode === "sparring" && session.phase === "sparring") {
    const played = game.move(moveObj.san);
    if (!played) return;
    session.sparringMoves++;
    session.movesSan.push(formatMoveSan(turnBefore, moveNumBefore, played.san));
    session.movesUci.push(uci);
    session.lastMove = uci;
    const anim = [uci];
    let replySan = "";
    if (!game.isGameOver()) {
      const oppTurn = game.turn();
      const oppNum = Number(game.fen().split(" ")[5] || 1);
      const oppMv = pickSmartBotMove();
      if (oppMv) {
        const oppUci = `${oppMv.from}${oppMv.to}${oppMv.promotion || ""}`;
        replySan = oppMv.san;
        session.movesSan.push(formatMoveSan(oppTurn, oppNum, oppMv.san));
        session.movesUci.push(oppUci);
        session.lastMove = oppUci;
        anim.push(oppUci);
      }
    }
    if (!session.sparringValidated && (session.sparringMoves >= session.targetSparringMoves || game.isGameOver())) {
      session.sparringValidated = true;
      markStudyStep(session.study.id, "sparring");
      session.statusKind = "is-success";
      session.statusText = "Sparring validé ! Tu peux continuer la partie librement ou revenir au parcours.";
    } else {
      session.statusKind = "";
      session.statusText = replySan ? `Réponse du bot : ${replySan}. À toi de jouer !` : "À toi de jouer !";
    }
    render(anim);
    return;
  }

  if (session.mode === "quiz" && session.phase === "quiz") {
    const rnd = session.round;
    const expectedUci = rnd.studyMoves[game.history().length];
    const node = session.opening?.nodes?.[posKey];
    const allowed = node?.best ? [...node.best] : [];
    if (expectedUci && !allowed.includes(expectedUci)) allowed.unshift(expectedUci);
    if (allowed.length && !allowed.includes(uci)) {
      const bestUci = allowed[0];
      const bestSan = uciToSan(bestUci);
      if (!session.currentFailed) session.totalMistakes++;
      session.currentFailed = true;
      session.roundFailed = true;
      session.hintMove = bestUci;
      session.wrongMove = uci;
      session.statusKind = "is-error";
      session.statusText = `${moveObj.san} n'est pas le coup du répertoire. Joue ${bestSan} (${bestUci.slice(0, 2)} → ${bestUci.slice(2, 4)}). ${node?.note || ""}`;
      recordMistake({
        openingId: session.opening.id,
        openingName: session.opening.name,
        variationId: rnd.study.id,
        variationLabel: rnd.study.title,
        fen: posFen,
        fenKey: posKey,
        userColor: session.userColor,
        movesSan: rnd.movesSan,
        movesUci: rnd.movesUci,
        playedSan: moveObj.san,
        bestUci,
        bestSan,
        note: node?.note || "",
        elo: session.elo,
      });
      render();
      return;
    }

    if (!session.currentFailed) recordReworkSuccess(session.opening.id, posKey);
    session.currentFailed = false;
    session.hintMove = null;
    session.wrongMove = null;
    const played = game.move(moveObj.san);
    if (!played) return;
    rnd.userMoves++;
    rnd.movesSan.push(formatMoveSan(turnBefore, moveNumBefore, played.san));
    rnd.movesUci.push(uci);
    rnd.lastMove = uci;
    const anim = [uci];
    let replySan = "";
    const plyAfter = game.history().length;
    if (plyAfter < rnd.studyMoves.length && game.turn() !== session.userColor) {
      const oppTurn = game.turn();
      const oppNum = Number(game.fen().split(" ")[5] || 1);
      const oppUci = rnd.studyMoves[plyAfter];
      const oppMv = makeUciMove(oppUci);
      if (oppMv) {
        replySan = oppMv.san;
        rnd.movesSan.push(formatMoveSan(oppTurn, oppNum, oppMv.san));
        rnd.movesUci.push(oppUci);
        rnd.lastMove = oppUci;
        anim.push(oppUci);
      }
    }

    session.movesSan = rnd.movesSan;
    session.movesUci = rnd.movesUci;
    session.lastMove = rnd.lastMove;

    if (game.history().length >= rnd.studyMoves.length || game.turn() !== session.userColor) {
      const finishedTitle = rnd.study.title;
      if (!session.roundFailed) session.roundsClean++;
      session.roundIndex++;
      if (session.roundIndex >= session.queue.length) {
        session.phase = "complete";
        const perfect = session.totalMistakes === 0 && session.roundsClean === session.queue.length;
        if (perfect) markChapterQuiz(session.chapter.id);
        session.statusKind = perfect ? "is-success" : "is-error";
        session.statusText = perfect
          ? `🏆 Quiz du chapitre validé sans erreur (${session.queue.length}/${session.queue.length}) !`
          : `Quiz terminé : ${session.roundsClean}/${session.queue.length} ligne(s) sans faute (${session.totalMistakes} erreur(s)). Retente pour le trophée !`;
        $("replay-btn").hidden = false;
        render(anim);
        return;
      }
      session.roundFailed = false;
      session.currentFailed = false;
      const nextRound = initQuizRound(session.opening, session.queue[session.roundIndex]);
      session.round = nextRound;
      session.movesSan = nextRound.movesSan;
      session.movesUci = nextRound.movesUci;
      session.lastMove = nextRound.lastMove;
      session.statusKind = "is-success";
      session.statusText = `Ligne validée (${finishedTitle}) ! Place à la ligne ${session.roundIndex + 1}/${session.queue.length}.`;
      render();
      return;
    }
    session.statusKind = "is-success";
    session.statusText = `Bien joué (${played.san}) !${replySan ? ` Réponse : ${replySan}.` : ""}`;
    render(anim);
    return;
  }

  if (session.mode === "rework" && session.phase === "rework") {
    const item = session.queue[session.index];
    const expected = getExpectedForCurrentPosition();
    const accepted = expected?.best?.includes(uci);
    if (!accepted) {
      const bestUci = expected?.best?.[0] || item.bestUci;
      const bestSan = uciToSan(bestUci);
      session.currentFailed = true;
      session.hintMove = bestUci;
      session.wrongMove = uci;
      session.statusKind = "is-error";
      session.statusText = `${moveObj.san} n'est pas le meilleur coup. Le coup manqué était ${bestSan} (${bestUci.slice(0, 2)} → ${bestUci.slice(2, 4)}). ${expected?.note || ""} Joue ${bestSan} pour continuer.`;
      recordMistake({
        openingId: item.openingId,
        openingName: item.openingName,
        variationId: item.variationId,
        variationLabel: item.variationLabel,
        fen: posFen,
        fenKey: posKey,
        userColor: item.userColor,
        movesSan: item.movesSan || [],
        movesUci: item.movesUci || [],
        playedSan: moveObj.san,
        bestUci,
        bestSan,
        note: expected?.note || item.note || "",
        elo: item.elo || 1100,
      });
      render();
      return;
    }

    const clean = !session.currentFailed;
    if (clean) {
      recordReworkSuccess(item.openingId, item.fenKey);
      session.solvedClean++;
    }
    session.index++;
    if (session.index >= session.queue.length) {
      session.phase = "complete";
      session.hintMove = null;
      session.wrongMove = null;
      session.statusKind = "is-success";
      session.statusText = `Révision terminée ! ${session.solvedClean}/${session.queue.length} position(s) validée(s) du premier coup.`;
      $("hint-btn").hidden = true;
      render();
      return;
    }

    const nextItem = session.queue[session.index];
    game = new Chess(nextItem.fen);
    session.opening = openingsById.get(nextItem.openingId);
    session.userColor = nextItem.userColor;
    session.elo = nextItem.elo || 1100;
    session.variationLabel = nextItem.variationLabel || "Ligne principale";
    session.movesSan = [...(nextItem.movesSan || [])];
    session.movesUci = [...(nextItem.movesUci || [])];
    session.lastMove = nextItem.movesUci?.at(-1) || null;
    session.currentFailed = false;
    session.hintMove = null;
    session.wrongMove = null;
    session.statusKind = "is-success";
    session.statusText = clean
      ? `Bravo ! ${moveObj.san} trouvé du premier coup — position maîtrisée. Suivante !`
      : `Bien joué (${moveObj.san}). À rejouer du premier coup plus tard. Suivante !`;
    render();
    return;
  }

  // Drill mode
  if (session.phase === "opening") {
    const expected = getExpectedForCurrentPosition();
    if (expected && !expected.best.includes(uci)) {
      const bestUci = expected.best[0];
      const bestSan = uciToSan(bestUci);
      if (!session.currentFailed) session.mistakesCount++;
      session.currentFailed = true;
      session.hintMove = bestUci;
      session.wrongMove = uci;
      session.statusKind = "is-error";
      session.statusText = `${moveObj.san} n'est pas le meilleur coup. Le coup manqué était ${bestSan} (${bestUci.slice(0, 2)} → ${bestUci.slice(2, 4)}). ${expected.note ? expected.note + " " : ""}Joue ${bestSan} pour continuer.`;
      const det = detectVariation(session.opening, session.movesUci);
      recordMistake({
        openingId: session.opening.id,
        openingName: session.opening.name,
        variationId: session.variationId || det.id,
        variationLabel: session.variationLabel || det.label,
        fen: posFen,
        fenKey: posKey,
        userColor: session.userColor,
        movesSan: session.movesSan,
        movesUci: session.movesUci,
        playedSan: moveObj.san,
        bestUci,
        bestSan,
        note: expected.note,
        elo: session.elo,
      });
      render();
      return;
    }

    // Best move accepted!
    const wasFirstTry = !session.currentFailed;
    session.userMoves++;
    if (wasFirstTry) {
      session.firstTryCorrect++;
      recordReworkSuccess(session.opening.id, posKey);
      if (childMode) {
        totalStars++;
        session.earnedStars++;
        localStorage.setItem("chessanal-stars", String(totalStars));
        $("stars-total").textContent = `⭐ Tes étoiles : ${totalStars}`;
      }
    }
    session.currentFailed = false;
    session.hintMove = null;
    session.wrongMove = null;
    const played = game.move(moveObj.san);
    if (!played) return;
    const anim = [uci];
    session.movesSan.push(formatMoveSan(turnBefore, moveNumBefore, played.san));
    session.movesUci.push(uci);
    session.lastMove = uci;

    let replyText = "";
    if (!game.isGameOver() && session.userMoves < session.targetMoves) {
      const replyTurn = game.turn();
      const replyNum = Number(game.fen().split(" ")[5] || 1);
      const reply = pickOpponentMove();
      if (reply?.move) {
        const replyUci = `${reply.move.from}${reply.move.to}${reply.move.promotion || ""}`;
        session.movesSan.push(formatMoveSan(replyTurn, replyNum, reply.move.san));
        session.movesUci.push(replyUci);
        session.lastMove = replyUci;
        anim.push(replyUci);
        replyText = ` Réponse : ${reply.move.san}.`;
      }
    }

    const det = detectVariation(session.opening, session.movesUci);
    if (det.id && !session.variationId) {
      session.variationId = det.id;
      session.variationLabel = det.label;
    }

    const nextExpected = getExpectedForCurrentPosition();
    const reachedEnd = session.userMoves >= session.targetMoves || !nextExpected || game.turn() !== session.userColor || game.isGameOver();

    if (reachedEnd) {
      session.phase = "complete";
      if (!session.sessionSaved) {
        recordSessionSummary(session);
        const sid = session.studyId || session.variationId;
        const found = sid ? findStudyById(session.opening, sid) : null;
        if (session.mistakesCount === 0 && found && session.userMoves >= Math.min(5, found.study.user_moves_count || 5)) {
          markStudyStep(found.study.id, "drill");
          const chProg = getChapterProgress(loadHistory(), found.chapter);
          if (chProg.quizUnlocked && !chProg.quiz) {
            setNextStepButton("Quiz du chapitre 🏆", () => startChapterQuiz(session.opening, found.chapter));
          } else {
            setNextStepButton("Passer au Sparring →", () => startSparring(session.opening, found.chapter, found.study));
          }
        }
        session.sessionSaved = true;
      }
      session.statusKind = session.mistakesCount === 0 ? "is-success" : "";
      session.statusText = session.mistakesCount === 0
        ? (childMode ? `Bravo ! Défi réussi sans erreur (${session.earnedStars} ⭐) !` : `Ouverture maîtrisée sans erreur (${session.userMoves}/${session.userMoves} du premier coup) !`)
        : `Ouverture terminée (${session.firstTryCorrect}/${session.userMoves} justes du 1er coup, ${session.mistakesCount} erreur(s) ajoutée(s) dans À retravailler).`;
      $("continue").hidden = false;
      $("replay-btn").hidden = false;
      $("hint-btn").hidden = true;
    } else {
      session.statusKind = "is-success";
      session.statusText = `Meilleur coup : ${played.san} !${expected?.note ? " " + expected.note : ""}${replyText}`;
    }
    render(anim);
    return;
  }

  // Free game continuation
  if (session.phase === "game") {
    const played = game.move(moveObj.san);
    if (!played) return;
    const anim = [uci];
    session.movesSan.push(formatMoveSan(turnBefore, moveNumBefore, played.san));
    session.movesUci.push(uci);
    session.lastMove = uci;
    if (!game.isGameOver()) {
      const replyTurn = game.turn();
      const replyNum = Number(game.fen().split(" ")[5] || 1);
      const reply = pickOpponentMove();
      if (reply?.move) {
        const replyUci = `${reply.move.from}${reply.move.to}${reply.move.promotion || ""}`;
        session.movesSan.push(formatMoveSan(replyTurn, replyNum, reply.move.san));
        session.movesUci.push(replyUci);
        session.lastMove = replyUci;
        anim.push(replyUci);
      }
    }
    session.statusKind = "";
    session.statusText = "À toi de jouer.";
    render(anim);
  }
}

function squareCenter(sq, reverse) {
  const fileIdx = sq.charCodeAt(0) - 97;
  const rankIdx = Number(sq[1]) - 1;
  const col = reverse ? 7 - fileIdx : fileIdx;
  const row = reverse ? rankIdx : 7 - rankIdx;
  return { x: col * 100 + 50, y: row * 100 + 50 };
}

function renderOverlay(reverse) {
  const svg = $("board-overlay");
  if (!svg || !session) return;
  svg.innerHTML = "";
  const arrows = [];
  if (session.wrongMove && session.wrongMove.length >= 4) {
    arrows.push({ uci: session.wrongMove, color: "rgba(217, 56, 58, 0.72)", dashed: true, id: "m-arrow-wrong" });
  }
  if (session.hintMove && session.hintMove.length >= 4) {
    arrows.push({ uci: session.hintMove, color: "rgba(24, 165, 88, 0.90)", dashed: false, id: "m-arrow-hint" });
  }
  if (!arrows.length) return;
  const ns = "http://www.w3.org/2000/svg";
  const defs = document.createElementNS(ns, "defs");
  for (const item of arrows) {
    const marker = document.createElementNS(ns, "marker");
    marker.setAttribute("id", item.id);
    marker.setAttribute("viewBox", "0 0 10 10");
    marker.setAttribute("refX", "6");
    marker.setAttribute("refY", "5");
    marker.setAttribute("markerWidth", "4.2");
    marker.setAttribute("markerHeight", "4.2");
    marker.setAttribute("orient", "auto-start-reverse");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M 0 1 L 10 5 L 0 9 z");
    path.setAttribute("fill", item.color);
    marker.appendChild(path);
    defs.appendChild(marker);
  }
  svg.appendChild(defs);
  for (const item of arrows) {
    const start = squareCenter(item.uci.slice(0, 2), reverse);
    const end = squareCenter(item.uci.slice(2, 4), reverse);
    const dx = end.x - start.x, dy = end.y - start.y;
    const dist = Math.hypot(dx, dy) || 1;
    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", String(start.x + (dx / dist) * 18));
    line.setAttribute("y1", String(start.y + (dy / dist) * 18));
    line.setAttribute("x2", String(end.x - (dx / dist) * 24));
    line.setAttribute("y2", String(end.y - (dy / dist) * 24));
    line.setAttribute("stroke", item.color);
    line.setAttribute("stroke-width", item.dashed ? "12" : "16");
    line.setAttribute("stroke-linecap", "round");
    if (item.dashed) line.setAttribute("stroke-dasharray", "16 14");
    line.setAttribute("marker-end", `url(#${item.id})`);
    svg.appendChild(line);
  }
}

function render(animationMoves = []) {
  if (!session || !game) return;
  const board = game.board();
  const root = $("board");
  const previousRects = new Map(Array.from(root.querySelectorAll(".square")).map((sq) => [sq.dataset.square, sq.getBoundingClientRect()]));
  root.replaceChildren();
  selectedSquare = null;

  const reverse = session.userColor === "b";
  const lastSquares = session.lastMove ? [session.lastMove.slice(0, 2), session.lastMove.slice(2, 4)] : [];
  const hintFrom = session.hintMove ? session.hintMove.slice(0, 2) : null;
  const hintTo = session.hintMove ? session.hintMove.slice(2, 4) : null;
  const wrongTo = session.wrongMove ? session.wrongMove.slice(2, 4) : null;

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const r = reverse ? 7 - row : row;
      const c = reverse ? 7 - col : col;
      const piece = board[r][c];
      const square = document.createElement("button");
      const name = `${String.fromCharCode(97 + c)}${8 - r}`;
      square.type = "button";
      const cls = ["square", (r + c) % 2 ? "dark" : "light"];
      if (lastSquares.includes(name)) cls.push("last");
      if (name === hintFrom) cls.push("hint-from");
      if (name === hintTo) cls.push("hint-to");
      if (name === wrongTo) cls.push("wrong-to");
      square.className = cls.join(" ");
      square.dataset.square = name;
      square.setAttribute("aria-label", `${name}${piece ? ` ${piece.color === "w" ? "blanche" : "noire"} ${piece.type}` : ""}`);
      if (piece) {
        const pieceGlyph = document.createElement("img");
        pieceGlyph.classList.add("piece");
        pieceGlyph.alt = "";
        pieceGlyph.draggable = false;
        pieceGlyph.src = `pieces/wood/${piece.color}${piece.type}.png`;
        square.append(pieceGlyph);
        if (piece.color === game.turn()) pieceGlyph.addEventListener("pointerdown", (event) => beginPieceDrag(event, name, pieceGlyph));
      }
      const coordTone = (r + c) % 2 ? "coord-dark" : "coord-light";
      if (col === 0) {
        const coord = document.createElement("span");
        coord.className = `coord rank ${coordTone}`;
        coord.textContent = String(8 - r);
        square.append(coord);
      }
      if (row === 7) {
        const coord = document.createElement("span");
        coord.className = `coord file ${coordTone}`;
        coord.textContent = String.fromCharCode(97 + c);
        square.append(coord);
      }
      square.addEventListener("click", () => {
        if (suppressClick) { suppressClick = false; return; }
        selectSquare(name);
      });
      root.append(square);
    }
  }

  renderOverlay(reverse);

  if (session.mode === "rework") {
    const total = session.queue.length;
    const idx = Math.min(session.index + 1, total);
    $("opening-label").textContent = session.opening?.name || "Révision";
    $("phase-title").textContent = session.phase === "complete" ? "Révision terminée" : `Révision ${idx}/${total}`;
    $("variation-meta").textContent = `${session.variationLabel} · ${session.elo} ELO`;
    $("score-label").textContent = "Validées";
    $("score").textContent = `${session.solvedClean}/${total}`;
    $("progress-label").textContent = "Position";
    $("progress").textContent = `${idx}/${total}`;
    $("errors-count").textContent = session.currentFailed ? "1" : "0";
  } else if (session.mode === "learn") {
    $("opening-label").textContent = `DÉCOUVRIR · ${session.opening.name}`;
    $("phase-title").textContent = session.study.title;
    $("variation-meta").textContent = session.chapter.title;
    $("score-label").textContent = "Mode";
    $("score").textContent = "Guidé";
    $("progress-label").textContent = "Coups";
    $("progress").textContent = `${session.userMoves}/${session.targetMoves}`;
    $("errors-count").textContent = "0";
  } else if (session.mode === "sparring") {
    $("opening-label").textContent = `SPARRING · ${session.opening.name}`;
    $("phase-title").textContent = session.study.title;
    $("variation-meta").textContent = `${session.chapter.title} · Bot local`;
    $("score-label").textContent = "Statut";
    $("score").textContent = session.sparringValidated ? "Validé ✓" : "En cours";
    $("progress-label").textContent = "Coups";
    $("progress").textContent = `${session.sparringMoves}/${session.targetSparringMoves}`;
    $("errors-count").textContent = "—";
  } else if (session.mode === "quiz") {
    const total = session.queue.length;
    const idx = Math.min(session.roundIndex + 1, total);
    $("opening-label").textContent = `QUIZ · ${session.opening.name}`;
    $("phase-title").textContent = session.phase === "complete" ? "Bilan du quiz" : session.chapter.title;
    $("variation-meta").textContent = `Ligne ${idx}/${total} · Identifie la réponse adverse`;
    $("score-label").textContent = "Sans faute";
    $("score").textContent = `${session.roundsClean}/${total}`;
    $("progress-label").textContent = "Ligne";
    $("progress").textContent = `${idx}/${total}`;
    $("errors-count").textContent = String(session.totalMistakes);
  } else {
    $("opening-label").textContent = session.opening.name;
    $("phase-title").textContent = session.phase === "complete" ? "Bilan de l'ouverture" : session.phase === "game" ? "Partie libre" : "Ouverture";
    $("variation-meta").textContent = `${session.variationLabel} · Adversaire ${session.elo} ELO`;
    $("score-label").textContent = childMode ? "Étoiles" : "1er coup juste";
    const pct = session.userMoves ? Math.round((session.firstTryCorrect / session.userMoves) * 100) : null;
    $("score").textContent = childMode ? `⭐ ${session.earnedStars}` : pct !== null ? `${pct}%` : "—";
    $("progress-label").textContent = childMode ? "Coups du défi" : "Coups";
    $("progress").textContent = `${Math.min(session.userMoves, session.targetMoves)}/${session.targetMoves}`;
    $("errors-count").textContent = String(session.mistakesCount);
  }

  const statusEl = $("status");
  statusEl.className = `status ${session.statusKind || ""}`.trim();
  statusEl.textContent = game.isGameOver()
    ? `Partie terminée · ${game.isDraw() ? "Nulle" : "Échec et mat"}`
    : session.statusText;
  $("move-log").innerHTML = `<strong>Coups :</strong> ${session.movesSan.join(" ") || "La partie commence"}`;
  animateMoves(previousRects, animationMoves);
}

function animateMoves(previousRects, moves) {
  moves.forEach((move, index) => {
    const from = move.slice(0, 2), to = move.slice(2, 4), start = previousRects.get(from);
    const destination = document.querySelector(`[data-square="${to}"]`), piece = destination?.querySelector(".piece");
    if (!start || !destination || !piece) return;
    const end = destination.getBoundingClientRect();
    piece.style.transition = "none";
    piece.style.transform = `translate(${start.left - end.left}px, ${start.top - end.top}px)`;
    piece.classList.add("animating");
    piece.getBoundingClientRect();
    const delay = index * 170;
    const run = () => {
      piece.style.transition = "transform 165ms cubic-bezier(.2,.8,.25,1)";
      piece.style.transform = "translate(0, 0)";
    };
    if (delay > 0) window.setTimeout(() => requestAnimationFrame(run), delay);
    else requestAnimationFrame(run);
    window.setTimeout(() => {
      piece.classList.remove("animating");
      piece.style.transition = "";
      piece.style.transform = "";
    }, delay + 210);
  });
}

function selectSquare(square) {
  const piece = game.get(square);
  if (selectedSquare) {
    if (tryMove(selectedSquare, square)) return;
    if (selectedSquare === square) { selectedSquare = null; updateSelection(); return; }
  }
  if (!piece || piece.color !== game.turn() || game.isGameOver() || session.phase === "complete") return;
  selectedSquare = square;
  updateSelection();
}

function tryMove(from, to) {
  if (!from || !to || game.isGameOver() || session.phase === "complete") return false;
  const candidates = game.moves({ verbose: true }).filter((move) => move.from === from && move.to === to);
  if (!candidates.length) return false;
  const chosen = candidates.find((move) => move.promotion === "q") || candidates[0];
  playMove(chosen);
  return true;
}

function beginPieceDrag(event, from, pieceElement) {
  if (event.pointerType !== "mouse" || pointerDrag || !game.moves({ verbose: true }).some((move) => move.from === from)) return;
  event.preventDefault();
  pieceElement.setPointerCapture(event.pointerId);
  selectedSquare = from;
  updateSelection();
  const ghost = pieceElement.cloneNode(true);
  ghost.classList.add("drag-ghost");
  document.body.append(ghost);
  pointerDrag = { from, pointerId: event.pointerId, ghost };
  moveDragGhost(event.clientX, event.clientY);
}

function moveDragGhost(x, y) {
  if (!pointerDrag) return;
  pointerDrag.ghost.style.left = `${x}px`;
  pointerDrag.ghost.style.top = `${y}px`;
}

window.addEventListener("pointermove", (event) => {
  if (pointerDrag && event.pointerId === pointerDrag.pointerId) moveDragGhost(event.clientX, event.clientY);
});
window.addEventListener("pointerup", (event) => {
  if (!pointerDrag || event.pointerId !== pointerDrag.pointerId) return;
  const drag = pointerDrag;
  pointerDrag = null;
  drag.ghost.remove();
  suppressClick = true;
  const square = document.elementFromPoint(event.clientX, event.clientY)?.closest(".square");
  if (square && square.dataset.square !== drag.from) tryMove(drag.from, square.dataset.square);
  window.setTimeout(() => { suppressClick = false; }, 0);
});

function updateSelection() {
  document.querySelectorAll(".square").forEach((square) => square.classList.remove("selected", "target", "capture"));
  if (!selectedSquare) return;
  document.querySelector(`[data-square="${selectedSquare}"]`)?.classList.add("selected");
  game.moves({ verbose: true }).filter((move) => move.from === selectedSquare).forEach((move) => {
    document.querySelector(`[data-square="${move.to}"]`)?.classList.add(game.get(move.to) ? "capture" : "target");
  });
}

function resetDrill() {
  game = null;
  session = null;
  setNextStepButton(null, null);
  $("trainer").hidden = true;
  $("setup").hidden = false;
  renderCourseView();
  renderReworkList();
}

function awardStars(count) {
  totalStars += count;
  localStorage.setItem("chessanal-stars", String(totalStars));
  $("stars-total").textContent = `⭐ Tes étoiles : ${totalStars}`;
}

function startMiniGame(type) {
  game = null;
  session = null;
  miniSelected = null;
  mini = type === "pawns"
    ? { type, board: Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => r === 6 && [1, 3, 5].includes(c) ? "w" : r === 1 && [2, 4, 6].includes(c) ? "b" : null)), done: false }
    : { type: "queen", queen: { r: 7, c: 3 }, stars: [[1, 1], [1, 6], [3, 0], [4, 7], [6, 4]], moves: 0, done: false };
  $("setup").hidden = true;
  $("trainer").hidden = true;
  $("mini-game").hidden = false;
  $("mini-title").textContent = type === "pawns" ? "La course des pions" : "La chasse aux étoiles";
  renderMini();
}

function exitMiniGame() {
  mini = null;
  miniSelected = null;
  $("mini-game").hidden = true;
  $("setup").hidden = false;
  $("game-menu").hidden = !childMode;
  $("opening-setup").hidden = childMode;
}

function addMiniPiece(square, color, type) {
  const image = document.createElement("img");
  image.className = "piece";
  image.src = `pieces/wood/${color}${type}.png`;
  image.alt = "";
  image.draggable = false;
  image.setAttribute("aria-hidden", "true");
  square.append(image);
}

function renderMini() {
  if (!mini) return;
  const root = $("mini-board");
  root.replaceChildren();
  if (mini.type === "queen") {
    const starsLeft = mini.stars.length;
    $("mini-status").textContent = mini.done ? `Bravo ! Tu as trouvé tous les trésors en ${mini.moves} coups. ⭐` : miniSelected ? `Trésors trouvés : ${5 - starsLeft}/5 · Choisis une case sur la ligne de la dame.` : `Trésors trouvés : ${5 - starsLeft}/5 · Touche la dame pour choisir son chemin.`;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const square = document.createElement("button");
      square.type = "button";
      square.className = `square ${(r + c) % 2 ? "dark" : "light"}`;
      if (mini.queen.r === r && mini.queen.c === c) addMiniPiece(square, "w", "q");
      else if (mini.stars.some(([sr, sc]) => sr === r && sc === c)) square.textContent = "⭐";
      if (miniSelected && (mini.queen.r === r && mini.queen.c === c)) square.classList.add("selected");
      else if (miniSelected && (r === mini.queen.r || c === mini.queen.c || Math.abs(r - mini.queen.r) === Math.abs(c - mini.queen.c))) square.classList.add("target");
      square.addEventListener("click", () => queenClick(r, c));
      root.append(square);
    }
  } else {
    $("mini-status").textContent = mini.done || mini.winner ? mini.winner === "w" ? "Tu as gagné la course ! 🌟" : mini.winner === "b" ? "Le robot est arrivé le premier. On recommence ?" : "Égalité ! Belle course !" : "À toi : choisis un pion blanc et avance-le vers l’autre côté.";
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const square = document.createElement("button");
      square.type = "button";
      square.className = `square ${(r + c) % 2 ? "dark" : "light"}`;
      square.dataset.rc = `${r},${c}`;
      if (mini.board[r][c]) addMiniPiece(square, mini.board[r][c], "p");
      if (miniSelected?.r === r && miniSelected?.c === c) square.classList.add("selected");
      else if (miniSelected && pawnTargets(miniSelected.r, miniSelected.c, "w").some((target) => target.r === r && target.c === c)) square.classList.add("target");
      square.addEventListener("click", () => pawnClick(r, c));
      root.append(square);
    }
  }
}

function pawnTargets(r, c, color) {
  const dir = color === "w" ? -1 : 1, next = r + dir, board = mini.board, targets = [];
  if (next < 0 || next > 7) return targets;
  if (!board[next][c]) {
    targets.push({ r: next, c });
    const start = color === "w" ? 6 : 1, twice = r + 2 * dir;
    if (r === start && !board[twice][c]) targets.push({ r: twice, c });
  }
  for (const dc of [-1, 1]) {
    const cc = c + dc;
    if (cc >= 0 && cc < 8 && board[next][cc] && board[next][cc] !== color) targets.push({ r: next, c: cc });
  }
  return targets;
}

function pawnClick(r, c) {
  if (mini.done || mini.winner) return;
  const piece = mini.board[r][c];
  if (miniSelected) {
    const target = pawnTargets(miniSelected.r, miniSelected.c, "w").find((p) => p.r === r && p.c === c);
    if (target) {
      const from = miniSelected;
      mini.board[r][c] = "w";
      mini.board[from.r][from.c] = null;
      miniSelected = null;
      if (r === 0) { mini.winner = "w"; mini.done = true; awardStars(3); }
      else computerPawnMove();
      renderMini();
      return;
    }
  }
  if (piece === "w") miniSelected = { r, c };
  else miniSelected = null;
  renderMini();
}

function computerPawnMove() {
  const options = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (mini.board[r][c] === "b") {
      for (const to of pawnTargets(r, c, "b")) options.push({ from: { r, c }, to, capture: !!mini.board[to.r][to.c] });
    }
  }
  options.sort((a, b) => Number(b.capture) - Number(a.capture) || b.to.r - a.to.r);
  if (!options.length) { mini.done = true; mini.winner = "w"; awardStars(3); return; }
  const move = options[0];
  mini.board[move.to.r][move.to.c] = "b";
  mini.board[move.from.r][move.from.c] = null;
  if (move.to.r === 7) { mini.winner = "b"; mini.done = true; }
}

function queenClick(r, c) {
  if (mini.done) return;
  if (miniSelected) {
    const dr = r - mini.queen.r, dc = c - mini.queen.c, legal = dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc);
    if (legal && (dr !== 0 || dc !== 0)) {
      mini.queen = { r, c };
      mini.moves++;
      mini.stars = mini.stars.filter(([rr, cc]) => rr !== r || cc !== c);
      miniSelected = null;
      if (!mini.stars.length) { mini.done = true; awardStars(3); }
      renderMini();
      return;
    }
  }
  if (mini.queen.r === r && mini.queen.c === c) miniSelected = { r, c };
  else miniSelected = null;
  renderMini();
}

async function init() {
  const response = await fetch("./opening_library.json");
  library = await response.json();
  openingsById = new Map(library.openings.map((op) => [op.id, op]));

  for (const op of library.openings) {
    $("opening").add(new Option(op.name, op.id));
    $("course-opening").add(new Option(op.name, op.id));
  }
  populateVariations();
  renderCourseView();
  renderReworkList();

  $("opening").addEventListener("change", populateVariations);
  $("course-opening").addEventListener("change", renderCourseView);
  $("course-unlock-all").addEventListener("change", (event) => {
    courseUiState.unlockAll = Boolean(event.target.checked);
    renderCourseView();
  });
  $("next-step-btn").addEventListener("click", () => {
    if (typeof nextStepAction === "function") nextStepAction();
  });
  $("elo").addEventListener("input", () => {
    const val = Number($("elo").value);
    $("elo-value").value = String(val);
    $("elo-mode-note").textContent = eloDescription(val);
  });
  $("limit").addEventListener("input", () => { $("limit-value").value = $("limit").value; });
  $("start").addEventListener("click", () => {
    const op = openingsById.get($("opening").value);
    if (op) startDrill(op);
  });
  $("start-rework-all").addEventListener("click", () => startRework(getUnmasteredMistakes()));
  $("clear-history").addEventListener("click", () => {
    localStorage.removeItem(HISTORY_KEY);
    renderCourseView();
    renderReworkList();
  });
  document.querySelectorAll(".tab").forEach((btn) => btn.addEventListener("click", () => setSetupTab(btn.dataset.tab)));
  $("hint-btn").addEventListener("click", () => {
    if (!session || session.phase === "complete") return;
    const expected = getExpectedForCurrentPosition();
    const bestUci = expected?.best?.[0];
    if (!bestUci) return;
    const bestSan = uciToSan(bestUci);
    session.hintMove = bestUci;
    session.currentFailed = true;
    session.statusKind = "";
    session.statusText = `Indice : le meilleur coup est ${bestSan} (${bestUci.slice(0, 2)} → ${bestUci.slice(2, 4)}). ${expected.note || ""}`;
    render();
  });
  $("replay-btn").addEventListener("click", () => {
    if (!session?.opening) return;
    if (session.mode === "learn") startLearn(session.opening, session.chapter, session.study);
    else if (session.mode === "sparring") startSparring(session.opening, session.chapter, session.study);
    else if (session.mode === "quiz") startChapterQuiz(session.opening, session.chapter);
    else {
      startDrill(session.opening, {
        elo: session.elo,
        targetMoves: session.targetMoves,
        targetVariationId: session.targetVariationId,
        forcedMoves: session.forcedMoves,
        studyId: session.studyId,
        chapterId: session.chapterId,
      });
    }
  });
  $("continue").addEventListener("click", () => {
    if (!session) return;
    session.phase = "game";
    session.hintMove = null;
    session.wrongMove = null;
    $("continue").hidden = true;
    $("replay-btn").hidden = true;
    $("hint-btn").hidden = true;
    session.statusKind = "";
    session.statusText = "Partie libre : les coups ne sont plus bloqués.";
    render();
  });
  $("reset").addEventListener("click", resetDrill);
  $("child-mode").addEventListener("click", () => {
    childMode = !childMode;
    localStorage.setItem("chessanal-child-mode", String(childMode));
    game = null;
    session = null;
    mini = null;
    miniSelected = null;
    $("trainer").hidden = true;
    $("mini-game").hidden = true;
    $("setup").hidden = false;
    applyMode();
  });
  document.querySelectorAll(".game-card").forEach((card) => card.addEventListener("click", () => startMiniGame(card.dataset.game)));
  $("mini-exit").addEventListener("click", exitMiniGame);
  $("mini-restart").addEventListener("click", () => startMiniGame(mini?.type));
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    window.installPrompt = event;
    $("install").hidden = false;
  });
  $("install").addEventListener("click", async () => {
    if (window.installPrompt) {
      await window.installPrompt.prompt();
      window.installPrompt = null;
      $("install").hidden = true;
    }
  });
  $("sync-btn").addEventListener("click", () => {
    $("sync-panel").hidden = !$("sync-panel").hidden;
    updateSyncUi();
  });
  $("sync-close").addEventListener("click", () => { $("sync-panel").hidden = true; });
  $("sync-save").addEventListener("click", async () => {
    const prev = loadSyncConfig();
    const nextProfile = sanitizeSyncProfile($("sync-profile").value);
    const nextToken = $("sync-token").value.trim();
    saveSyncConfig({
      token: nextToken,
      profile: nextProfile,
      gistId: nextProfile.toLowerCase() === prev.profile.toLowerCase() ? prev.gistId : "",
      lastSync: prev.lastSync,
      dirty: true,
    });
    if (nextToken) {
      await syncWithGist({ quiet: false });
    } else {
      updateSyncUi({ message: "Entre un token GitHub (droit gist) pour activer la synchronisation." });
    }
  });
  $("sync-now").addEventListener("click", () => syncWithGist({ quiet: false }));
  $("sync-disconnect").addEventListener("click", () => {
    const prev = loadSyncConfig();
    saveSyncConfig({ token: "", profile: prev.profile, gistId: "", lastSync: "", dirty: false });
    updateSyncUi({ message: "Synchronisation déconnectée (tes données locales sont conservées)." });
  });
  window.addEventListener("online", () => {
    const cfg = loadSyncConfig();
    if (cfg.token) syncWithGist({ quiet: true });
  });
  updateSyncUi();
  if (loadSyncConfig().token && navigator.onLine) {
    syncWithGist({ quiet: true });
  }
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(() => {});
  }
  applyMode();
}

init().catch((err) => {
  console.error(err);
  $("intro-copy").textContent = "Impossible de charger la bibliothèque d'ouvertures.";
});
