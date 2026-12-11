"""Bidirectional private GitHub Gist sync for ChessNuts (PC <-> Android PWA)."""

from __future__ import annotations

import json
import os
import re
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests

SYNC_CONFIG_PATH = Path(__file__).parent / "sync_config.json"
DEFAULT_PROFILE = "HK43M"
GITHUB_API = "https://api.github.com"

_SYNC_LOCK = threading.Lock()
_LAST_BG_STATUS: dict[str, Any] = {"ok": None, "last_sync": None, "error": None}


def sanitize_profile(profile: str | None) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "", (profile or "").strip())
    return cleaned or DEFAULT_PROFILE


def gist_filename(profile: str) -> str:
    return f"chessnuts-progress-{sanitize_profile(profile).lower()}.json"


def legacy_gist_filename(profile: str) -> str:
    return f"chessanal-progress-{sanitize_profile(profile).lower()}.json"


def _github_headers(token: str) -> dict[str, str]:
    return {
        "Authorization": f"Bearer {token.strip()}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "ChessNuts-Sync/1.0",
    }


def load_sync_config(path: Path = SYNC_CONFIG_PATH) -> dict[str, Any]:
    cfg: dict[str, Any] = {
        "token": "",
        "profile": DEFAULT_PROFILE,
        "gist_id": "",
        "last_sync": "",
        "auto_sync": True,
    }
    if path.is_file():
        try:
            loaded = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(loaded, dict):
                cfg.update(loaded)
        except (OSError, json.JSONDecodeError):
            pass
    if not cfg.get("token"):
        env_token = (
            os.environ.get("CHESSNUTS_GIST_TOKEN")
            or os.environ.get("CHESSANAL_GIST_TOKEN")
            or os.environ.get("GITHUB_GIST_TOKEN")
            or ""
        )
        if env_token:
            cfg["token"] = env_token.strip()
    cfg["profile"] = sanitize_profile(cfg.get("profile"))
    return cfg


def save_sync_config(cfg: dict[str, Any], path: Path = SYNC_CONFIG_PATH) -> dict[str, Any]:
    data = {
        "token": (cfg.get("token") or "").strip(),
        "profile": sanitize_profile(cfg.get("profile")),
        "gist_id": (cfg.get("gist_id") or "").strip(),
        "last_sync": (cfg.get("last_sync") or "").strip(),
        "auto_sync": bool(cfg.get("auto_sync", True)),
    }
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    return data


def get_last_bg_status() -> dict[str, Any]:
    return dict(_LAST_BG_STATUS)


# ---------------------------------------------------------------------------
# Canonical schema normalization & conflict-free smart merge
# ---------------------------------------------------------------------------

def _normalize_mistake(key: str, raw: dict[str, Any]) -> dict[str, Any]:
    opening_id = raw.get("opening_id") or raw.get("openingId") or ""
    fen_key = raw.get("fen_key") or raw.get("fenKey") or ""
    canonical_key = key or f"{opening_id}::{fen_key}"
    return {
        "key": canonical_key,
        "opening_id": opening_id,
        "opening_name": raw.get("opening_name") or raw.get("openingName") or "",
        "variation_id": raw.get("variation_id") if "variation_id" in raw else raw.get("variationId"),
        "variation_label": raw.get("variation_label") or raw.get("variationLabel") or "Ligne principale",
        "fen": raw.get("fen") or "",
        "fen_key": fen_key,
        "user_color": raw.get("user_color") or raw.get("userColor") or "w",
        "moves_san": list(raw.get("moves_san") or raw.get("movesSan") or []),
        "moves_uci": list(raw.get("moves_uci") or raw.get("movesUci") or []),
        "played_san": raw.get("played_san") or raw.get("playedSan") or "",
        "best_uci": raw.get("best_uci") or raw.get("bestUci") or "",
        "best_san": raw.get("best_san") or raw.get("bestSan") or "",
        "note": raw.get("note") or "",
        "elo": int(raw.get("elo") or 1100),
        "loss_cp": raw.get("loss_cp") if "loss_cp" in raw else raw.get("lossCp"),
        "mistakes_count": int(raw.get("mistakes_count") or raw.get("mistakesCount") or 1),
        "rework_successes": int(raw.get("rework_successes") or raw.get("reworkSuccesses") or 0),
        "mastered": bool(raw.get("mastered", False)),
        "last_seen": str(raw.get("last_seen") or raw.get("lastSeen") or ""),
        "last_reviewed": str(raw.get("last_reviewed") or raw.get("lastReviewed") or ""),
    }


