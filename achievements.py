"""Motivating XP, Chess Ranks, Daily Streak, and Achievements engine for ChessAnal."""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Any

RANKS: list[dict[str, Any]] = [
    {"level": 1, "title": "Apprenti Pion", "icon": "♙", "min_xp": 0},
    {"level": 2, "title": "Pion Passé", "icon": "♙", "min_xp": 150},
    {"level": 3, "title": "Écuyer Cavalier", "icon": "♞", "min_xp": 400},
    {"level": 4, "title": "Stratège Fou", "icon": "♝", "min_xp": 800},
    {"level": 5, "title": "Gardien de la Tour", "icon": "♜", "min_xp": 1400},
    {"level": 6, "title": "Maître de la Dame", "icon": "♛", "min_xp": 2200},
    {"level": 7, "title": "Maître d'Ouvertures", "icon": "♚", "min_xp": 3400},
    {"level": 8, "title": "Grand Maître de l'Atelier", "icon": "👑", "min_xp": 5000},
]

TRAP_STUDY_IDS: set[str] = {
    "caro_hillbilly",
    "caro_fantasy",
    "caro_nc3_qf3",
    "caro_d3_passive",
    "london_qb6",
    "italian_h6",
    "italian_blackburne",
    "italian_damiano",
    "sicilian_bowdler",
    "sicilian_morra",
    "sicilian_qxd4",
    "french_bc4",
    "vienna_qg4",
    "vienna_gambit_acc",
    "qg_b5_trap",
    "qg_marshall",
}

ACHIEVEMENT_SPECS: list[dict[str, Any]] = [
    {"id": "first_step", "title": "Premier Pas", "desc": "Terminer ta première étude guidée (Découvrir).", "icon": "🧭", "tier": "bronze", "xp": 50, "target": 1},
    {"id": "flawless_drill", "title": "Précision Chirurgicale", "desc": "Réussir un Drill mémoire ou une séance sans aucune erreur.", "icon": "🎯", "tier": "bronze", "xp": 60, "target": 1},
    {"id": "phoenix_1", "title": "De ses Cendres", "desc": "Maîtriser ta première erreur dans « À retravailler ».", "icon": "🔥", "tier": "bronze", "xp": 50, "target": 1},
    {"id": "sparring_warrior", "title": "Combattant", "desc": "Compléter 3 sessions de Sparring.", "icon": "⚔️", "tier": "bronze", "xp": 60, "target": 3},
    {"id": "streak_3", "title": "Flamme Naissante", "desc": "T'entraîner 3 jours d'affilée.", "icon": "🕯️", "tier": "bronze", "xp": 60, "target": 3},
    {"id": "chapter_master", "title": "Maître du Chapitre", "desc": "Valider ton premier Quiz de chapitre.", "icon": "🏅", "tier": "silver", "xp": 100, "target": 1},
    {"id": "trap_hunter", "title": "Chasseur de Pièges", "desc": "Maîtriser 3 lignes pièges < 1400 ELO (Bowdler, Hillbilly, Damiano…).", "icon": "🪤", "tier": "silver", "xp": 80, "target": 3},
    {"id": "clean_hattrick", "title": "Triplé Parfait", "desc": "Enchaîner 3 séances ou drills sans aucune erreur.", "icon": "✨", "tier": "silver", "xp": 100, "target": 3},
    {"id": "polyglot", "title": "Répertoire Polyvalent", "desc": "Maîtriser au moins 1 étude dans 3 ouvertures différentes.", "icon": "🗺️", "tier": "silver", "xp": 80, "target": 3},
    {"id": "phoenix_5", "title": "Phénix", "desc": "Maîtriser 5 positions dans « À retravailler ».", "icon": "🦅", "tier": "silver", "xp": 100, "target": 5},
    {"id": "centurion", "title": "Centurion", "desc": "Trouver 100 meilleurs coups du premier coup.", "icon": "🛡️", "tier": "gold", "xp": 100, "target": 100},
    {"id": "streak_7", "title": "Discipline de Fer", "desc": "T'entraîner 7 jours consécutifs.", "icon": "🔥", "tier": "gold", "xp": 120, "target": 7},
    {"id": "caro_expert", "title": "Architecte Caro-Kann", "desc": "Maîtriser 5 études de la Défense Caro-Kann.", "icon": "🏰", "tier": "gold", "xp": 120, "target": 5},
    {"id": "london_expert", "title": "Bâtisseur de Londres", "desc": "Maîtriser 5 études du Système de Londres.", "icon": "🏛️", "tier": "gold", "xp": 120, "target": 5},
    {"id": "vienna_expert", "title": "Stratège de Vienne", "desc": "Maîtriser 4 études de la Partie Viennoise.", "icon": "⚡", "tier": "gold", "xp": 120, "target": 4},
    {"id": "grand_collector", "title": "Couronne du Répertoire", "desc": "Terminer 100% d'une ouverture complète (études + quiz).", "icon": "👑", "tier": "legend", "xp": 200, "target": 1},
]


