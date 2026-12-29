#!/usr/bin/env python3
"""Makes the made up data in portal/data/sample/ from a real staff, lessons and groups set.

    python3 portal/tools/sample.py <folder with the real staff.csv, lessons.csv, groups.csv>

The lessons keep their real times and subjects, so clashes and free periods behave as they do in
school. Every person is made up, and teachers are shuffled with a number that is not kept, so the
sample cannot be turned back into the real list. Run it again when the timetable changes.
"""
import csv, datetime as dt, json, os, random, re, secrets, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "data", "sample")
WORDS = """Acacia Alder Amber Aspen Azure Basil Bay Beech Birch Bracken Briar Brook Cedar Clover Cobalt Copper Coral Cove Cypress Dale Dune Elm Ember Fennel Fern Field Fig Finch
Fjord Flint Forest Garnet Ginger Glade Glen Granite Grove Harbour Hawthorn Hazel Heath Heron Holly Indigo Iris Ivory Ivy Jade Jasper Juniper Kelp Kestrel Lagoon Lake Larch Laurel Lichen
Linden Lotus Maple Marble Marina Marsh Meadow Mint Moss Myrtle Nutmeg Oak Ocean Olive Onyx Opal Orchid Osprey Palm Pearl Pebble Pine Plum Poppy Quartz Quill Rain Raven Reed Ridge River
Robin Rowan Saffron Sage Shore Slate Sorrel Spruce Sterling Stone Summit Thyme Topaz Vale Violet Willow Wren Yarrow Zinnia""".split()
CLASSES = ["%d%s%d" % (y, t, n) for y, t, k in ((1, "A", 4), (1, "B", 5), (2, "A", 4), (2, "B", 3), (3, "A", 4), (3, "B", 4), (4, "A", 3), (4, "B", 4), (5, "A", 1)) for n in range(1, k + 1)]
SUBJECTS = {"EL": ("English Language", "EL"), "LI": ("Literature", "LIT"), "MA": ("Mathematics", "MA"), "AM": ("Additional Mathematics", "AM"), "PO": ("Principles of Accounts", "POA"), "CB": ("Computing", "CP"),
            "ST": ("Science", "SCI"), "SC": ("Combined Science: Chemistry", "SC"), "SP": ("Combined Science: Physics", "SP"), "SB": ("Combined Science: Biology", "SB"), "PC": ("Chemistry", "CHEM"), "PP": ("Physics", "PP"), "PB": ("Biology", "PB"),
            "SS": ("Social Studies", "SS"), "GE": ("Geography", "GEO;GE"), "HE": ("History", "HE"), "HU": ("Humanities", "HU"), "CL": ("Chinese Language", "MT"), "ML": ("Malay Language", "MT"), "TL": ("Tamil Language", "MT"),
            "HC": ("Higher Chinese Language", "HMT"), "HM": ("Higher Malay Language", "HMT"), "HT": ("Higher Tamil Language", "HMT"), "MT": ("Mother Tongue", "MT"), "HMT": ("Higher Mother Tongue", "HMT"), "AR": ("Art", "ART"), "DT": ("Design and Technology", "DT"),
            "FC": ("Food and Consumer Education", "FCE"), "NF": ("Nutrition and Food Science", "NFS"), "MU": ("Music", "MU"), "AL": ("Applied Learning Programme", "ALP"), "PE": ("Physical Education", "PE;PE(A)"), "SE": ("SET", "SET"),
            "PG": ("Geography, full subject", ""), "CA": ("Computer Applications", "")}
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"]


def read(folder, name):
    return list(csv.DictReader(open(os.path.join(folder, name + ".csv"), encoding="utf-8-sig")))


