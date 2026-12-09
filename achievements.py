"""ChessNuts progression engine: From Tiny Acorn to Mighty Oak, ChessNuts currency,
Daily Nut-Quests, Gland Pion Shop, Blunder Jar, Streaks & 16 Achievements."""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Any

# 4 iconic Elo Growth Stages of Acorn Pawn ("Gland Pion")
GROWTH_STAGES: list[dict[str, Any]] = [
    {
        "level": 1,
        "id": "acorn",
        "title": "Le Gland au Sol",
        "en_title": "The Grounded Acorn",
        "elo_range": "0 – 600 ELO",
        "icon": "🌱",
        "img": "stage_1_acorn.png",
        "min_xp": 0,
        "goal": "Ne plus donner de pièces gratuitement en 1 coup.",
        "visual": "Gland Pion germe tout juste en serrant sa loupe.",
    },
    {
        "level": 2,
        "id": "sprout",
        "title": "La Jeune Pousse",
        "en_title": "The Sprout",
        "elo_range": "600 – 900 ELO",
        "icon": "🌿",
        "img": "stage_2_sprout.png",
        "min_xp": 350,
        "goal": "Repérer fourchettes, clouages et contrer le Coup du Berger.",
        "visual": "Une petite feuille verte pousse sur sa coiffe de gland.",
    },
    {
        "level": 3,
        "id": "sapling",
        "title": "L'Arbrisseau",
        "en_title": "The Sapling",
        "elo_range": "900 – 1200 ELO",
        "icon": "🌳",
        "img": "stage_3_sapling.png",
        "min_xp": 1000,
        "goal": "Maîtriser les finales vitales, avoir un plan simple et punir les gaffes.",
        "visual": "Sac à dos d'explorateur sur le dos, regard confiant.",
    },
    {
        "level": 4,
        "id": "oak",
        "title": "Le Chêne Puissant",
        "en_title": "The Mighty Oak",
        "elo_range": "1200 – 1400+ ELO",
        "icon": "👑",
        "img": "stage_4_oak.png",
        "min_xp": 2200,
        "goal": "Fondamentaux positionnels, répertoire béton et entrée dans le Club 1400+ !",
        "visual": "Couronne de feuilles de chêne et cape de Grand Maître.",
    },
]

# Keep RANKS alias for backward compatibility with existing callers
RANKS: list[dict[str, Any]] = GROWTH_STAGES

CHESSNUTS_SHOP: list[dict[str, Any]] = [
    {
        "id": "glasses_classic",
        "name": "Lunettes rondes de Gland Pion",
        "icon": "👓",
        "cost": 0,
        "desc": "Le look culte du rookie qui inspecte l'échiquier à la loupe.",
        "badge": "👓 Classique",
    },
    {
        "id": "glasses_gold",
        "name": "Lunettes d'Or de Maître Noisette",
        "icon": "🕶️",
        "cost": 40,
        "desc": "Monture dorée anti-gaffes pour repérer les fous snipers à l'autre bout de l'échiquier.",
        "badge": "🕶️ Or Bruni",
    },
    {
        "id": "hat_explorer",
        "name": "Sac & Chapeau d'Explorateur",
        "icon": "🎒",
        "cost": 75,
        "desc": "Équipement officiel pour partir à la chasse aux pièges < 1400 ELO.",
        "badge": "🎒 Explorateur",
    },
    {
        "id": "oak_crown",
        "name": "Couronne de Feuilles de Chêne",
        "icon": "🌿",
        "cost": 120,
        "desc": "Tressée par Maître Noisette pour les joueurs qui ne donnent plus leur Dame.",
        "badge": "🌿 Couronne Chêne",
    },
    {
        "id": "gm_cape",
        "name": "Cape du Chêne Puissant",
        "icon": "👑",
        "cost": 180,
        "desc": "La cape royale vert forêt & or du Club 1400+.",
        "badge": "👑 Cape GM",
    },
]

