"""Return the ticket total, or None for an invalid count."""

PRICE = 4
CAPACITY = 30
FIFTH_FREE = False
ERROR_MESSAGE = ""


def total(raw):
    raw = raw.strip()
    if not 1 <= len(raw) <= 2:
        return None

    for character in raw:
        if character not in "0123456789":
            return None

    count = int(raw)
    if count > CAPACITY:
        return None

    free = count // 5 if FIFTH_FREE else 0
    return (count - free) * PRICE


def error_message():
    return ERROR_MESSAGE or f"Enter 0 to {CAPACITY} whole tickets."