def ensure_gamification(history: dict[str, Any]) -> dict[str, Any]:
    g = history.setdefault("gamification", {})
    if not isinstance(g, dict):
        g = {}
        history["gamification"] = g
    g.setdefault("active_dates", [])
    g.setdefault("unlocked", {})
    g.setdefault("clean_streak", 0)
    g.setdefault("best_clean_streak", 0)
    return g


def record_activity(history: dict[str, Any], *, clean_drill: bool | None = None) -> None:
    """Record today's training activity and optionally update consecutive clean drill streak."""
    g = ensure_gamification(history)
    today = datetime.now(timezone.utc).date().isoformat()
    dates = set(g.get("active_dates") or [])
    dates.add(today)
    g["active_dates"] = sorted(dates)[-120:]
    if clean_drill is True:
        g["clean_streak"] = int(g.get("clean_streak", 0)) + 1
        g["best_clean_streak"] = max(int(g.get("best_clean_streak", 0)), g["clean_streak"])
    elif clean_drill is False:
        g["clean_streak"] = 0


def compute_streaks(active_dates: list[str]) -> tuple[int, int]:
    """Compute (current_streak, best_streak) from sorted YYYY-MM-DD date strings."""
    parsed: list[date] = []
    for raw in active_dates or []:
        try:
            parsed.append(date.fromisoformat(str(raw)[:10]))
        except ValueError:
            continue
    unique = sorted(set(parsed))
    if not unique:
        return 0, 0

    best = 1
    run = 1
    for i in range(1, len(unique)):
        if (unique[i] - unique[i - 1]).days == 1:
            run += 1
            best = max(best, run)
        else:
            run = 1

    today = datetime.now(timezone.utc).date()
    yesterday = today - timedelta(days=1)
    if unique[-1] not in (today, yesterday):
        current = 0
    else:
        current = 1
        for i in range(len(unique) - 1, 0, -1):
            if (unique[i] - unique[i - 1]).days == 1:
                current += 1
            else:
                break
    return current, best


def _count_first_try_moves(history: dict[str, Any]) -> int:
    total = 0
    for s in history.get("sessions", []):
        total += int(s.get("first_try_correct", 0))
    # Also credit mastered studies (~7 moves each if not already logged in sessions)
    studies = history.get("course_progress", {}).get("studies", {})
    drilled = sum(1 for v in studies.values() if isinstance(v, dict) and v.get("drill"))
    return max(total, drilled * 7)


def _rank_for_xp(xp: int) -> tuple[dict[str, Any], dict[str, Any] | None, int, int]:
    current = RANKS[0]
    next_rank = RANKS[1] if len(RANKS) > 1 else None
    for idx, rank in enumerate(RANKS):
        if xp >= rank["min_xp"]:
            current = rank
            next_rank = RANKS[idx + 1] if idx + 1 < len(RANKS) else None
    if next_rank is None:
        return current, None, 100, 0
    span = max(1, next_rank["min_xp"] - current["min_xp"])
    pct = max(0, min(100, round((xp - current["min_xp"]) / span * 100)))
    return current, next_rank, pct, max(0, next_rank["min_xp"] - xp)


