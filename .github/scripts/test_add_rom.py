"""Run: python3 .github/scripts/test_add_rom.py"""
import add_rom

base = {"ROM_NAME": "N", "ROM_DEVICE": "D", "ROM_ANDROID": "Android 15", "ROM_DESC": "d", "ROM_DOWNLOAD": "https://x.com/a"}


def bad(**extra):
    try:
        add_rom.build({**base, **extra}, [])
    except ValueError:
        return True
    return False


assert add_rom.build(base, [])["id"] == "n-d"
assert bad(ROM_DOWNLOAD="javascript:alert(1)")
assert bad(ROM_SOURCE="ftp://x.com")
assert bad(ROM_NAME="")
assert bad(ROM_CHANGELOG="https://evil.com/c.txt")
assert not bad(ROM_CHANGELOG="https://raw.githubusercontent.com/u/r/main/c.txt")
try:
    add_rom.build(base, [{"id": "n-d"}])
    raise SystemExit("duplicate not rejected")
except ValueError:
    pass
print("all ok")