def _normalize_session(raw: dict[str, Any]) -> dict[str, Any]:
    total = int(raw.get("total_moves") or raw.get("totalMoves") or 0)
    first_try = int(raw.get("first_try_correct") or raw.get("firstTryCorrect") or 0)
    mistakes = int(raw.get("mistakes_count") or raw.get("mistakesCount") or 0)
    accuracy = raw.get("accuracy")
    if accuracy is None:
        accuracy = round(first_try / max(total, 1) * 100) if total else 0
    return {
        "date": str(raw.get("date") or ""),
        "opening_id": raw.get("opening_id") or raw.get("openingId") or "",
        "opening_name": raw.get("opening_name") or raw.get("openingName") or "",
        "variation_id": raw.get("variation_id") if "variation_id" in raw else raw.get("variationId"),
        "variation_label": raw.get("variation_label") or raw.get("variationLabel") or "Ligne principale",
        "elo": int(raw.get("elo") or 1100),
        "total_moves": total,
        "first_try_correct": first_try,
        "mistakes_count": mistakes,
        "accuracy": int(accuracy),
        "mastered": bool(raw.get("mastered", mistakes == 0 and total > 0)),
    }


def normalize_history(data: dict[str, Any] | None) -> dict[str, Any]:
    if not isinstance(data, dict):
        return {
            "version": 2,
            "mistakes": {},
            "sessions": [],
            "course_progress": {"studies": {}, "chapters": {}},
            "gamification": {"active_dates": [], "unlocked": {}, "clean_streak": 0, "best_clean_streak": 0},
        }
    mistakes_raw = data.get("mistakes") or {}
    mistakes = {}
    if isinstance(mistakes_raw, dict):
        for k, v in mistakes_raw.items():
            if isinstance(v, dict):
                norm = _normalize_mistake(k, v)
                mistakes[norm["key"]] = norm

    sessions_raw = data.get("sessions") or []
    sessions = [_normalize_session(s) for s in sessions_raw if isinstance(s, dict)]

    cp_raw = data.get("course_progress") or data.get("courseProgress") or {}
    studies: dict[str, dict[str, Any]] = {}
    for sid, sval in (cp_raw.get("studies") or {}).items():
        if isinstance(sval, dict):
            studies[sid] = {
                "learn": bool(sval.get("learn", False)),
                "drill": bool(sval.get("drill", False)),
                "sparring": bool(sval.get("sparring", False)),
                "updated_at": str(sval.get("updated_at") or sval.get("updatedAt") or ""),
            }
    chapters: dict[str, dict[str, Any]] = {}
    for cid, cval in (cp_raw.get("chapters") or {}).items():
        if isinstance(cval, dict):
            chapters[cid] = {
                "quiz": bool(cval.get("quiz", False)),
                "updated_at": str(cval.get("updated_at") or cval.get("updatedAt") or ""),
            }

    gam_raw = data.get("gamification") or {}
    if not isinstance(gam_raw, dict):
        gam_raw = {}
    active_dates = sorted({str(d)[:10] for d in (gam_raw.get("active_dates") or gam_raw.get("activeDates") or []) if d})[-120:]
    unlocked_raw = gam_raw.get("unlocked") or {}
    unlocked = {str(k): str(v) for k, v in unlocked_raw.items() if k} if isinstance(unlocked_raw, dict) else {}
    gamification = {
        "active_dates": active_dates,
        "unlocked": unlocked,
        "clean_streak": int(gam_raw.get("clean_streak") or gam_raw.get("cleanStreak") or 0),
        "best_clean_streak": int(gam_raw.get("best_clean_streak") or gam_raw.get("bestCleanStreak") or 0),
    }

    return {
        "version": 2,
        "mistakes": mistakes,
        "sessions": sessions,
        "course_progress": {"studies": studies, "chapters": chapters},
        "gamification": gamification,
    }