def evaluate_gamification(
    history: dict[str, Any],
    library: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Compute XP, Rank, Daily Streaks, and all 16 Achievements (marking any newly unlocked)."""
    g = ensure_gamification(history)
    studies_prog = history.get("course_progress", {}).get("studies", {})
    chapters_prog = history.get("course_progress", {}).get("chapters", {})
    mistakes = history.get("mistakes", {})
    sessions = history.get("sessions", [])

    # Collect dates from sessions & study updates too so existing history immediately counts!
    dates = set(g.get("active_dates") or [])
    for s in sessions:
        if s.get("date"):
            dates.add(str(s["date"])[:10])
    for st_v in studies_prog.values():
        if isinstance(st_v, dict) and st_v.get("updated_at"):
            dates.add(str(st_v["updated_at"])[:10])
    for ch_v in chapters_prog.values():
        if isinstance(ch_v, dict) and ch_v.get("updated_at"):
            dates.add(str(ch_v["updated_at"])[:10])
    g["active_dates"] = sorted(dates)[-120:]

    streak_current, streak_best = compute_streaks(g["active_dates"])

    learned_count = sum(1 for v in studies_prog.values() if isinstance(v, dict) and v.get("learn"))
    drilled_ids = {k for k, v in studies_prog.items() if isinstance(v, dict) and v.get("drill")}
    sparring_count = sum(1 for v in studies_prog.values() if isinstance(v, dict) and v.get("sparring"))
    quizzes_count = sum(1 for v in chapters_prog.values() if isinstance(v, dict) and v.get("quiz"))
    clean_sessions = sum(1 for s in sessions if s.get("mastered"))
    mastered_reworks = sum(1 for m in mistakes.values() if isinstance(m, dict) and m.get("mastered"))
    first_try_moves = _count_first_try_moves(history)

    # Best clean streak from either tracked counter or historical sessions
    hist_clean_run = 0
    hist_best_run = 0
    for s in reversed(sessions):
        if s.get("mastered"):
            hist_clean_run += 1
            hist_best_run = max(hist_best_run, hist_clean_run)
        else:
            hist_clean_run = 0
    best_clean_streak = max(int(g.get("best_clean_streak", 0)), hist_best_run)

    # Opening-specific counts
    openings_with_mastery = 0
    complete_openings = 0
    by_opening_drilled: dict[str, int] = {}
    if library:
        for op in library.get("openings", []):
            op_studies = [st["id"] for ch in op.get("chapters", []) for st in ch.get("studies", [])]
            op_chapters = [ch["id"] for ch in op.get("chapters", [])]
            d_cnt = sum(1 for sid in op_studies if sid in drilled_ids)
            q_cnt = sum(1 for cid in op_chapters if chapters_prog.get(cid, {}).get("quiz"))
            by_opening_drilled[op["id"]] = d_cnt
            if d_cnt > 0:
                openings_with_mastery += 1
            if op_studies and d_cnt >= len(op_studies) and q_cnt >= len(op_chapters):
                complete_openings += 1

    traps_mastered = len(drilled_ids & TRAP_STUDY_IDS)

    progress_map: dict[str, int] = {
        "first_step": learned_count,
        "flawless_drill": len(drilled_ids) + clean_sessions,
        "phoenix_1": mastered_reworks,
        "sparring_warrior": sparring_count,
        "streak_3": streak_best,
        "chapter_master": quizzes_count,
        "trap_hunter": traps_mastered,
        "clean_hattrick": best_clean_streak,
        "polyglot": openings_with_mastery,
        "phoenix_5": mastered_reworks,
        "centurion": first_try_moves,
        "streak_7": streak_best,
        "caro_expert": by_opening_drilled.get("caro", 0),
        "london_expert": by_opening_drilled.get("london", 0),
        "vienna_expert": by_opening_drilled.get("vienna", 0),
        "grand_collector": complete_openings,
    }

    unlocked_map: dict[str, str] = g.setdefault("unlocked", {})
    now_iso = datetime.now(timezone.utc).isoformat(timespec="seconds")
    newly_unlocked: list[dict[str, Any]] = []
    achievements_out: list[dict[str, Any]] = []
    bonus_xp = 0

    for spec in ACHIEVEMENT_SPECS:
        aid = spec["id"]
        target = int(spec["target"])
        current_val = int(progress_map.get(aid, 0))
        is_unlocked = (aid in unlocked_map) or (current_val >= target)
        if is_unlocked and aid not in unlocked_map:
            unlocked_map[aid] = now_iso
            newly_unlocked.append(dict(spec))
        if is_unlocked:
            bonus_xp += int(spec["xp"])
        achievements_out.append({
            **spec,
            "current": min(current_val, target),
            "unlocked": is_unlocked,
            "unlocked_at": unlocked_map.get(aid, ""),
            "percent": min(100, round(min(current_val, target) / max(target, 1) * 100)),
        })

    base_xp = (
        learned_count * 25
        + len(drilled_ids) * 60
        + sparring_count * 40
        + quizzes_count * 120
        + mastered_reworks * 35
        + len(sessions) * 20
        + clean_sessions * 30
    )
    total_xp = base_xp + bonus_xp
    rank, next_rank, rank_percent, xp_to_next = _rank_for_xp(total_xp)

    return {
        "xp": total_xp,
        "rank": rank,
        "next_rank": next_rank,
        "rank_percent": rank_percent,
        "xp_to_next": xp_to_next,
        "streak_current": streak_current,
        "streak_best": streak_best,
        "unlocked_count": sum(1 for a in achievements_out if a["unlocked"]),
        "total_count": len(achievements_out),
        "achievements": achievements_out,
        "newly_unlocked": newly_unlocked,
    }