def write(name, rows):
    spec = json.load(open(os.path.join(HERE, "..", "data", "structure.json")))["tables"][name]
    with open(os.path.join(OUT, name + ".csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, [c["name"] for c in spec["columns"]], restval="", lineterminator="\n")
        w.writeheader()
        w.writerows(rows)
    print("%-16s %5d" % (name, len(rows)))


def main(real):
    os.makedirs(OUT, exist_ok=True)
    rnd = random.Random(secrets.randbits(64))
    staff, lessons, groups = read(real, "staff"), read(real, "lessons"), read(real, "groups")
    ids = ["S%03d" % (i + 1) for i in range(len(staff))]
    rnd.shuffle(ids)
    new = {s["staff_id"]: i for s, i in zip(staff, ids)}
    names = rnd.sample(WORDS, len(WORDS))
    people = []
    for s in staff:
        i = new[s["staff_id"]]
        name = names.pop()
        full = rnd.choice(["Mr", "Ms", "Mrs", "Mdm"]) + " " + name
        people.append({"staff_id": i, "name": full, "timetable_name": full.upper() if s["timetable_name"] else "", "email": name.lower() + "@example.org", "department": s["department"], "subjects": s["subjects"],
                       "type": s["type"], "ip_id": new.get(s["ip_id"], ""), "ro_id": new.get(s["ro_id"], ""), "active_from": "2027-01-04"})
    office = [{"staff_id": "S%03d" % (len(staff) + k + 1), "name": "%s %s" % (t, names.pop()), "type": "office", "department": "General Office", "active_from": "2027-01-04"} for k, t in enumerate(("Ms", "Mdm", "Mr"))]
    for o in office:
        o["email"] = o["name"].split()[1].lower() + "@example.org"
    write("staff", sorted(people + office, key=lambda s: s["staff_id"]))

    swap = lambda g: re.sub(r"S\d{3}$", lambda m: new[m.group()], g)
    for x in lessons:
        x.update(staff_id=new[x["staff_id"]], group_id=swap(x["group_id"]), timetable_id="2027-S1")
    for g in groups:
        g["group_id"] = swap(g["group_id"])
    groups.sort(key=lambda g: g["group_id"])
    lessons.sort(key=lambda r: (r["staff_id"], r["week"] == "Even", DAYS.index(r["day"]), r["start"]))
    write("lessons", lessons)
    write("groups", groups)
    write("subjects", [{"subject_code": c, "name": n, "timetable_labels": l} for c, (n, l) in SUBJECTS.items()])
    write("timetables", [{"timetable_id": "2027-S1", "name": "Semester 1, version 1.2", "valid_from": "2027-01-04"}])

    teachers = [p["staff_id"] for p in people if p["type"] == "teacher"]
    rnd.shuffle(teachers)
    write("classes", [{"class_id": c, "ft1_id": teachers[2 * k], "ft2_id": teachers[2 * k + 1]} for k, c in enumerate(CLASSES)])

    # Ten students a class. Each joins one group in every block that fits, so nobody is in two places.
    when = {}
    for x in lessons:
        if x["group_id"]:
            when.setdefault(x["group_id"], set()).add((x["week"], x["day"], x["start"], x["end"]))
    minutes = lambda t: int(t[:2]) * 60 + int(t[3:])
    cells = {g: {(w, d, m) for w, d, a, b in v for m in range(minutes(a), minutes(b), 5)} for g, v in when.items()}
    students, called, members = [], [], []
    codes = rnd.sample(range(1000, 9999), 10 * len(CLASSES))
    for c in CLASSES:
        cohort = c[:2]
        own = [g for g in groups if g["class_id"] == c]
        shared = [g for g in groups if not g["class_id"] and cohort in g["cohorts"].split(";")]
        for n in range(1, 11):
            sid = "B%d" % codes.pop()
            students.append({"student_id": sid, "class_id": c, "index_no": n, "active_from": "2027-01-04"})
            called.append({"student_id": sid, "name": "%s %s" % (rnd.choice(WORDS), rnd.choice(WORDS))})
            busy = set()
            rnd.shuffle(shared)
            for g in own + sorted(shared, key=lambda g: -len(cells[g["group_id"]])):
                if not busy & cells[g["group_id"]]:
                    busy |= cells[g["group_id"]]
                    members.append({"group_id": g["group_id"], "student_id": sid, "active_from": "2027-01-04"})
    write("students", students)
    write("student_names", called)
    write("group_members", sorted(members, key=lambda m: (m["student_id"], m["group_id"])))

    cal = json.load(open(os.path.join(HERE, "..", "..", "exadmin", "data", "calendar-2027.json")))
    weeks = []
    for t in cal["terms"]:
        d, n = dt.date.fromisoformat(t["start"]), 1
        d -= dt.timedelta(d.weekday())
        while d <= dt.date.fromisoformat(t["end"]):
            weeks.append({"week_start": d, "term": t["id"], "week_no": n, "week": "Odd" if n % 2 else "Even"})
            d, n = d + dt.timedelta(7), n + 1
    write("weeks", weeks)
    write("events", [{"event_id": "E%03d" % (i + 1), "start_date": e["d"], "end_date": e.get("e", ""), "start": e.get("tm", ""), "end": e.get("te", ""), "title": e["t"], "effect": e["fx"], "levels": ";".join(map(str, e.get("lv", []))), "audience": "everyone"} for i, e in enumerate(cal["events"])])
    lists = {"centre": ["General Office", "Gate"], "reason": ["Overslept", "Unwell", "Traffic", "Others"]}
    write("choices", [{"list": k, "value": v, "position": i + 1, "active": "yes"} for k, vs in lists.items() for i, v in enumerate(vs)])

    # Four weeks of Term 1 and two of Term 2, so that a count which restarts each term can be tested.
    days = [d for start, n in ((dt.date(2027, 1, 11), 26), (dt.date(2027, 3, 29), 12)) for d in (start + dt.timedelta(k) for k in range(n)) if d.weekday() < 5]
    often, moves = rnd.sample(students, 12), []
    for d in days:
        for s in {x["student_id"]: x for x in rnd.sample(often, 2) + rnd.sample(students, rnd.randint(1, 4))}.values():
            why = rnd.choice(lists["reason"])
            t = "07:%02d" % rnd.randint(31, 59)
            moves.append({"student_id": s["student_id"], "class_id": s["class_id"], "type": "LateArrival", "date": d, "time": t, "centre": "General Office", "reason": why, "other_reason": "Bus breakdown" if why == "Others" else "", "recorded_by": office[0]["staff_id"], "recorded_at": "%sT%s" % (d, t)})
        s = rnd.choice(students)
        h = rnd.randint(9, 12)
        moves.append({"student_id": s["student_id"], "class_id": s["class_id"], "type": "EarlyLeave", "date": d, "time": "%02d:10" % h, "centre": "General Office", "reason": "Unwell", "approved_by": office[1]["staff_id"], "left_at": "%02d:22" % h, "recorded_by": office[1]["staff_id"], "recorded_at": "%sT%02d:10" % (d, h)})
    write("movements", [dict(m, movement_id="M%04d" % (i + 1)) for i, m in enumerate(moves)])


if __name__ == "__main__":
    main(sys.argv[1])
