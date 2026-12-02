"""Append one ROM to roms.json. Inputs come from environment variables (set by the workflow)."""
import json, os, re, sys

FIELDS = {  # env var -> (json key, required)
    "ROM_NAME": ("name", True),
    "ROM_DEVICE": ("device", True),
    "ROM_ANDROID": ("androidVersion", True),
    "ROM_DESC": ("desc", True),
    "ROM_DOWNLOAD": ("downloadUrl", True),
    "ROM_CHANGELOG": ("changelogUrl", False),
    "ROM_SOURCE": ("sourceUrl", False),
    "ROM_DEVICETREE": ("deviceTreeUrl", False),
}
PATH = os.environ.get("ROMS_FILE", "roms.json")


def build(env, existing):
    rom = {}
    for var, (key, required) in FIELDS.items():
        val = env.get(var, "").strip()
        if required and not val:
            raise ValueError(f"'{key}' is required")
        if key.endswith("Url") and val and not re.match(r"https?://\S+$", val, re.I):
            raise ValueError(f"'{key}' must start with http:// or https:// and have no spaces")
        if key == "changelogUrl" and val and not val.lower().startswith("https://raw.githubusercontent.com/"):
            raise ValueError("'changelogUrl' must be a https://raw.githubusercontent.com/... link (the site only allows that host)")
        if val:
            rom[key] = val
    slug = re.sub(r"[^a-z0-9]+", "-", f"{rom['name']} {rom['device']}".lower()).strip("-")
    if any(r["id"] == slug for r in existing):
        raise ValueError(f"A ROM with id '{slug}' already exists")
    return {"id": slug, **rom}


if __name__ == "__main__":
    with open(PATH, encoding="utf-8") as f:
        roms = json.load(f)
    try:
        roms.append(build(os.environ, roms))
    except ValueError as e:
        sys.exit(f"::error::{e}")
    with open(PATH, "w", encoding="utf-8") as f:
        json.dump(roms, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"Added {roms[-1]['id']}")
