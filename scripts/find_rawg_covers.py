#!/usr/bin/env python3
"""Search RAWG for game-cover candidates without downloading or publishing them."""

import argparse
import json
import os
import re
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

API_URL = "https://api.rawg.io/api/games"
PAGE_SIZE = 5
MAX_ATTEMPTS = 5


class RawgError(Exception):
    """A sanitized RAWG or network error that never includes the API key."""


def normalize_title(value):
    decomposed = unicodedata.normalize("NFKD", value.casefold())
    ascii_text = decomposed.encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]+", "", ascii_text)


def simplify_result(game, query, position):
    name = game.get("name", "")
    platforms = [
        item.get("platform", {}).get("name", "")
        for item in game.get("platforms") or []
        if item.get("platform", {}).get("name")
    ]
    return {
        "rawg_id": game.get("id"),
        "name": name,
        "slug": game.get("slug"),
        "released": game.get("released"),
        "background_image": game.get("background_image"),
        "metacritic": game.get("metacritic"),
        "platforms": platforms,
        "position": position,
        "exact_name": normalize_title(name) == normalize_title(query),
    }


def request_games(title, api_key):
    params = urllib.parse.urlencode(
        {"key": api_key, "search": title, "page_size": PAGE_SIZE}
    )
    request = urllib.request.Request(
        API_URL + "?" + params,
        headers={"User-Agent": "ClassProject RAWG candidate lookup/1.0"},
    )

    for attempt in range(MAX_ATTEMPTS):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                payload = json.loads(response.read().decode("utf-8"))
            return [
                simplify_result(game, title, position)
                for position, game in enumerate(payload.get("results") or [], start=1)
            ]
        except urllib.error.HTTPError as error:
            status = error.code
            retry_after = error.headers.get("Retry-After")
            if status in (401, 403):
                raise RawgError(
                    f"RAWG rejected the API key (HTTP {status}); the key was not printed."
                ) from None
            if status != 429 and not 500 <= status <= 599:
                raise RawgError(f"RAWG returned HTTP {status}.") from None
            if attempt == MAX_ATTEMPTS - 1:
                raise RawgError(
                    f"RAWG returned HTTP {status} after {MAX_ATTEMPTS} attempts."
                ) from None
            try:
                wait = max(1.0, float(retry_after)) if retry_after else 2**attempt
            except ValueError:
                wait = 2**attempt
            time.sleep(min(wait, 60.0))
        except urllib.error.URLError:
            if attempt == MAX_ATTEMPTS - 1:
                raise RawgError(
                    f"Could not reach RAWG after {MAX_ATTEMPTS} attempts."
                ) from None
            time.sleep(min(2**attempt, 60))


def save_results(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary_path = path.with_suffix(path.suffix + ".tmp")
    temporary_path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    temporary_path.replace(path)


def load_results(path, total):
    if path.exists():
        data = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(data.get("results"), list):
            raise ValueError(f"{path} does not contain a valid RAWG results list.")
        data["total_games"] = total
        data["updated_at"] = datetime.now(timezone.utc).isoformat()
        return data
    return {
        "source": "RAWG API",
        "note": "Search candidates only; image reuse rights have not been verified.",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "total_games": total,
        "results": [],
        "errors": [],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--output",
        type=Path,
        default=Path(__file__).resolve().parents[1] / "rawg-candidates.json",
        help="Local output file (default: rawg-candidates.json in the repository).",
    )
    parser.add_argument(
        "--limit",
        type=int,
        help="Search only the first N catalog entries (useful for a small test).",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=0.25,
        help="Minimum seconds between requests (default: 0.25).",
    )
    args = parser.parse_args()

    api_key = os.environ.get("RAWG_API_KEY")
    if not api_key:
        parser.error("Set RAWG_API_KEY in the local environment; do not pass it on the command line.")
    if args.delay < 0:
        parser.error("--delay must be zero or greater.")
    if args.limit is not None and args.limit < 1:
        parser.error("--limit must be greater than zero.")

    repository = Path(__file__).resolve().parents[1]
    catalog = json.loads((repository / "games.json").read_text(encoding="utf-8"))
    games = catalog["games"][: args.limit] if args.limit else catalog["games"]
    output_path = args.output.resolve()
    data = load_results(output_path, len(games))
    completed = {item["game_id"] for item in data["results"]}
    errors = {item["game_id"]: item for item in data.get("errors", [])}

    for index, game in enumerate(games, start=1):
        if game["id"] in completed:
            continue
        if index > 1:
            time.sleep(args.delay)

        try:
            candidates = request_games(game["title"], api_key)
        except RawgError as error:
            errors[game["id"]] = {
                "game_id": game["id"],
                "title": game["title"],
                "error": str(error),
            }
            data["errors"] = list(errors.values())
            save_results(output_path, data)
            print(f"{index}/{len(games)}: {game['title']} - {error}")
            if "rejected the API key" in str(error):
                return 1
            continue

        errors.pop(game["id"], None)
        data["results"].append(
            {
                "game_id": game["id"],
                "title": game["title"],
                "candidates": candidates,
            }
        )
        data["errors"] = list(errors.values())
        data["updated_at"] = datetime.now(timezone.utc).isoformat()
        save_results(output_path, data)

        if index % 25 == 0 or index == len(games):
            print(f"Processed {index}/{len(games)} games.")

    print(f"Candidate report saved locally to {output_path}.")
    print(f"Search errors: {len(data['errors'])}. Images were not downloaded.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