def _mistake_activity_ts(item: dict[str, Any]) -> str:
    return max(item.get("last_seen", "") or "", item.get("last_reviewed", "") or "")


def merge_histories(local_raw: dict[str, Any] | None, remote_raw: dict[str, Any] | None) -> dict[str, Any]:
    """Conflict-free bidirectional merge of PC and Android progression."""
    local = normalize_history(local_raw)
    remote = normalize_history(remote_raw)

    # 1. Course progress: boolean OR (progress never regresses across devices)
    merged_studies: dict[str, dict[str, Any]] = {}
    all_study_ids = set(local["course_progress"]["studies"]) | set(remote["course_progress"]["studies"])
    for sid in all_study_ids:
        ls = local["course_progress"]["studies"].get(sid, {})
        rs = remote["course_progress"]["studies"].get(sid, {})
        drill = bool(ls.get("drill")) or bool(rs.get("drill"))
        learn = bool(ls.get("learn")) or bool(rs.get("learn")) or drill
        sparring = bool(ls.get("sparring")) or bool(rs.get("sparring"))
        merged_studies[sid] = {
            "learn": learn,
            "drill": drill,
            "sparring": sparring,
            "updated_at": max(ls.get("updated_at", ""), rs.get("updated_at", "")),
        }

    merged_chapters: dict[str, dict[str, Any]] = {}
    all_ch_ids = set(local["course_progress"]["chapters"]) | set(remote["course_progress"]["chapters"])
    for cid in all_ch_ids:
        lc = local["course_progress"]["chapters"].get(cid, {})
        rc = remote["course_progress"]["chapters"].get(cid, {})
        merged_chapters[cid] = {
            "quiz": bool(lc.get("quiz")) or bool(rc.get("quiz")),
            "updated_at": max(lc.get("updated_at", ""), rc.get("updated_at", "")),
        }

    # 2. Mistakes: latest activity timestamp determines mastered state; keep max counts
    merged_mistakes: dict[str, dict[str, Any]] = {}
    all_m_keys = set(local["mistakes"]) | set(remote["mistakes"])
    for key in all_m_keys:
        lm = local["mistakes"].get(key)
        rm = remote["mistakes"].get(key)
        if lm and not rm:
            merged_mistakes[key] = dict(lm)
        elif rm and not lm:
            merged_mistakes[key] = dict(rm)
        else:
            assert lm is not None and rm is not None
            newer, older = (lm, rm) if _mistake_activity_ts(lm) >= _mistake_activity_ts(rm) else (rm, lm)
            merged = dict(newer)
            merged["mistakes_count"] = max(int(lm["mistakes_count"]), int(rm["mistakes_count"]))
            merged["rework_successes"] = max(int(lm["rework_successes"]), int(rm["rework_successes"]))
            merged["last_seen"] = max(lm.get("last_seen", ""), rm.get("last_seen", ""))
            merged["last_reviewed"] = max(lm.get("last_reviewed", ""), rm.get("last_reviewed", ""))
            if not merged.get("note") and older.get("note"):
                merged["note"] = older["note"]
            if not merged.get("variation_id") and older.get("variation_id"):
                merged["variation_id"] = older["variation_id"]
            merged_mistakes[key] = merged

    # 3. Sessions: deduplicate and sort newest first
    seen_sessions: set[tuple[Any, ...]] = set()
    merged_sessions: list[dict[str, Any]] = []
    for sess in sorted(local["sessions"] + remote["sessions"], key=lambda s: s.get("date", ""), reverse=True):
        sig = (
            sess.get("date", "")[:19],
            sess.get("opening_id", ""),
            sess.get("variation_label", ""),
            sess.get("total_moves", 0),
            sess.get("mistakes_count", 0),
        )
        if sig in seen_sessions:
            continue
        seen_sessions.add(sig)
        merged_sessions.append(sess)
        if len(merged_sessions) >= 100:
            break

    # 4. Gamification: union of active_dates and unlocked achievements, max streaks
    lg = local.get("gamification") or {}
    rg = remote.get("gamification") or {}
    merged_dates = sorted(set(lg.get("active_dates", [])) | set(rg.get("active_dates", [])))[-120:]
    merged_unlocked: dict[str, str] = {}
    for aid in set(lg.get("unlocked", {})) | set(rg.get("unlocked", {})):
        lt = lg.get("unlocked", {}).get(aid, "")
        rt = rg.get("unlocked", {}).get(aid, "")
        merged_unlocked[aid] = min(lt, rt) if (lt and rt) else (lt or rt)
    merged_gamification = {
        "active_dates": merged_dates,
        "unlocked": merged_unlocked,
        "clean_streak": max(int(lg.get("clean_streak", 0)), int(rg.get("clean_streak", 0))),
        "best_clean_streak": max(int(lg.get("best_clean_streak", 0)), int(rg.get("best_clean_streak", 0))),
    }

    return {
        "version": 2,
        "mistakes": merged_mistakes,
        "sessions": merged_sessions,
        "course_progress": {"studies": merged_studies, "chapters": merged_chapters},
        "gamification": merged_gamification,
    }


