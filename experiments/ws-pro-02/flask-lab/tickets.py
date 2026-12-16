"""Shared ticket rule for all three environments."""
def total(raw):
    raw = raw.strip()
    if not 1 <= len(raw) <= 2 or any(c not in "0123456789" for c in raw):
        return None
    count = int(raw)
    return 4 * count if count <= 30 else None
