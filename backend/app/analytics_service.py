"""Aggregate real user-scoped analytics from stored GitHub snapshots and user workflows."""
from __future__ import annotations

import json
import time
from typing import Any

from .database import get_conn


def compute_user_analytics(user_id: str, window_days: int, project_id: str | None = None) -> dict[str, Any]:
    with get_conn() as conn:
        gh_row = conn.execute(
            "SELECT github_username, connected_at FROM github_connections WHERE user_id = ?",
            (user_id,),
        ).fetchone()

        proj_query = "SELECT * FROM projects WHERE user_id = ?"
        proj_params: list[Any] = [user_id]
        if project_id:
            proj_query += " AND id = ?"
            proj_params.append(project_id)
        projects = conn.execute(proj_query, proj_params).fetchall()

        wf_rows = conn.execute(
            "SELECT id, status, created_at, updated_at FROM workflows WHERE user_id = ?",
            (user_id,),
        ).fetchall()

        snap_query = "SELECT project_id, payload_json, fetched_at FROM repo_snapshots WHERE user_id = ? AND window_days = ?"
        snap_params: list[Any] = [user_id, window_days]
        if project_id:
            snap_query += " AND project_id = ?"
            snap_params.append(project_id)
        snapshots = conn.execute(snap_query, snap_params).fetchall()

    # Workflow health (always real from user's own DB records)
    workflow_counts: dict[str, int] = {
        "total": len(wf_rows),
        "draft": 0,
        "pending": 0,
        "running": 0,
        "needs_review": 0,
        "waiting_approval": 0,
        "verified": 0,
        "failed": 0,
        "blocked": 0,
        "stale": 0,
    }
    for row in wf_rows:
        st = row["status"]
        if st in workflow_counts:
            workflow_counts[st] += 1

    if not snapshots:
        return {
            "data_status": "no_github_data" if not gh_row else "sync_required",
            "github_connected": bool(gh_row),
            "github_username": gh_row["github_username"] if gh_row else None,
            "window_days": window_days,
            "selected_project_id": project_id,
            "repositories_count": len(projects),
            "summary": None,
            "daily_series": [],
            "heatmap": [],
            "languages": [],
            "repository_health": [],
            "workflow_health": workflow_counts,
            "ai_usage": None,  # Unavailable until a real AI provider reports usage
            "last_synced_at": None,
        }

    # Aggregate strictly across actual persisted GitHub snapshots
    daily_map: dict[str, dict[str, int]] = {}
    language_bytes: dict[str, int] = {}
    repo_health_list: list[dict[str, Any]] = []
    totals = {
        "commits": 0,
        "open_prs": 0,
        "merged_prs": 0,
        "closed_prs": 0,
        "open_issues": 0,
        "closed_issues": 0,
        "stars": 0,
        "forks": 0,
    }
    latest_sync = 0

    for snap in snapshots:
        payload = json.loads(snap["payload_json"])
        latest_sync = max(latest_sync, int(snap["fetched_at"]))
        totals["commits"] += int(payload.get("commits_count", 0))
        totals["open_prs"] += int(payload.get("open_prs_count", 0))
        totals["merged_prs"] += int(payload.get("merged_prs_count", 0))
        totals["closed_prs"] += int(payload.get("closed_prs_count", 0))
        totals["open_issues"] += int(payload.get("open_issues_count", 0))
        totals["closed_issues"] += int(payload.get("closed_issues_count", 0))
        totals["stars"] += int(payload.get("stars_count", 0))
        totals["forks"] += int(payload.get("forks_count", 0))

        for pt in payload.get("daily_series", []):
            d = pt["date"]
            bucket = daily_map.setdefault(d, {"date": d, "commits": 0, "prs": 0, "issues": 0})
            bucket["commits"] += int(pt.get("commits", 0))
            bucket["prs"] += int(pt.get("prs", 0))
            bucket["issues"] += int(pt.get("issues", 0))

        for lang, num in (payload.get("languages") or {}).items():
            language_bytes[lang] = language_bytes.get(lang, 0) + int(num)

        health = payload.get("health") or {}
        repo_health_list.append(
            {
                "project_id": snap["project_id"],
                "full_name": payload.get("full_name"),
                "score": health.get("score", 0),
                "has_description": bool(health.get("has_description")),
                "has_license": bool(health.get("has_license")),
                "recent_activity": bool(health.get("recent_activity")),
                "pushed_at": health.get("pushed_at"),
            }
        )

    total_bytes = sum(language_bytes.values()) or 1
    languages_out = [
        {
            "language": lang,
            "bytes": b,
            "share": round((b / total_bytes) * 100, 1),
        }
        for lang, b in sorted(language_bytes.items(), key=lambda x: x[1], reverse=True)[:8]
    ]

    daily_sorted = [daily_map[k] for k in sorted(daily_map.keys())]
    heatmap = [
        {"date": d["date"], "count": d["commits"] + d["prs"] + d["issues"]}
        for d in daily_sorted
    ]

    return {
        "data_status": "live",
        "github_connected": bool(gh_row),
        "github_username": gh_row["github_username"] if gh_row else None,
        "window_days": window_days,
        "selected_project_id": project_id,
        "repositories_count": len(projects),
        "summary": totals,
        "daily_series": daily_sorted,
        "heatmap": heatmap,
        "languages": languages_out,
        "repository_health": repo_health_list,
        "workflow_health": workflow_counts,
        "ai_usage": None,  # Never fabricate AI usage or billing
        "last_synced_at": latest_sync or int(time.time()),
    }
