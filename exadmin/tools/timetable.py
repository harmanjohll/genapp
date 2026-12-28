#!/usr/bin/env python3
"""Reads the aSc teacher timetable PDF and writes the lesson blocks the app needs.

    python3 exadmin/tools/timetable.py "<teacher timetable>.pdf" 2027-s1

Needs pdfplumber. One page per teacher, one box per lesson: subject at the top,
teaching group in the middle, level at the bottom. Boxes are read from the drawn
lines, not from the flow of the text. The output keeps no staff names.
"""
import collections, json, os, re, sys
import pdfplumber

LEFT, COL, TOP = 88.9, 69.13, 112
PART = {"SS": "Social Studies", "GE / HE": "Geography or History", "GE": "Geography or History"}


def boxes(path):
    times = None
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            hs = [(l["x0"], l["x1"], l["top"]) for l in page.lines if abs(l["bottom"] - l["top"]) < 1 and l["top"] > TOP]
            words = page.extract_words(extra_attrs=["size"], keep_blank_chars=True)
            rows = sorted({round(h[2], 1) for h in hs if h[0] < 20})
            t = [re.sub(r"\s", "", w["text"]).split("-") for w in words if w["x0"] < 88 and re.match(r"^\d+:\d\d", w["text"])]
            if times is None:
                times = t
            assert t == times and len(rows) == len(t) + 1, "page %d has a different grid" % page.page_number
            for c in range(10):
                a, b = LEFT + c * COL, LEFT + (c + 1) * COL
                ys = sorted({round(h[2], 1) for h in hs if h[0] < a + 3 and h[1] > b - 3})
                for y0, y1 in zip(ys, ys[1:]):
                    inside = [w for w in words if a - 1 <= w["x0"] < b - 1 and y0 - 1 <= (w["top"] + w["bottom"]) / 2 < y1 + .5]
                    if inside:
                        near = lambda y: min(range(len(rows)), key=lambda i: abs(rows[i] - y))
                        yield times, c, near(y0), near(y1) - 1, [w["text"].strip() for w in sorted(inside, key=lambda w: (w["top"], w["x0"]))]


def subject(label, group, cohort):
    """The app's subject id, the part of it taught in this block, and the levels in the room (None: everyone)."""
    levels = re.findall(r"G[123]", group) or None
    upper = cohort >= 3
    if label in ("EL", "MA", "AM", "POA", "CP", "ART", "DT") and not (label in ("ART", "DT") and not upper):
        return [(label, None, None)]
    if label == "MT":
        return [("MT", None, None)]
    if label == "NFS (G2)":
        return [("NFS", None, ["G2"])]
    if label == "NFS":
        return [("NFS", None, None)]
    if label == "PP":
        return [("PHY", None, None)]
    if label == "PB":
        return [("BIO", None, None)]
    if not upper:
        if label == "SCI":
            return [("SCI", None, None)]
        if label in ("GEO", "HE", "LIT", "HU"):
            return [({"HE": "HIST"}.get(label, label), None, levels)]
        return []
    if label in ("GEO", "LIT"):
        return [(label, None, None)]
    if label in PART:
        return [("HUM", PART[label], None if cohort == 5 else levels)]
    if re.search(r"\b(SC|SP|SB)\b", label):
        out = [("SCI", "Chemistry" if re.search(r"\bSC\b", label) else "Physics or Biology", None)]
        return out + ([("CHEM", None, None)] if "CHEM" in label else [])
    return []


def main(path, name):
    data = collections.defaultdict(lambda: collections.defaultdict(dict))
    skipped, count, times = collections.Counter(), 0, None
    for times, day, a, b, words in boxes(path):
        count += 1
        cls = [i for i, w in enumerate(words) if re.match(r"^S\d(TG[AB]|A1)(/|$)", w.replace(" ", ""))]
        groups = re.findall(r"S(\d)(?:TG)?([AB])", " ".join(words[i] for i in cls))
        # A block label can wrap onto the line below the class, and "SCI" can sit in the group line.
        label = re.sub(r"\s*/\s*", " / ", " ".join(words[:cls[0]])).strip(" /")
        group = " ".join(w for i, w in enumerate(words) if i > cls[0] and i not in cls)
        if len(groups) > 5:
            if label != "HMT":
                skipped[label or group] += 1
                continue
            for c, t in groups:
                data["HMT"][c + t][(day, a, b, None)] = {"d": day, "a": a, "b": b}
            continue
        for c, t in groups:
            found = subject(label, group, int(c))
            if not found:
                skipped[label] += 1
            for sid, part, levels in found:
                key = (day, a, b, part)
                block = data[sid][c + t].setdefault(key, {"d": day, "a": a, "b": b})
                if part:
                    block["part"] = part
                if levels:
                    block["lv"] = sorted(set(block.get("lv", [])) | set(levels))
    # Sec 3 TG B has Nutrition and Food Science twice: with the electives, and a G2 class of its own.
    for tg, bl in data["NFS"].items():
        if any(x.get("lv") for x in bl.values()):
            for x in bl.values():
                x.setdefault("lv", ["G3"])
    out = {
        "id": name, "source": os.path.basename(path).split("-", 1)[-1], "note": "Made by tools/timetable.py. No staff names.",
        "times": times,
        "blocks": {s: {g: sorted(v.values(), key=lambda x: (x["d"], x["a"])) for g, v in sorted(gs.items())} for s, gs in sorted(data.items())},
    }
    dest = os.path.join(os.path.dirname(__file__), "..", "data", "timetable-%s.json" % name)
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":")).replace('"},"', '"},\n"').replace('],"', '],\n"')
    open(dest, "w").write(text + "\n")
    print(count, "boxes;", sum(len(b) for s in out["blocks"].values() for b in s.values()), "blocks;", "not examined:", dict(skipped))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
