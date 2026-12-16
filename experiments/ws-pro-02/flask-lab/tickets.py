"""Calculate the price or return None for an invalid count."""

def total(raw):
    raw = raw.strip()
    if not 1 <= len(raw) <= 2:
        return None

    for character in raw:
        if character not in "0123456789":
            return None

    count = int(raw)
    if count > 30:
        return None

    price = 4
    return count * price
