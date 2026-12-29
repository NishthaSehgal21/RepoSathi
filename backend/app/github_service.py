"""Real GitHub OAuth & REST API client. Never fabricates repository data."""
from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx

from .config import GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, GITHUB_REDIRECT_URI

GITHUB_API = "https://api.github.com"
IMPORT_PATTERNS = [
    re.compile(r"""^\s*import\s+(?:.+?\s+from\s+)?['"]([^'"]+)['"]""", re.MULTILINE),
    re.compile(r"""^\s*from\s+(\.{0,2}[\w./]+)\s+import\s+""", re.MULTILINE),
    re.compile(r"""require\(\s*['"]([^'"]+)['"]\s*\)"""),
]


def _headers(token: str | None = None) -> dict[str, str]:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "RepoSathi-App/1.0",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def build_oauth_authorize_url(state: str) -> str:
    return (
        "https://github.com/login/oauth/authorize"
        f"?client_id={GITHUB_CLIENT_ID}"
        f"&redirect_uri={GITHUB_REDIRECT_URI}"
        f"&scope=read:user%20user:email%20repo"
        f"&state={state}"
    )


async def exchange_code_for_token(code: str) -> dict[str, Any]:
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.post(
            "https://github.com/login/oauth/access_token",
            headers={"Accept": "application/json"},
            data={
                "client_id": GITHUB_CLIENT_ID,
                "client_secret": GITHUB_CLIENT_SECRET,
                "code": code,
                "redirect_uri": GITHUB_REDIRECT_URI,
            },
        )
        resp.raise_for_status()
        data = resp.json()
        if "error" in data or not data.get("access_token"):
            raise ValueError(data.get("error_description") or data.get("error") or "OAuth exchange failed")
        return data


async def fetch_github_user(token: str) -> dict[str, Any]:
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(f"{GITHUB_API}/user", headers=_headers(token))
        resp.raise_for_status()
        return resp.json()


async def fetch_user_repositories(token: str | None, username: str | None = None) -> list[dict[str, Any]]:
    """List authenticated user's repos via token, or public repos for a username."""
    async with httpx.AsyncClient(timeout=20.0) as client:
        if token:
            url = f"{GITHUB_API}/user/repos?sort=updated&per_page=50&affiliation=owner,collaborator"
        elif username:
            url = f"{GITHUB_API}/users/{username}/repos?sort=updated&per_page=50"
        else:
            raise ValueError("GitHub access token or public username is required")
        resp = await client.get(url, headers=_headers(token))
        resp.raise_for_status()
        return resp.json()


async def fetch_repo_analytics_snapshot(
    full_name: str,
    window_days: int,
    token: str | None,
) -> dict[str, Any]:
    """Fetch real commits, languages, PRs, and issues from GitHub REST API."""
    since_dt = datetime.now(timezone.utc) - timedelta(days=window_days)
    since_iso = since_dt.isoformat()

    async with httpx.AsyncClient(timeout=25.0) as client:
        repo_r = await client.get(f"{GITHUB_API}/repos/{full_name}", headers=_headers(token))
        repo_r.raise_for_status()
        repo = repo_r.json()

        commits_r = await client.get(
            f"{GITHUB_API}/repos/{full_name}/commits",
            params={"since": since_iso, "per_page": 100},
            headers=_headers(token),
        )
        commits = commits_r.json() if commits_r.status_code == 200 else []
        if not isinstance(commits, list):
            commits = []

        langs_r = await client.get(
            f"{GITHUB_API}/repos/{full_name}/languages",
            headers=_headers(token),
        )
        languages = langs_r.json() if langs_r.status_code == 200 else {}
        if not isinstance(languages, dict):
            languages = {}

        prs_r = await client.get(
            f"{GITHUB_API}/repos/{full_name}/pulls",
            params={"state": "all", "per_page": 60, "sort": "updated", "direction": "desc"},
            headers=_headers(token),
        )
        prs = prs_r.json() if prs_r.status_code == 200 else []
        if not isinstance(prs, list):
            prs = []

        issues_r = await client.get(
            f"{GITHUB_API}/repos/{full_name}/issues",
            params={"state": "all", "per_page": 60, "sort": "updated", "direction": "desc"},
            headers=_headers(token),
        )
        raw_issues = issues_r.json() if issues_r.status_code == 200 else []
        issues = [
            it for it in (raw_issues if isinstance(raw_issues, list) else [])
            if "pull_request" not in it
        ]

        # Build daily buckets strictly from actual commits/PRs/issues
        daily_commits: dict[str, int] = {}
        daily_prs: dict[str, int] = {}
        daily_issues: dict[str, int] = {}

        for i in range(window_days):
            day = (since_dt + timedelta(days=i + 1)).strftime("%Y-%m-%d")
            daily_commits[day] = 0
            daily_prs[day] = 0
            daily_issues[day] = 0

        for c in commits:
            date_str = ((c.get("commit") or {}).get("author") or {}).get("date", "")
            day = date_str[:10]
            if day in daily_commits:
                daily_commits[day] += 1

        open_prs = closed_prs = merged_prs = 0
        for pr in prs:
            state = pr.get("state")
            if pr.get("merged_at"):
                merged_prs += 1
            elif state == "open":
                open_prs += 1
            else:
                closed_prs += 1
            day = (pr.get("created_at") or "")[:10]
            if day in daily_prs:
                daily_prs[day] += 1

        open_issues = closed_issues = 0
        for iss in issues:
            if iss.get("state") == "open":
                open_issues += 1
            else:
                closed_issues += 1
            day = (iss.get("created_at") or "")[:10]
            if day in daily_issues:
                daily_issues[day] += 1

        # Real health indicators derived from actual repo metadata
        has_description = bool(repo.get("description"))
        has_license = bool(repo.get("license"))
        recent_activity = len(commits) > 0
        health_score = 40
        if has_description:
            health_score += 15
        if has_license:
            health_score += 15
        if recent_activity:
            health_score += 20
        if open_issues <= 20:
            health_score += 10

        return {
            "full_name": full_name,
            "default_branch": repo.get("default_branch", "main"),
            "stars_count": repo.get("stargazers_count", 0),
            "forks_count": repo.get("forks_count", 0),
            "open_issues_count": open_issues,
            "closed_issues_count": closed_issues,
            "open_prs_count": open_prs,
            "merged_prs_count": merged_prs,
            "closed_prs_count": closed_prs,
            "commits_count": len(commits),
            "languages": languages,
            "daily_series": [
                {
                    "date": day,
                    "commits": daily_commits[day],
                    "prs": daily_prs[day],
                    "issues": daily_issues[day],
                }
                for day in sorted(daily_commits.keys())
            ],
            "health": {
                "score": min(100, health_score),
                "has_description": has_description,
                "has_license": has_license,
                "recent_activity": recent_activity,
                "pushed_at": repo.get("pushed_at"),
            },
        }