# ---------------------------------------------------------------------------
# GitHub Gist API client
# ---------------------------------------------------------------------------

def _extract_gist_content(gist_obj: dict[str, Any], filename: str, headers: dict[str, str]) -> dict[str, Any] | None:
    files = gist_obj.get("files") or {}
    file_entry = files.get(filename)
    if not file_entry:
        return None
    if file_entry.get("truncated") and file_entry.get("raw_url"):
        raw_resp = requests.get(file_entry["raw_url"], headers=headers, timeout=15)
        raw_resp.raise_for_status()
        return raw_resp.json()
    content = file_entry.get("content") or ""
    if not content.strip():
        return None
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        return None


def find_or_create_gist(
    token: str,
    profile: str,
    initial_history: dict[str, Any],
    *,
    gist_id: str | None = None,
) -> tuple[str, dict[str, Any], bool]:
    """Find an existing secret ChessNuts sync Gist or create a new one.

    Returns (gist_id, remote_history, was_created).
    """
    headers = _github_headers(token)
    filename = gist_filename(profile)
    legacy_filename = legacy_gist_filename(profile)

    # 1. Try cached gist_id directly
    if gist_id:
        resp = requests.get(f"{GITHUB_API}/gists/{gist_id.strip()}", headers=headers, timeout=15)
        if resp.status_code == 200:
            gist_obj = resp.json()
            remote = _extract_gist_content(gist_obj, filename, headers)
            if remote is None:
                remote = _extract_gist_content(gist_obj, legacy_filename, headers)
            if remote is not None:
                return gist_obj["id"], remote, False
        elif resp.status_code in (401, 403):
            resp.raise_for_status()

    # 2. Auto-discover among the user's gists (prefer new filename, fall back to legacy)
    list_resp = requests.get(f"{GITHUB_API}/gists", headers=headers, params={"per_page": 100}, timeout=15)
    list_resp.raise_for_status()
    summaries = list_resp.json()
    for target_name in (filename, legacy_filename):
        for summary in summaries:
            files = summary.get("files") or {}
            if target_name in files:
                full_resp = requests.get(f"{GITHUB_API}/gists/{summary['id']}", headers=headers, timeout=15)
                full_resp.raise_for_status()
                gist_obj = full_resp.json()
                remote = _extract_gist_content(gist_obj, target_name, headers) or {}
                return gist_obj["id"], remote, False

    # 3. Create a brand-new secret Gist
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    payload_data = {
        **normalize_history(initial_history),
        "profile": sanitize_profile(profile),
        "updated_at": now,
    }
    create_resp = requests.post(
        f"{GITHUB_API}/gists",
        headers=headers,
        json={
            "description": f"ChessNuts Sync ({sanitize_profile(profile)})",
            "public": False,
            "files": {
                filename: {
                    "content": json.dumps(payload_data, ensure_ascii=False, indent=2),
                }
            },
        },
        timeout=15,
    )
    create_resp.raise_for_status()
    created = create_resp.json()
    return created["id"], payload_data, True