DAILY_QUEST_SPECS: list[dict[str, Any]] = [
    {
        "id": "pins_puzzles",
        "icon": "📌",
        "title": "Repère 3 motifs tactiques aujourd'hui pour nourrir Maître Noisette",
        "event": "puzzle_solved",
        "target": 3,
        "reward_nuts": 25,
    },
    {
        "id": "blunder_reflex",
        "icon": "⏱️",
        "title": "Sauve 3 pièces au Réflexe Anti-Gaffe (5s) ou Check-up C.C.T.",
        "event": "piece_saved",
        "target": 3,
        "reward_nuts": 25,
    },
    {
        "id": "opening_survival",
        "icon": "🐿️",
        "title": "Termine 1 étude d'ouverture ou piège en Mode Survie Écureuil",
        "event": "opening_or_trap",
        "target": 1,
        "reward_nuts": 30,
    },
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
    {"id": "first_step", "title": "Premier Germe", "desc": "Terminer ta première étude guidée avec Gland Pion.", "icon": "🌱", "tier": "bronze", "xp": 50, "target": 1},
    {"id": "flawless_drill", "title": "Zéro Noisette Cassée", "desc": "Réussir un Drill mémoire ou une séance sans aucune erreur.", "icon": "🎯", "tier": "bronze", "xp": 60, "target": 1},
    {"id": "phoenix_1", "title": "Revanche du Gland", "desc": "Maîtriser ta première erreur dans « À retravailler ».", "icon": "🔥", "tier": "bronze", "xp": 50, "target": 1},
    {"id": "sparring_warrior", "title": "Survivant de l'Écureuil", "desc": "Compléter 3 sessions de Sparring face à Maître Noisette.", "icon": "🐿️", "tier": "bronze", "xp": 60, "target": 3},
    {"id": "streak_3", "title": "Pousse Régulière", "desc": "T'entraîner 3 jours d'affilée.", "icon": "🌿", "tier": "bronze", "xp": 60, "target": 3},
    {"id": "chapter_master", "title": "Gland d'Or du Chapitre", "desc": "Valider ton premier Quiz de chapitre.", "icon": "🌰", "tier": "silver", "xp": 100, "target": 1},
    {"id": "trap_hunter", "title": "Anti-Pièges de Récré", "desc": "Maîtriser 3 lignes pièges < 1400 ELO (Bowdler, Hillbilly, Damiano…).", "icon": "🪤", "tier": "silver", "xp": 80, "target": 3},
    {"id": "clean_hattrick", "title": "Triplé Sans Gaffe", "desc": "Enchaîner 3 séances ou drills sans aucune erreur.", "icon": "✨", "tier": "silver", "xp": 100, "target": 3},
    {"id": "polyglot", "title": "Écureuil Curieux", "desc": "Maîtriser au moins 1 étude dans 3 ouvertures différentes.", "icon": "🗺️", "tier": "silver", "xp": 80, "target": 3},
    {"id": "phoenix_5", "title": "Bocal Blindé", "desc": "Maîtriser 5 positions dans « À retravailler ».", "icon": "🫙", "tier": "silver", "xp": 100, "target": 5},
    {"id": "centurion", "title": "Centurion de la Loupe", "desc": "Trouver 100 meilleurs coups du premier coup.", "icon": "🔍", "tier": "gold", "xp": 100, "target": 100},
    {"id": "streak_7", "title": "Racines Profondes", "desc": "T'entraîner 7 jours consécutifs.", "icon": "🌳", "tier": "gold", "xp": 120, "target": 7},
    {"id": "caro_expert", "title": "Forteresse Caro-Kann", "desc": "Maîtriser 5 études de la Défense Caro-Kann.", "icon": "🏰", "tier": "gold", "xp": 120, "target": 5},
    {"id": "london_expert", "title": "Bâtisseur de Londres", "desc": "Maîtriser 5 études du Système de Londres.", "icon": "🏛️", "tier": "gold", "xp": 120, "target": 5},
    {"id": "vienna_expert", "title": "Stratège de Vienne", "desc": "Maîtriser 4 études de la Partie Viennoise.", "icon": "⚡", "tier": "gold", "xp": 120, "target": 4},
    {"id": "grand_collector", "title": "Couronne du Chêne Puissant", "desc": "Terminer 100% d'une ouverture complète (études + quiz).", "icon": "👑", "tier": "legend", "xp": 200, "target": 1},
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
    g.setdefault("bonus_nuts", 0)
    g.setdefault("spent_nuts", 0)
    g.setdefault("shop_owned", ["glasses_classic"])
    g.setdefault("equipped_item", "glasses_classic")
    g.setdefault("daily_quests", {})
    g.setdefault("blunder_jar_log", {})
    return g


def record_activity(history: dict[str, Any], *, clean_drill: bool | None = None) -> None:
    """Record today's training activity, update clean streak, and feed the Blunder Jar."""
    g = ensure_gamification(history)
    today = datetime.now(timezone.utc).date().isoformat()
    dates = set(g.get("active_dates") or [])
    dates.add(today)
    g["active_dates"] = sorted(dates)[-120:]
    if clean_drill is True:
        g["clean_streak"] = int(g.get("clean_streak", 0)) + 1
        g["best_clean_streak"] = max(int(g.get("best_clean_streak", 0)), g["clean_streak"])
        jar = g.setdefault("blunder_jar_log", {})
        jar[today] = int(jar.get(today, 0)) + 2
        dq = g.setdefault("daily_quests", {}).setdefault(today, {})
        dq["opening_or_trap"] = int(dq.get("opening_or_trap", 0)) + 1
    elif clean_drill is False:
        g["clean_streak"] = 0


def record_chessnuts_event(history: dict[str, Any], event_type: str, count: int = 1, *, saved_pieces: int = 1) -> int:
    """Record a ChessNuts gameplay event (puzzle_solved, piece_saved, opening_or_trap) and return bonus nuts earned."""
    g = ensure_gamification(history)
    today = datetime.now(timezone.utc).date().isoformat()
    dates = set(g.get("active_dates") or [])
    dates.add(today)
    g["active_dates"] = sorted(dates)[-120:]

    dq = g.setdefault("daily_quests", {}).setdefault(today, {})
    dq[event_type] = int(dq.get(event_type, 0)) + max(1, int(count))

    if saved_pieces > 0:
        jar = g.setdefault("blunder_jar_log", {})
        jar[today] = int(jar.get(today, 0)) + int(saved_pieces)

    # Award direct mini-reward + check if any daily quest just completed
    earned = 5 * max(1, int(count))
    claimed = set(dq.get("_claimed") or [])
    for q in DAILY_QUEST_SPECS:
        if q["id"] not in claimed and int(dq.get(q["event"], 0)) >= q["target"]:
            claimed.add(q["id"])
            earned += int(q["reward_nuts"])
    dq["_claimed"] = sorted(claimed)
    g["bonus_nuts"] = int(g.get("bonus_nuts", 0)) + earned
    return earned


def buy_or_equip_shop_item(history: dict[str, Any], item_id: str, library: dict[str, Any] | None = None) -> tuple[bool, str]:
    """Equip an owned Gland Pion item, or purchase it using earned ChessNuts."""
    item = next((x for x in CHESSNUTS_SHOP if x["id"] == item_id), None)
    if not item:
        return False, "Objet introuvable."
    g = ensure_gamification(history)
    owned = list(g.get("shop_owned") or ["glasses_classic"])
    if item_id in owned:
        g["equipped_item"] = item_id
        return True, f"Gland Pion porte maintenant : {item['icon']} {item['name']} !"
    summary = evaluate_gamification(history, library)
    balance = int(summary["chessnuts_balance"])
    cost = int(item["cost"])
    if balance < cost:
        return False, f"Il te manque {cost - balance} 🌰 ChessNuts pour débloquer {item['name']}."
    owned.append(item_id)
    g["shop_owned"] = owned
    g["spent_nuts"] = int(g.get("spent_nuts", 0)) + cost
    g["equipped_item"] = item_id
    return True, f"Débloqué et équipé ! {item['icon']} {item['name']} (-{cost} 🌰)."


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
    studies = history.get("course_progress", {}).get("studies", {})
    drilled = sum(1 for v in studies.values() if isinstance(v, dict) and v.get("drill"))
    return max(total, drilled * 7)


def _rank_for_xp(xp: int) -> tuple[dict[str, Any], dict[str, Any] | None, int, int]:
    current = GROWTH_STAGES[0]
    next_rank = GROWTH_STAGES[1] if len(GROWTH_STAGES) > 1 else None
    for idx, stage in enumerate(GROWTH_STAGES):
        if xp >= stage["min_xp"]:
            current = stage
            next_rank = GROWTH_STAGES[idx + 1] if idx + 1 < len(GROWTH_STAGES) else None
    if next_rank is None:
        return current, None, 100, 0
    span = max(1, next_rank["min_xp"] - current["min_xp"])
    pct = max(0, min(100, round((xp - current["min_xp"]) / span * 100)))
    return current, next_rank, pct, max(0, next_rank["min_xp"] - xp)


def _compute_blunder_jar(history: dict[str, Any], clean_sessions: int, mastered_reworks: int) -> dict[str, Any]:
    g = ensure_gamification(history)
    jar_log = g.get("blunder_jar_log") or {}
    today = datetime.now(timezone.utc).date()
    week_cutoff = today - timedelta(days=6)

    week_saved = 0
    total_saved = 0
    for raw_d, cnt in jar_log.items():
        val = max(0, int(cnt))
        total_saved += val
        try:
            d = date.fromisoformat(str(raw_d)[:10])
            if d >= week_cutoff:
                week_saved += val
        except ValueError:
            continue

    # Also credit recent clean opening sessions in the last 7 days
    for s in history.get("sessions", []):
        if s.get("mastered"):
            total_saved += 1
            try:
                d = date.fromisoformat(str(s.get("date", ""))[:10])
                if d >= week_cutoff:
                    week_saved += 1
            except ValueError:
                pass

    total_saved = max(total_saved, clean_sessions + mastered_reworks)

    if week_saved == 0:
        quip = "Le bocal est vide ! Lance un Réflexe Anti-Gaffe ou un puzzle C.C.T. pour sauver ta première pièce de la semaine. 🐿️"
    elif week_saved < 5:
        quip = f"{week_saved} pièce{'s' if week_saved > 1 else ''} NON donnée{'s' if week_saved > 1 else ''} cette semaine ! Gland Pion commence à ranger sa loupe. 🌱"
    elif week_saved < 15:
        quip = f"{week_saved} pièces sauvées cette semaine ! Maître Noisette cache ses noisettes dans ton bocal. 🌰"
    else:
        quip = f"{week_saved} pièces sauvées cette semaine ! Ton Bocal à Gaffes déborde — le Club 1400+ tremble déjà ! 👑"

    return {"week_saved": week_saved, "total_saved": total_saved, "quip": quip}


def evaluate_gamification(
    history: dict[str, Any],
    library: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Compute XP, Gland Pion Growth Stage, ChessNuts currency, Daily Nut-Quests, Blunder Jar, Streaks & Achievements."""
    g = ensure_gamification(history)
    studies_prog = history.get("course_progress", {}).get("studies", {})
    chapters_prog = history.get("course_progress", {}).get("chapters", {})
    mistakes = history.get("mistakes", {})
    sessions = history.get("sessions", [])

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

    hist_clean_run = 0
    hist_best_run = 0
    for s in reversed(sessions):
        if s.get("mastered"):
            hist_clean_run += 1
            hist_best_run = max(hist_best_run, hist_clean_run)
        else:
            hist_clean_run = 0
    best_clean_streak = max(int(g.get("best_clean_streak", 0)), hist_best_run)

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

    # ChessNuts currency (🌰)
    total_nuts_earned = (total_xp // 5) + (streak_current * 10) + int(g.get("bonus_nuts", 0))
    spent_nuts = int(g.get("spent_nuts", 0))
    chessnuts_balance = max(0, total_nuts_earned - spent_nuts)

    # Daily Nut-Quests
    today = datetime.now(timezone.utc).date().isoformat()
    dq_today = (g.get("daily_quests") or {}).get(today) or {}
    daily_quests_out: list[dict[str, Any]] = []
    for q in DAILY_QUEST_SPECS:
        val = int(dq_today.get(q["event"], 0))
        done = val >= q["target"]
        daily_quests_out.append({
            **q,
            "current": min(val, q["target"]),
            "done": done,
            "percent": min(100, round(min(val, q["target"]) / max(q["target"], 1) * 100)),
        })

    blunder_jar = _compute_blunder_jar(history, clean_sessions, mastered_reworks)
    equipped_id = g.get("equipped_item") or "glasses_classic"
    equipped_item = next((x for x in CHESSNUTS_SHOP if x["id"] == equipped_id), CHESSNUTS_SHOP[0])

    return {
        "xp": total_xp,
        "rank": rank,
        "next_rank": next_rank,
        "rank_percent": rank_percent,
        "xp_to_next": xp_to_next,
        "growth_stages": GROWTH_STAGES,
        "streak_current": streak_current,
        "streak_best": streak_best,
        "clean_streak": int(g.get("clean_streak", 0)),
        "best_clean_streak": best_clean_streak,
        "unlocked_count": sum(1 for a in achievements_out if a["unlocked"]),
        "total_count": len(achievements_out),
        "achievements": achievements_out,
        "newly_unlocked": newly_unlocked,
        "chessnuts_balance": chessnuts_balance,
        "chessnuts_earned": total_nuts_earned,
        "daily_quests": daily_quests_out,
        "blunder_jar": blunder_jar,
        "shop_owned": list(g.get("shop_owned") or ["glasses_classic"]),
        "equipped_item": equipped_item,
    }