async def fetch_repo_tree_and_dependencies(
    full_name: str,
    branch: str,
    token: str | None,
) -> dict[str, Any]:
    """Fetch real GitHub repository tree and extract real import edges for up to 20 source files."""
    async with httpx.AsyncClient(timeout=25.0) as client:
        tree_r = await client.get(
            f"{GITHUB_API}/repos/{full_name}/git/trees/{branch}",
            params={"recursive": "1"},
            headers=_headers(token),
        )
        tree_r.raise_for_status()
        raw_tree = tree_r.json().get("tree", [])

        nodes = [
            {
                "path": item["path"],
                "type": "dir" if item["type"] == "tree" else "file",
                "size": item.get("size", 0),
            }
            for item in raw_tree[:400]
        ]

        code_files = [
            n["path"]
            for n in nodes
            if n["type"] == "file"
            and n["path"].endswith((".ts", ".tsx", ".js", ".jsx", ".py"))
            and n.get("size", 0) < 40000
        ][:20]

        file_paths_set = {n["path"] for n in nodes if n["type"] == "file"}
        edges: list[dict[str, str]] = []
        imports_by_file: dict[str, list[str]] = {}

        for path in code_files:
            content_r = await client.get(
                f"{GITHUB_API}/repos/{full_name}/contents/{path}",
                params={"ref": branch},
                headers={**_headers(token), "Accept": "application/vnd.github.raw+json"},
            )
            if content_r.status_code != 200:
                continue
            text = content_r.text
            found_imports: list[str] = []
            for pattern in IMPORT_PATTERNS:
                for match in pattern.findall(text):
                    if match not in found_imports:
                        found_imports.append(match)
            imports_by_file[path] = found_imports[:25]

            # Resolve relative edges against actual repo paths
            base_dir = path.rsplit("/", 1)[0] if "/" in path else ""
            for imp in found_imports:
                if imp.startswith("."):
                    parts = [p for p in (base_dir + "/" + imp).split("/") if p and p != "."]
                    resolved_parts: list[str] = []
                    for part in parts:
                        if part == "..":
                            if resolved_parts:
                                resolved_parts.pop()
                        else:
                            resolved_parts.append(part)
                    stem = "/".join(resolved_parts)
                    for candidate in (
                        stem,
                        f"{stem}.ts",
                        f"{stem}.tsx",
                        f"{stem}.js",
                        f"{stem}.jsx",
                        f"{stem}.py",
                        f"{stem}/index.ts",
                        f"{stem}/index.tsx",
                    ):
                        if candidate in file_paths_set:
                            edges.append({"source": path, "target": candidate, "specifier": imp})
                            break

        return {
            "full_name": full_name,
            "branch": branch,
            "nodes": nodes,
            "analyzed_files": code_files,
            "imports_by_file": imports_by_file,
            "edges": edges,
        }