def sync_with_gist(
    local_history: dict[str, Any],
    *,
    token: str,
    profile: str,
    gist_id: str | None = None,
    history_path: Path | None = None,
    config_path: Path = SYNC_CONFIG_PATH,
) -> dict[str, Any]:
    """Pull remote Gist, smart-merge with local history, save locally, and push merged state."""
    clean_token = (token or "").strip()
    clean_profile = sanitize_profile(profile)
    if not clean_token:
        return {"ok": False, "error": "Aucun token GitHub configuré."}

    try:
        with _SYNC_LOCK:
            resolved_id, remote_raw, created = find_or_create_gist(
                clean_token,
                clean_profile,
                local_history,
                gist_id=gist_id,
            )
            merged = merge_histories(local_history, remote_raw)
            now = datetime.now(timezone.utc).isoformat(timespec="seconds")

            if history_path is not None:
                history_path.write_text(json.dumps(merged, ensure_ascii=False, indent=2), encoding="utf-8")

            # Push merged data back if it differs from remote or wasn't just created
            if not created:
                remote_norm = normalize_history(remote_raw)
                if merged != remote_norm:
                    filename = gist_filename(clean_profile)
                    payload_data = {
                        **merged,
                        "profile": clean_profile,
                        "updated_at": now,
                    }
                    patch_resp = requests.patch(
                        f"{GITHUB_API}/gists/{resolved_id}",
                        headers=_github_headers(clean_token),
                        json={
                            "files": {
                                filename: {
                                    "content": json.dumps(payload_data, ensure_ascii=False, indent=2),
                                }
                            }
                        },
                        timeout=15,
                    )
                    patch_resp.raise_for_status()

            cfg = load_sync_config(config_path)
            cfg.update({"token": clean_token, "profile": clean_profile, "gist_id": resolved_id, "last_sync": now})
            save_sync_config(cfg, config_path)

            _LAST_BG_STATUS.update({"ok": True, "last_sync": now, "error": None})
            return {
                "ok": True,
                "gist_id": resolved_id,
                "merged": merged,
                "last_sync": now,
                "created": created,
            }
    except requests.HTTPError as exc:
        status = exc.response.status_code if exc.response is not None else "?"
        msg = (
            "Token GitHub invalide ou sans droit `gist` (HTTP 401/403)."
            if status in (401, 403)
            else f"Erreur GitHub Gist (HTTP {status})."
        )
        _LAST_BG_STATUS.update({"ok": False, "error": msg})
        return {"ok": False, "error": msg}
    except requests.RequestException:
        msg = "Impossible de joindre GitHub (hors ligne ?)."
        _LAST_BG_STATUS.update({"ok": False, "error": msg})
        return {"ok": False, "error": msg}


def trigger_background_sync(history_snapshot: dict[str, Any], history_path: Path) -> None:
    """Non-blocking background push+merge so training moves stay instantaneous."""
    cfg = load_sync_config()
    if not cfg.get("token") or not cfg.get("auto_sync", True):
        return

    snapshot_copy = json.loads(json.dumps(history_snapshot))

    def _worker() -> None:
        sync_with_gist(
            snapshot_copy,
            token=cfg["token"],
            profile=cfg["profile"],
            gist_id=cfg.get("gist_id") or None,
            history_path=history_path,
        )

    threading.Thread(target=_worker, daemon=True, name="chessnuts-gist-sync").start()
