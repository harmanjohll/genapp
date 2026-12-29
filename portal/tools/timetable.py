#!/usr/bin/env python3
"""Turns the aSc teacher timetable PDF into the portal's lessons.csv and groups.csv.

    python3 portal/tools/timetable.py "<teacher timetable>.pdf" <staff.csv> <folder to write to> [2027-S1]

Needs pdfplumber. staff.csv gives each teacher's staff_id through timetable_name. A name that is not
there is listed and the run stops, so a new teacher is never lost. Real files name staff: write them
outside this repository.

The PDF has no rooms and no group numbers. Until those arrive, a group is one teacher's class in a
subject and cohort, or the form class where the timetable prints one.
"""
import collections, csv, os, re, sys
import pdfplumber

LEFT, COL, TOP = 88.9, 69.13, 112
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"]
WHOLE = {"Assembly", "FanTue", "FCT", "CCE"}
CODE = {"MA": "MA", "EL": "EL", "PE": "PE", "PE(A)": "PE", "SCI": "ST", "SC": "SC", "SP": "SP", "SB": "SB", "SS": "SS", "GE": "GE", "GEO": "GE",
        "HE": "HE", "HU": "HU", "LIT": "LI", "ALP": "AL", "FCE": "FC", "DT": "DT", "ART": "AR", "MU": "MU", "CP": "CB", "AM": "AM", "POA": "PO",
        "NFS": "NF", "NFS (G2)": "NF", "CHEM": "PC", "PP": "PP", "PB": "PB"}
HIGHER = {"CL": "HC", "ML": "HM", "TL": "HT"}


def pages(path):
    """Each teacher's name and boxes: day 0 to 9, start, end, and the words inside."""
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            words = page.extract_words(extra_attrs=["size"], keep_blank_chars=True)
            name = " ".join(w["text"] for w in words if w["size"] > 20 and w["top"] < 50).strip()
            hs = [(l["x0"], l["x1"], l["top"]) for l in page.lines if abs(l["bottom"] - l["top"]) < 1 and l["top"] > TOP]
            rows = sorted({round(h[2], 1) for h in hs if h[0] < 20})
            times = [["%05s" % x for x in re.sub(r"\s", "", w["text"]).split("-")] for w in words if w["x0"] < 88 and re.match(r"^\d+:\d\d", w["text"])]
            times = [[x.replace(" ", "0") for x in t] for t in times]
            assert len(rows) == len(times) + 1, "page %d has a different grid" % page.page_number
            near = lambda y: min(range(len(rows)), key=lambda i: abs(rows[i] - y))
            boxes = []
            for c in range(10):
                a, b = LEFT + c * COL, LEFT + (c + 1) * COL
                ys = sorted({round(h[2], 1) for h in hs if h[0] < a + 3 and h[1] > b - 3})
                for y0, y1 in zip(ys, ys[1:]):
                    inside = [w for w in words if a - 1 <= w["x0"] < b - 1 and y0 - 1 <= (w["top"] + w["bottom"]) / 2 < y1 + .5]
                    if inside:
                        boxes.append((c, times[near(y0)][0], times[near(y1) - 1][1], [w["text"].strip() for w in sorted(inside, key=lambda w: (w["top"], w["x0"]))]))
            yield name, boxes


def read(words, mother_tongue):
    """One box: subject codes, cohorts, G level and form class."""
    cls = [i for i, w in enumerate(words) if re.match(r"^S\d(TG[AB]|A1$|A1/)", w.replace(" ", "")) and not re.match(r"^S[1-4]A1$", w)]
    squeezed = " ".join(words[i] for i in cls).replace(" ", "")
    cohorts = sorted({x + y for x, y in re.findall(r"S(\d)TG([AB])", squeezed)} | {x + "A" for x in re.findall(r"S(5)A1", squeezed)})
    label = re.sub(r"\s*/\s*", " / ", " ".join(words[:cls[0]])).strip(" /")
    rest = [w for i, w in enumerate(words) if i > cls[0] and i not in cls]
    for part in ("SB / SCI", "SCI"):
        if part in rest:
            rest.remove(part)
            label += " / " + part
    rest = " ".join(rest)
    form = re.findall(r"S(\d[AB]\d)", rest)
    levels = re.findall(r"G[123]", rest) + (["G2"] if "(G2)" in label else [])
    if label.startswith("MT"):  # "MT G3 G2" is the same class on a day when G1 does not attend
        return [mother_tongue], cohorts, "", ""
    if label == "HMT":
        return [HIGHER.get(mother_tongue, "HMT")], cohorts, "", ""
    codes = [CODE[x.strip()] for x in re.split(r" / |(?<=CHEM) |(?<=SB) (?=SCI)", label) if x.strip()]
    return list(dict.fromkeys(codes)), cohorts, ";".join(sorted(set(levels), reverse=True)), (form[0] if form else "")


def main(pdf, staff_file, out, tid="2027-S1"):
    clean = lambda s: re.sub(r"\s+", " ", s.upper()).strip()
    staff = {clean(r["timetable_name"]): r for r in csv.DictReader(open(staff_file, encoding="utf-8-sig")) if r["timetable_name"]}
    lessons, groups, unknown = [], {}, []
    for name, boxes in pages(pdf):
        who = staff.get(clean(name))
        if not who:
            unknown.append(name)
            continue
        tongue = next((x for x in who["subjects"].split(";") if x in HIGHER), "MT")
        for d, start, end, words in boxes:
            row = {"timetable_id": tid, "week": "Odd" if d < 5 else "Even", "day": DAYS[d % 5], "start": start, "end": end, "kind": "lesson", "group_id": "", "staff_id": who["staff_id"], "room_id": "", "title": ""}
            whole = [w for w in words if w in WHOLE]
            if whole:
                row.update(kind="school", title=whole[0])
            else:
                codes, cohorts, level, form = read(words, tongue)
                gid = "%s-%s" % (".".join(codes), form) if form else "-".join(x for x in (".".join(codes), ".".join(cohorts), level.replace(";", "."), who["staff_id"]) if x)
                groups[gid] = {"group_id": gid, "school_code": "", "subjects": ";".join(codes), "g_level": level, "cohorts": ";".join(cohorts), "class_id": form}
                row["group_id"] = gid
            lessons.append(row)
    if unknown:
        sys.exit("Not in the staff file, so nothing was written:\n  " + "\n  ".join(unknown))
    lessons.sort(key=lambda r: (r["staff_id"], r["week"] == "Even", DAYS.index(r["day"]), r["start"]))
    for file, rows in (("lessons", lessons), ("groups", [groups[k] for k in sorted(groups)])):
        with open(os.path.join(out, file + ".csv"), "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, list(rows[0]), lineterminator="\n")
            w.writeheader()
            w.writerows(rows)
    print(len({r["staff_id"] for r in lessons}), "teachers;", len(lessons), "rows;", len(groups), "groups;", sum(1 for g in groups.values() if not g["g_level"]), "groups with no G level")


if __name__ == "__main__":
    main(*sys.argv[1:])
