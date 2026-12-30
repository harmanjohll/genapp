#!/usr/bin/env python3
"""Makes the made up data in portal/data/sample/ from a real staff, lessons and groups set.

    python3 portal/tools/sample.py <folder with the real staff.csv, lessons.csv, groups.csv>
    python3 portal/tools/sample.py --cockpit      only the School Cockpit lists, from the made up data already here
    python3 portal/tools/sample.py --events       only posts, department dates and the made up events, from the same
    python3 portal/tools/sample.py --dates        only the dates. Run it when parents/content/2027.json changes, after exadmin/tools/calendar.mjs
    python3 portal/tools/sample.py --book         all of it in one workbook, for the handoff to Spaceship
    python3 portal/tools/sample.py --exam         only the exam admin and the made up bookings for Term 1
    python3 portal/tools/sample.py --brief        only the made up weekly brief: this week as data, next week as the page staff receive

The lessons keep their real times and subjects, so clashes and free periods behave as they do in
school. Every person is made up, and teachers are shuffled with a number that is not kept, so the
sample cannot be turned back into the real list. Run it again when the timetable changes.
"""
import csv, datetime as dt, hashlib, json, os, random, re, secrets, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "data", "sample")
WORDS = """Acacia Alder Amber Aspen Azure Basil Bay Beech Birch Bracken Briar Brook Cedar Clover Cobalt Copper Coral Cove Cypress Dale Dune Elm Ember Fennel Fern Field Fig Finch
Fjord Flint Forest Garnet Ginger Glade Glen Granite Grove Harbour Hawthorn Hazel Heath Heron Holly Indigo Iris Ivory Ivy Jade Jasper Juniper Kelp Kestrel Lagoon Lake Larch Laurel Lichen
Linden Lotus Maple Marble Marina Marsh Meadow Mint Moss Myrtle Nutmeg Oak Ocean Olive Onyx Opal Orchid Osprey Palm Pearl Pebble Pine Plum Poppy Quartz Quill Rain Raven Reed Ridge River
Robin Rowan Saffron Sage Shore Slate Sorrel Spruce Sterling Stone Summit Thyme Topaz Vale Violet Willow Wren Yarrow Zinnia""".split()
NO_GROUPS = "3B4"
CLASSES = ["%d%s%d" % (y, t, n) for y, t, k in ((1, "A", 4), (1, "B", 5), (2, "A", 4), (2, "B", 3), (3, "A", 4), (3, "B", 4), (4, "A", 3), (4, "B", 4), (5, "A", 1)) for n in range(1, k + 1)]
SUBJECTS = {"EL": ("English Language", "EL"), "LI": ("Literature", "LIT"), "MA": ("Mathematics", "MA"), "AM": ("Additional Mathematics", "AM"), "PO": ("Principles of Accounts", "POA"), "CB": ("Computing", "CP"),
            "ST": ("Science", "SCI"), "SC": ("Science (Chemistry)", "SC"), "SP": ("Science (Physics)", "SP"), "SB": ("Science (Biology)", "SB"), "PC": ("Chemistry", "CHEM"), "PP": ("Physics", "PP"), "PB": ("Biology", "PB"),
            "SS": ("Social Studies", "SS"), "GE": ("Geography", "GEO;GE"), "HE": ("History", "HE"), "HU": ("Humanities", "HU"), "CL": ("Chinese Language", "MT"), "ML": ("Malay Language", "MT"), "TL": ("Tamil Language", "MT"),
            "HC": ("Higher Chinese Language", "HMT"), "HM": ("Higher Malay Language", "HMT"), "HT": ("Higher Tamil Language", "HMT"), "MT": ("Mother Tongue", "MT"), "HMT": ("Higher Mother Tongue", "HMT"), "AR": ("Art", "ART"), "DT": ("Design and Technology", "DT"),
            "FC": ("Food and Consumer Education", "FCE"), "NF": ("Nutrition and Food Science", "NFS"), "MU": ("Music", "MU"), "AL": ("Applied Learning Programme", "ALP"), "PE": ("Physical Education", "PE;PE(A)"), "SE": ("SET", "SET"),
            "PG": ("Geography, full subject", ""), "CA": ("Computer Applications", ""),
            "LT": ("Literature in Tamil", ""), "HI": ("Hindi", ""), "PU": ("Punjabi", ""), "BU": ("Burmese", ""), "TH": ("Thai", ""), "JP": ("Japanese", ""), "AB": ("Arabic", ""), "FR": ("French", "")}
# The headings of School Cockpit's subject combination list, as exported in 2026. O is G3, N(A) is G2, N(T) is G1.
COCKPIT = """EL - O-NIL(01184)|EL - O-NIL(K300)|EL - N(A)-NIL(01190)|EL - N(A)-NIL(K200)|EL - N(T)-NIL(01195)|CL - O-NIL(21160)|CL - N(A)-NIL(21196)|CL - N(A)-NIL(K220)|HCL - O-NIL(21116)|HCL - O-NIL(K355)
ML - O-NIL(31148)|ML - N(A)-NIL(31197)|TL - O-NIL(41157)|TL - N(A)-NIL(41198)|HTL - O-NIL(41147)|Hindi - N(A)-NIL(03238)|Punjabi - N(A)-NIL(03239)|Burmese - O-NIL(03249)|Thai - O-NIL(03260)|Japanese - O-NIL(03919)
A Maths - O-NIL(04049)|Maths - O-NIL(04052)|Maths - O-NIL(K310)|Maths - N(A)-NIL(04045)|Maths - N(A)-NIL(K210)|Maths - N(T)-NIL(04046)|Bio - O-NIL(06093)|Chem - O-NIL(06092)|Phy - O-NIL(06091)
Sci (C,B) - O-NIL(05088)|Sci (P,C) - O-NIL(05086)|Sci (P,C) - O-NIL(K326)|Sci (P,C) - N(A)-NIL(05105)|Sci (P,C) - N(A)-NIL(K223)|Sci - N(T)-NIL(05148)|Geog - O-NIL(02279)|Lit (EL) - O-NIL(02065)|Lit (EL) - O-NIL(K331)|Lit (TL) - O-NIL(42033)
Hum(SS, Geog) - O-NIL(02260)|Hum(SS, Geog) - O-NIL(K335)|Hum(SS, Hist) - O-NIL(02261)|Hum(SS, Geog) - N(A)-NIL(02125)|Hum(SS, Geog) - N(A)-NIL(K229)|Hum(SS, Hist) - N(A)-NIL(02126)|Hum(SS, Hist) - N(A)-NIL(K230)
Art - O-NIL(06114)|Music - O-NIL(06085)|Art - N(A)-NIL(06127)|Computing - O-NIL(07155)|NFS - O-NIL(06097)|NFS - O-NIL(K346)|POA - O-NIL(07087)|D&T - N(A)-NIL(07055)|NFS - N(A)-NIL(06073)|POA - N(A)-NIL(K233)""".replace("\n", "|").split("|")
MARKS = """EL - G3|EL - G2|EL - G1|CL - G3|CL - G2|CL - G1|HCL - G3|ML - G3|ML - G2|ML - G1|TL - G3|TL - G2|TL - G1|HTL - G3|Punjabi - G2|Hindi - G2|Thai - G3|Burmese - G3|Japanese - G3|Arabic (L3) - G3|Maths - G3|A Maths - G3|Maths - G2|Maths - G1
Sci (P,C) - G3|Sci (C,B) - G3|Phy - G3|Chem - G3|Bio - G3|Sci (P,C) - G2|Sci - G1|Hum(SS, Hist) - G3|Hum(SS, Geog) - G3|Lit (TL) - G3|Lit (EL) - G3|Geog - G3|Hum(SS, Hist) - G2|Hum(SS, Geog) - G2|Music - G3|Higher Art - G3|Art - G3|Art - G2
POA - G3|NFS - G3|Computing - G3|NFS - G2|D&T - G2|SS, HEMS - G1|PE|Comp - G1""".replace("\n", "|").split("|")
# The same list for Sec 1. Its columns differ from Sec 4's in name, in order, and in having no rows above the headings.
COCKPIT_S1 = """EL - G2-NIL(-)|CL - G2-NIL(-)|Maths - G2-NIL(-)|Sci - G2-NIL(-)|HUM(GEOG) - G2-NIL(-)|HUM(HIST) - G2-NIL(-)|HUM(LIT E) - G2-NIL(-)|CMNART-NIL(-)|CMND&T-NIL(-)|CMNFCE-NIL(-)|EL - G3-NIL(-)|EL - G1-NIL(-)|CL - G3-NIL(-)|CL - G1-NIL(-)|HCL - G3-NIL(-)
ML - G3-NIL(-)|ML - G2-NIL(-)|ML - G1-NIL(-)|HML - G3-NIL(-)|TL - G3-NIL(-)|TL - G2-NIL(-)|TL - G1-NIL(-)|HTL - G3-NIL(-)|Arabic (L3) - G3-NIL(-)|French - G3-NIL(-)|Maths - G3-NIL(-)|Maths - G1-NIL(-)|Sci - G3-NIL(-)|Sci - G1-NIL(-)
HUM(GEOG) - G3-NIL(-)|HUM(HIST) - G3-NIL(-)|HUM(LIT E) - G3-NIL(-)""".replace("\n", "|").split("|")
OTHER_S1 = ["Music-NIL(-)", "PE-NIL(-)", "SS, HEMS - G1-NIL(-)"]
MARKS_S1 = """EL - G3|EL - G2|EL - G1|CL - G3|CL - G2|CL - G1|HCL - G3|ML - G3|ML - G2|ML - G1|HML - G3|TL - G3|TL - G2|TL - G1|HTL - G3|French - G3|Arabic (L3) - G3|Maths - G3|Maths - G2|Maths - G1|Sci - G3|Sci - G2|Sci - G1
HUM(LIT E) - G3|HUM(HIST) - G3|HUM(GEOG) - G3|HUM(LIT E) - G2|HUM(HIST) - G2|HUM(GEOG) - G2|CMNART|CMNFCE|CMND&T|SS, HEMS - G1|Music|PE""".replace("\n", "|").split("|")
COLUMN = {"EL": "EL", "CL": "CL", "HC": "HCL", "ML": "ML", "TL": "TL", "HT": "HTL", "HI": "Hindi", "AM": "A Maths", "MA": "Maths", "PB": "Bio", "PC": "Chem", "PP": "Phy", "SC;SB": "Sci (C,B)", "SP;SC": "Sci (P,C)", "ST": "Sci",
          "GE": "Geog", "LI": "Lit (EL)", "SS;GE": "Hum(SS, Geog)", "SS;HE": "Hum(SS, Hist)", "AR": "Art", "CB": "Computing", "NF": "NFS", "PO": "POA", "DT": "D&T", "PE": "PE"}
COLUMN_S1 = {"EL": "EL", "CL": "CL", "HC": "HCL", "ML": "ML", "TL": "TL", "HT": "HTL", "MA": "Maths", "ST": "Sci", "GE": "HUM(GEOG)", "HE": "HUM(HIST)", "LI": "HUM(LIT E)", "HU": "SS, HEMS", "AR": "CMNART", "DT": "CMND&T", "FC": "CMNFCE", "MU": "Music", "PE": "PE"}
EXAM = {"G3": ["O", "G3"], "G2": ["N(A)", "G2"], "G1": ["N(T)", "G1"]}
LEVELS = {"AM": [3], "PC": [3], "PP": [3], "PB": [3], "CB": [3], "GE": [3], "LI": [3], "HC": [3], "HM": [3], "HT": [3], "PO": [3, 2], "NF": [3, 2], "AR": [3, 2], "DT": [3, 2], "HI": [2], "SC;SB": [3], "SP;SC": [3, 2], "ST": [1], "HU": [1], "SS;GE": [3, 2], "SS;HE": [3, 2]}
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


def combinations(rnd, lessons, groups):
    """Ten students a class. Each takes a believable set of subjects, and joins one group for each, never two at one time."""
    minutes = lambda t: int(t[:2]) * 60 + int(t[3:])
    cells = {}
    for x in lessons:
        if x["group_id"]:
            cells.setdefault(x["group_id"], set()).update((x["week"], x["day"], m) for m in range(minutes(x["start"]), minutes(x["end"]), 5))
    # A group keeps to one level. The timetable prints few of them, so the rest are chosen here and used only to seat students.
    level = {g["group_id"]: [int(v[1]) for v in g["g_level"].split(";")] if g["g_level"] else [rnd.choices([3, 2, 1], [55, 33, 12])[0]] for g in groups}
    printed = {g["group_id"] for g in groups if g["g_level"]}
    students, called, takes, members = [], [], [], []
    codes = rnd.sample(range(1000, 9999), 10 * len(CLASSES))
    for c in CLASSES:
        year, cohort = int(c[0]), c[:2]
        shared = [g for g in groups if not g["class_id"] and cohort in g["cohorts"].split(";")]
        keys = sorted({g["subjects"] for g in shared})
        for n in range(1, 11):
            sid, busy, joined = "B%d" % codes.pop(), set(), {}
            full = 3 if year == 5 else rnd.choices([3, 2, 1], [55, 35, 10])[0]
            students.append({"student_id": sid, "class_id": c, "index_no": n, "active_from": "2027-01-04"})
            called.append({"student_id": sid, "name": "%s %s" % (rnd.choice(WORDS), rnd.choice(WORDS))})

            def take(entry, levelled=True):
                nonlocal busy
                want = entry.split(";")
                need = []
                for code in want:
                    own = [k for k in keys if k == code]
                    block = [k for k in keys if ";" in k and code in k.split(";")]
                    need += (own or block) if len(want) == 1 else (block or own)
                own_level = max(1, min(3, full + rnd.choices([0, -1, 1], [80, 12, 8])[0]))
                allowed = [v for v in sorted((3, 2, 1), key=lambda v: abs(v - own_level)) if year < 3 or v in LEVELS.get(entry, [3, 2, 1])]
                for strict in (True, False):
                    for lv in allowed:
                        got, used = [], set(busy)
                        for k in dict.fromkeys(need):
                            fit = [g["group_id"] for g in shared if g["subjects"] == k and not used & cells[g["group_id"]] and (not levelled or lv in level[g["group_id"]] or (not strict and g["group_id"] not in printed))]
                            if not fit:
                                break
                            got.append(rnd.choice(fit))
                            used |= cells[got[-1]]
                        else:
                            busy = used
                            joined[entry] = "G%d" % lv if levelled else ""
                            members.extend({"group_id": g, "student_id": sid, "active_from": "2027-01-04"} for g in got)
                            return True
                return False

            for g in groups:
                if g["class_id"] == c:
                    busy |= cells[g["group_id"]]
                    joined[g["subjects"]] = ""
                    members.append({"group_id": g["group_id"], "student_id": sid, "active_from": "2027-01-04"})
            tongue = rnd.choices(["CL", "ML", "TL", "HI"], [60, 25, 12, 3])[0]
            take(tongue)
            if full == 3 and rnd.random() < .2 and tongue in ("CL", "TL"):
                take("HC" if tongue == "CL" else "HT")
            take("EL")
            take("MA")
            take("PE", levelled=False)
            if year < 3:
                take("ST")
                if full == 1:
                    take("HU")
                else:
                    for x in ("GE", "HE", "LI"):
                        take(x)
            else:
                have = {code for k in keys for code in k.split(";")}
                if full == 1 and "HU" in have:
                    take("HU")
                else:
                    first, second = rnd.sample(["SS;GE", "SS;HE"], 2)
                    take(first) or take(second)
                pure = full == 3 and "PC" in have and rnd.random() < .5 and take("PC")
                if pure:
                    take(rnd.choice(["PP", "PB"]))
                elif full == 1 and "ST" in have:
                    take("ST")
                else:
                    take("SC;SB" if full == 3 and "SB" in have and rnd.random() < .3 else "SP;SC") or take("SP;SC")
                extra = [x for x in ("AM", "CB", "PO", "NF", "AR", "DT", "GE", "LI") if full > 1 or x in ("NF", "DT", "AR")]
                rnd.shuffle(extra)
                left = 1 if pure else 2
                for x in extra:
                    if left and x not in joined and (x != "GE" or "SS;GE" not in joined) and (x != "AM" or joined.get("MA") == "G3") and take(x):
                        left -= 1
            takes.extend({"student_id": sid, "subjects": k, "g_level": v, "active_from": "2027-01-04"} for k, v in joined.items())
    # One class has no group list, as every class will until the school supplies it. Search must still work for it.
    bare = {s["student_id"] for s in students if s["class_id"] == NO_GROUPS}
    return students, called, takes, [m for m in members if m["student_id"] not in bare]


def cockpit(year, taught, other, marks, column, above):
    """The made up students of one level, laid out as School Cockpit exports them, to test the reader. A dash means no, as in the real file, and the mark columns hold nothing else."""
    course = " /Course Type (For Secondary)"
    head = ["S/N", "Name", "Class", "Subject Combi" + course] + taught + ["Total" + course] + other + ["Total" + course, "Total Subjects" + course]
    first = len(head)
    head += [x for m in marks for x in (m, "B/AL/G")] + ["OVERALL Total" + course, "OVERALL Percentage"]
    name, mine = {c["student_id"]: c["name"] for c in read(OUT, "student_names")}, {}
    for t in read(OUT, "student_subjects"):
        mine.setdefault(t["student_id"], {})[t["subjects"]] = t["g_level"]
    band = lambda word: ["" if i < first or (i - first) % 2 else word for i in range(len(head))]
    rows = [band("2026"), ["MOE Subjects" if i == 4 else x for i, x in enumerate(band("S3"))], ["Examinable Subjects" if i == 4 else x for i, x in enumerate(band("OVERALL"))]] if above else []
    rows.append(head)
    people = [s for s in read(OUT, "students") if s["class_id"][0] == year]
    for n, s in enumerate(people, 1):
        row = [n, name[s["student_id"]], s["class_id"], ""] + ["-"] * (len(head) - 4)
        for sub, lv in mine[s["student_id"]].items():
            starts = tuple("%s - %s-NIL" % (column.get(sub), e) for e in EXAM[lv]) if lv else ("%s-NIL" % column.get(sub),)
            fit = [i for i, h in enumerate(head) if h.startswith(starts)]
            if fit:
                row[fit[n % len(fit)]] = "X"
        inner = [row[4:4 + len(taught)].count("X"), row[5 + len(taught):5 + len(taught) + len(other)].count("X")]
        row[4 + len(taught)], row[first - 2], row[first - 1] = inner[0], inner[1], sum(inner)
        rows.append(row)
    os.makedirs(os.path.join(OUT, "..", "cockpit"), exist_ok=True)
    with open(os.path.join(OUT, "..", "cockpit", "subject_combi_sec%s.csv" % year), "w", newline="", encoding="utf-8") as f:
        csv.writer(f, lineterminator="\n").writerows(rows)
    print("%-16s %5d  in School Cockpit's layout" % ("sec %s list" % year, len(people)))


HOD = {"English Language & Literature": "HOD/ELL", "Mathematics": "HOD/Math", "Science": "HOD/Science", "Humanities": "HOD/Humanities", "Mother Tongue Languages": "HOD/MTL", "Aesthetics & Technology": "HOD/A&T"}


def cockpits():
    cockpit("1", COCKPIT_S1, OTHER_S1, MARKS_S1, COLUMN_S1, False)
    cockpit("4", COCKPIT, ["PE-NIL(-)"], MARKS, COLUMN, True)


# Said to parents, and of no use to staff
FOR_PARENTS = re.compile(r"\s*(Details reach you through Parents Gateway nearer the date\.|From the MOE school calendar\.|Public holiday\. There is no school\.|There is no school\.|Come and speak with your child's Form Teachers about progress in school\.|When your child is dismissed each day\. Open a day to see what it holds\.|The first week, day by day, is the next date below\.)")


def dates():
    """The dates parents see, copied from Beatty for Parents with what parents are told, and a few made up ones for staff only.
    The real dates for staff only are never here: they come from the school calendar, loaded in the app."""
    here = lambda *f: json.load(open(os.path.join(HERE, "..", "..", *f), encoding="utf-8"))
    told, effect, rows = here("parents", "content", "2027.json")["events"], {e["id"]: e for e in here("exadmin", "data", "calendar-2027.json")["events"]}, []
    day = lambda d: dt.date.fromisoformat(d).strftime("%a %-d %b")
    clock = lambda t: "%d.%spm" % (int(t[:2]) - 12, t[3:]) if t >= "13" else "%d.%s%s" % (int(t[:2]), t[3:], "pm" if t >= "12" else "am")
    for e in told:
        x, note = effect[e["d"] + " " + e["t"]], FOR_PARENTS.sub("", e.get("n", "")).strip()
        for p in e.get("plan", []):
            for r in p["rows"]:
                note += "\n%s, %s: %s. %s" % (day(p["d"]), r.get("who") or "Sec " + "/".join(map(str, r["lv"])), ", ".join(r["do"]), "Dismissed at " + clock(r["end"]) if r.get("end") else r.get("when", ""))
        note = "\n".join(v for v in ("To be confirmed." if e.get("tbc") else "", note.strip(), e.get("foot", "")) if v)
        swap = re.match(r"(Odd|Even) week (\w{3})\w* timetable", e.get("n", "")) if x["fx"] == "swap" else None
        rows.append({"event_id": "E%s-%s" % (e["d"][2:].replace("-", ""), hashlib.md5(e["t"].encode()).hexdigest()[:4]), "start_date": e["d"], "end_date": e.get("e", ""), "start": e.get("tm", ""), "end": e.get("te", ""), "title": e["t"], "effect": x["fx"],
                     "levels": ";".join(map(str, e.get("lv", []))), "subjects": x.get("s", ""), "g_level": ";".join(x.get("lvl", [])), "audience": "everyone", "note": note, "follows": " ".join(swap.groups()) if swap else "", "source": "parents"})
    assert len({r["event_id"] for r in rows}) == len(rows)
    made = [("2027-01-12", "15:00", "16:00", "Department meetings", "", ""), ("2027-01-14", "14:45", "15:45", "Staff briefing", "", "In the hall. Bring your laptop."), ("2027-01-19", "15:00", "16:00", "Year Head meeting", "", ""), ("2027-01-13", "15:00", "16:00", "Mathematics planning", "Mathematics", ""), ("2027-01-15", "14:30", "15:30", "Science practical set up", "Science", ""), ("2027-01-22", "14:00", "17:00", "SMC meeting", "", "")]
    made += [("2027-01-%d" % d, "15:00", "17:00", "Enrichment activities", "", "The programme for each day is in the schedule.") for d in (15, 22, 29)]
    write("events", rows + [{"event_id": "X%03d" % (i + 1), "start_date": d, "start": a, "end": b, "title": t + " (made up)", "effect": "info", "audience": "staff", "department": k, "note": n, "source": "page"} for i, (d, a, b, t, k, n) in enumerate(made)])


def events():
    """Two made up events, with who goes and what is still to do, plus job titles and department dates."""
    staff = read(OUT, "staff")
    by, top = {s["staff_id"]: s for s in staff}, next(s["staff_id"] for s in staff if s["type"] == "leader" and not s["ro_id"])
    heads = {s["ip_id"] for s in staff}
    for s in staff:
        path = []
        while s["ro_id"] and s["staff_id"] not in path:
            path.append(s["staff_id"])
            s = by[s["ro_id"]]
        if s["staff_id"] in path:  # two people reporting to each other: the made up list is put right here, the checker looks for it in a real one
            s["ro_id"] = top
    for s in staff:
        s["post"] = "Principal" if s["staff_id"] == top else "Vice Principal" if s["type"] == "leader" else HOD.get(s["department"], "Head of Department") if s["staff_id"] in heads else ""
    write("staff", staff)

    dates()
    kinds = ["Learning Journey", "Competition", "Workshop", "Camp", "CCA Activity", "Community Service", "Other"]
    tasks = ["Risk assessment", "Bus booking", "Student list", "Notice to parents", "Notice to teachers", "AOR", "Venue booking", "Report after the event"]
    write("choices", [c for c in read(OUT, "choices") if not c["list"].startswith("activity_")] + [{"list": k, "value": v, "position": i + 1, "active": "yes"} for k, vs in (("activity_kind", kinds), ("activity_task", tasks)) for i, v in enumerate(vs)])
    # links.csv is kept by hand: it holds real public addresses, not made up data

    form_of = {t: c["class_id"] for c in read(OUT, "classes") for t in (c["ft1_id"], c["ft2_id"])}
    lead = {c: next(t for t, k in form_of.items() if k == c) for c in ("2A1", "2A2", "3A1")}
    pupils = lambda *cs: [s["student_id"] for s in read(OUT, "students") if s["class_id"] in cs]
    write("activities", [
        {"activity_id": "A001", "title": "Learning Journey to the Science Centre", "kind": "Learning Journey", "start_date": "2027-01-14", "start": "09:00", "end": "13:00", "venue": "Science Centre Singapore", "owner_id": lead["2A1"], "purpose": "See forces and energy at work, for the first unit", "consent_by": "2027-01-11", "status": "approved", "rev": 9, "sent_by": lead["2A1"], "sent_at": "2027-01-05T15:10", "approved_by": top, "approved_at": "2027-01-06T08:20"},
        {"activity_id": "A002", "title": "Mathematics competition", "kind": "Competition", "start_date": "2027-01-21", "start": "11:00", "end": "15:30", "venue": "To be confirmed", "owner_id": lead["3A1"], "purpose": "", "consent_by": "2027-01-18", "status": "planning", "rev": 2},
        {"activity_id": "A003", "title": "Poster workshop", "kind": "Workshop", "start_date": "2027-01-28", "start": "13:30", "end": "15:30", "venue": "Art Room 1", "in_school": "yes", "owner_id": lead["2A2"], "purpose": "Make the posters for the open house", "consent_by": "", "status": "planning", "rev": 6, "sent_by": lead["2A2"], "sent_at": "2027-01-11T15:40", "checked_by": by[lead["2A2"]]["ro_id"], "checked_at": "2027-01-12T07:35"}])
    write("activity_students", [{"activity_id": "A001", "student_id": s} for s in pupils("2A1", "2A2")] + [{"activity_id": "A002", "student_id": s} for s in pupils("3A1")[:6]] + [{"activity_id": "A003", "student_id": s} for s in pupils("2A2")[:8]])
    write("activity_staff", [{"activity_id": "A001", "staff_id": lead["2A1"]}, {"activity_id": "A001", "staff_id": lead["2A2"]}, {"activity_id": "A002", "staff_id": lead["3A1"]}, {"activity_id": "A003", "staff_id": lead["2A2"]}])
    state = {"A001": ["approved", "completed", "completed", "completed", "draft", "approved", "completed", "not started"], "A002": ["not started", "not started", "completed"] + ["not started"] * 5}
    due = {"A001": ["", "", "", "", "2027-01-13", "", "", "2027-01-21"], "A002": ["2027-01-14", "2027-01-15", "", "2027-01-15", "2027-01-18", "2027-01-15", "2027-01-15", "2027-01-28"]}
    write("activity_tasks", [{"activity_id": a, "task": t, "status": v, "due_date": k, "owner_id": lead["2A1" if a == "A001" else "3A1"]} for a, vs in state.items() for t, v, k in zip(tasks, vs, due[a])] + [{"activity_id": "A003", "task": t, "status": v, "due_date": k, "owner_id": lead["2A2"]} for t, v, k in (("Student list", "completed", ""), ("Risk assessment", "submitted", ""), ("Notice to teachers", "not started", "2027-01-22"), ("Report after the event", "not started", "2027-02-04"))])
    write("activity_details", [{"activity_id": "A001", "task": "Bus booking", "field": f, "value": v} for f, v in (("Pick up", "School gate"), ("Buses", "1"), ("Passengers", "22"))])
    write("activity_risks", [
        {"activity_id": "A001", "risk_no": 1, "step": "Bus to and from the venue", "hazard": "Road accident", "injury": "Injury to passengers", "severity": 4, "likelihood": 1, "controls": "Licensed operator. Seat belts on. Teacher counts students on and off", "officer_id": lead["2A1"]},
        {"activity_id": "A001", "risk_no": 2, "step": "Moving around the galleries", "hazard": "Student separated from the group", "injury": "Distress, delay", "severity": 2, "likelihood": 3, "controls": "Groups of ten with one teacher. Head count every hour. Fixed meeting point", "officer_id": lead["2A2"]},
        {"activity_id": "A003", "risk_no": 1, "step": "Cutting card", "hazard": "Cut from a blade", "injury": "Small cut", "severity": 2, "likelihood": 2, "controls": "Scissors only. A teacher does all cutting with a blade. First aid kit in the room", "officer_id": lead["2A2"]}])


# A made up weekly brief. kind, day of the week or date, time, levels, audience, important, text
BRIEF = [
    ("lead", "", "", "", "", 0, "The first full week of lessons. Class photographs are on Thursday, and the Sec 1 parents' evening is on Friday."),
    ("do", "", "", "", "Form Teachers", 1, "Class photographs, Thu 14 Jan. By Wed 13 Jan, remind your class to come in full uniform. The order of classes is in the shared folder."),
    ("do", "", "", "1", "Form Teachers", 1, "Sec 1 parents' evening, Fri 15 Jan. By Thu 14 Jan, send your class list with contact numbers to the General Office."),
    ("do", "", "", "", "All staff", 0, "Common test papers. By Fri 15 Jan, send your paper to your Head of Department for checking."),
    ("do", "", "", "4;5", "All staff", 1, "Subject changes for Sec 4 and Sec 5. By Fri 15 Jan, tell your Year Head about any student who is asking to change level."),
    ("day", 0, "7:30 to 7:55 am", "", "", 0, "Assembly: a welcome from the Student Council."),
    ("day", 0, "2:30 to 3:30 pm", "", "", 0, "Department meetings, in department rooms."),
    ("day", 1, "7:30 to 7:55 am", "1;2", "", 0, "Fire drill briefing for Sec 1 and Sec 2 in the hall. Please walk your class down after attendance."),
    ("day", 1, "Recess", "", "", 0, "The canteen's vegetarian stall is closed today."),
    ("day", 1, "2:30 to 4:00 pm", "3", "", 1, "Sec 3 leadership training in the hall. Please excuse the 24 students named in the email from CCA."),
    ("day", 2, "8:30 to 9:40 am", "4;5", "", 0, "Oral practice for Sec 4 and Sec 5 in the library, by class."),
    ("day", 2, "3:00 to 4:00 pm", "", "", 0, "Staff briefing on the new relief process, in the staff lounge."),
    ("day", 3, "8:00 am to 12:00 pm", "", "", 1, "Class photographs in the foyer. Teachers bring their class down five minutes early and go straight back to lessons after."),
    ("day", 3, "9:00 am to 1:00 pm", "2", "", 0, "Sec 2 Science learning journey for 2A1 and 2A2. Their other lessons go on as usual."),
    ("day", 4, "10:15 to 10:50 am", "", "", 0, "Book sale by the library in recess."),
    ("day", 4, "6:30 to 8:30 pm", "1", "", 1, "Sec 1 parents' evening in the hall, then in form classrooms."),
    ("ongoing", "", "", "", "", 0, "The lift near the General Office is being repaired. Please use the one by the library."),
    ("ongoing", "", "", "", "", 0, "Locker keys are at the General Office. Form teachers collect them for the whole class."),
    ("ahead", "2027-01-19", "Tue 19 Jan, 2:30 to 4:00 pm", "", "", 0, "Staff learning session: giving feedback that students use."),
    ("ahead", "2027-01-27", "Wed 27 Jan", "", "", 0, "Home Based Learning for all levels. Please post your work by 7:30 am."),
]


def exam():
    """One made up exam admin, the levels of the oral examinations, and Term 1 bookings made by the app's own rules."""
    staff = read(OUT, "staff")
    heads = {s["ip_id"] for s in staff} | {s["ro_id"] for s in staff}
    forms = {c[k] for c in read(OUT, "classes") for k in ("ft1_id", "ft2_id")}
    who = next(s for s in staff if s["type"] == "teacher" and s["staff_id"] not in heads | forms and s["timetable_name"])
    for s in staff:
        s["duties"] = "exam" if s is who else ""
    write("staff", staff)
    subprocess.run(["node", os.path.join(HERE, "book.mjs")], check=True)


TEAMS = {
    "emergency": [("CG", "Command Group", 2), ("CG", "Records Team", 4), ("HG", "Headcount Group", 1), ("HG", "Headcount Team", 34), ("HG", "Search Team", 9), ("FRG", "First Response Group", 1), ("FRG", "First Aid Team", 8), ("FRG", "Safe Area Team", 12), ("PG", "Parent Group", 1), ("PG", "Parent Contact Team", 8), ("", "Care Team", 12)],
    "cca": [("", n, 4) for n in ("Badminton", "Choir", "Concert Band", "Drama", "Football", "Infocomm", "Modern Dance", "Scouts", "Volleyball", "Wushu")],
    "committee": [("", "Examinations", 6), ("", "Staff Welfare", 8), ("Student Leadership", "Character Education", 16), ("", "Communications", 7), ("", "Digital Learning", 9), ("Applied Learning", "Talent Development", 12)],
    "event": [("", "Sports Day", 12), ("", "Awards Day", 14), ("", "Sec 1 Camp", 10)],
    "programme": [("", "Exchange with a school in Japan", 3), ("", "Industry attachment", 3)],
}


def roles():
    """Made up committees, CCA, emergency teams and countersigning officers. The names of the emergency teams are made up as well."""
    rnd = random.Random(2027)
    staff = read(OUT, "staff")
    ro = {s["staff_id"]: s["ro_id"] for s in staff}
    for s in staff:
        s["co_id"] = ro.get(s["ro_id"], "")
    write("staff", staff)
    can = [s["staff_id"] for s in staff if s["type"] == "teacher"]
    admin = next(s["staff_id"] for s in staff if s["duties"] == "exam")
    rows = []
    for kind, teams in TEAMS.items():
        pool = rnd.sample(can, len(can))
        for area, team, n in teams:
            took = [pool.pop() for _ in range(min(n, len(pool)))]
            if team == "Examinations":
                took = [admin] + [t for t in took if t != admin]
            for k, i in enumerate(took):
                rows.append({"staff_id": i, "kind": kind, "team": team, "area": area, "role": ("IC", "2IC")[k] if k < min(2, n - 1) or n == 1 else "Member"})
    seen, out = set(), []
    for r in rows:
        k = (r["staff_id"], r["kind"], r["team"])
        if k not in seen:
            seen.add(k)
            out.append(r)
    write("roles", out)


COMIC = [("How do you stay so cheerful at class photographs?", "b-neutral"), ("It is easy these days.", "a-talk"), ("There are no *negatives* any more.", "a-grin b-deadpan"), ("This week: a joke that needed more time to develop.", "hook")]


def strip(rows):
    """The comic as it stands in the page: three panels, and a line under them."""
    pun = lambda t: re.sub(r"\*([^*]+)\*", r'<span class="pun">\1</span>', t)
    panels = ['<div class="panel"><div class="bubble">%s</div><div class="stage"><svg class="fig" viewBox="0 0 %d 185">%s</svg></div></div>' % (pun(t), 120 * len(p.split()), "".join('<use href="#%s"/>' % x for x in p.split())) for t, p in rows if p != "hook"]
    return '<div class="sec comicwrap"><div class="ch">A lighter note to end</div><div class="btycomic" role="img"><div class="strip">%s</div><div class="hook">%s</div></div></div>' % ("".join(panels), next(t for t, p in rows if p == "hook"))


def brief():
    """Every line is made up. The page copies only the layout of the real one, which stays out of this repository."""
    due = lambda t: (lambda m: "2027-01-%02d" % int(m[1]) if m else "")(re.search(r"By \w{3} (\d+) Jan", t))
    start = dt.date(2027, 1, 11)
    write("brief_items", [{"item_id": "%s-%d" % (start, i + 1), "week_start": start, "kind": k, "date": d if k == "ahead" else start + dt.timedelta(d) if k == "day" else "", "end_date": due(t) if k == "do" else "", "time_text": h,
                           "levels": lv, "audience": a, "important": "yes" if imp else "", "text": t} for i, (k, d, h, lv, a, imp, t) in enumerate(BRIEF)]
          + [{"item_id": "%s-%d" % (start, len(BRIEF) + i + 1), "week_start": start, "kind": "comic", "text": t, "pose": p} for i, (t, p) in enumerate(COMIC)])
    esc = lambda t: t.replace("&", "&amp;").replace("'", "&#x27;")
    star = '<span class="imp">Important</span>'
    lv = lambda v: "".join(v.split(";")) or "all"
    week = lambda t: re.sub(r"\b(1[1-9]|2\d) Jan", lambda m: "%d Jan" % (int(m[1]) + 7) if int(m[1]) < 25 else m[0], t)
    row = lambda v, h, t, imp: '<div class="wkrow lvl-item" data-lv="%s"><div class="tm">%s</div><div class="ev">%s%s <a class="cal" href="https://outlook.office.com/calendar/deeplink/compose?subject=x" target="_blank" rel="noopener">+ Cal</a></div></div>' % (lv(v), h, esc(week(t)), star if imp else "")
    of = lambda kind: [x for x in BRIEF if x[0] == kind]
    page = ['<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Weekly Staff Brief &middot; Week Ahead &middot; 18 to 24 Jan</title></head><body>', '<div class="wrap"><div class="card"><div class="hd"><div class="sch">BEATTY SECONDARY SCHOOL</div><div class="wk">18 to 24 Jan &middot; Term 1, Week 3</div></div>',
            '<div class="overview"><b>TL;DR</b>, Made up, for trying the app. The second full week of lessons.</div>', '<div class="sec"><div class="sh"><span class="dot"></span>For your attention</div>']
    page += ['<div class="act lvl-item" data-lv="%s"><input class="chk" type="checkbox" id="c_a%d"><label class="row" for="c_a%d"><span class="box"></span><span class="txt"><span class="lbl l-all">%s</span>%s%s</span></label></div>' % (lv(v), i, i, a, esc(week(t)), star if imp else "") for i, (_, _, _, v, a, imp, t) in enumerate(of("do"))]
    page += ['</div><div class="sec"><div class="sh"><span class="dot"></span>The school&#x27;s week</div>']
    for n, day in enumerate(DAYS):
        page += ['<div class="day">%s %d Jan</div>' % (day, 18 + n)] + [row(v, h, t, imp) for _, d, h, v, _, imp, t in of("day") if d == n]
    page += ['<details class="acc"><summary>Ongoing, no fixed date &#9662;</summary><div class="inner">'] + ['<div class="oi">%s</div>' % esc(x[6]) for x in of("ongoing")] + ['</div></details></div>']
    page += ['<div class="sec"><div class="sh"><span class="dot"></span>Looking ahead</div>', row("", "Wed 27 Jan", "Home Based Learning for all levels. Please post your work by 7:30 am.", 0), row("3", "Thu 28 and Fri 29 Jan", "Sec 3 camp briefing for parents, in the hall.", 0), '</div>', strip(COMIC), '</div></div></body></html>']
    with open(os.path.join(HERE, "..", "data", "cockpit", "weekly_brief.html"), "w", encoding="utf-8") as f:
        f.write("\n".join(page) + "\n")
    act = '<div class="act lvl-item" data-lv="all"><input class="chk" type="checkbox" id="c_d%d"><label class="row" for="c_d%d"><span class="box"></span><span class="txt"><span class="lbl l-all">%s</span>%s</span></label></div>'
    one = ['<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Daily Staff Brief &middot; Tue 12 Jan</title></head><body>', '<div class="wrap"><div class="card"><div class="hd"><div class="sch">BEATTY SECONDARY SCHOOL</div><div class="wk">Tue 12 Jan &middot; Term 1, Week 2</div></div>',
           '<div class="overview"><b>TL;DR</b>, Made up, for one day. Rain is likely, so recess is indoors.</div>', '<div class="sec"><div class="sh"><span class="dot"></span>For your attention</div>', act % (0, 0, "All staff", "Lost property. By Tue 12 Jan, collect what belongs to your class from the General Office."), '</div>',
           '<div class="sec"><div class="sh"><span class="dot"></span>Today</div>', row("", "10:15 to 10:50 am", "Recess is in the hall because of the rain.", 1).replace("\n", ""), row("", "3:30 to 4:00 pm", "Badminton coaches meet in the staff lounge.", 0), '</div></div></div></body></html>']
    with open(os.path.join(HERE, "..", "data", "cockpit", "daily_brief.html"), "w", encoding="utf-8") as f:
        f.write("\n".join(one) + "\n")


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
        people.append({"staff_id": i, "name": full, "timetable_name": full.upper() if s["timetable_name"] else "", "email": name.lower() + "@example.org", "login_email": "", "department": s["department"], "subjects": s["subjects"],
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

    students, called, takes, members = combinations(rnd, lessons, groups)
    write("students", students)
    write("student_names", called)
    write("student_subjects", sorted(takes, key=lambda t: (t["student_id"], t["subjects"])))
    write("group_members", sorted(members, key=lambda m: (m["student_id"], m["group_id"])))
    cockpits()

    cal = json.load(open(os.path.join(HERE, "..", "..", "exadmin", "data", "calendar-2027.json")))
    weeks = []
    for t in cal["terms"]:
        d, n = dt.date.fromisoformat(t["start"]), 1
        d -= dt.timedelta(d.weekday())
        while d <= dt.date.fromisoformat(t["end"]):
            weeks.append({"week_start": d, "term": t["id"], "week_no": n, "week": "Odd" if n % 2 else "Even"})
            d, n = d + dt.timedelta(7), n + 1
    write("weeks", weeks)
    dates()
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
    events()
    exam()
    roles()
    brief()
    book()


DEPLOY = "Name,DEPT,Work Scheme,RO,CO,Role,Designation,Form Class Level,Form Class,AA/RecogDay/GradProm/S1Camp/Others,Role,CCA,1st Committee,Area of Work,2nd Committee,Area of Work,3rd Committee,Area of Work,NX301/302,SES Group/ Team,SES Role,ICON,CES,BTYSS".split(",")


def deployment():
    """The made up staff again, in the layout of the school's own deployment list: posts for officers, headings that repeat."""
    staff, does = read(OUT, "staff"), {}
    for r in read(OUT, "roles"):
        does.setdefault((r["staff_id"], r["kind"]), []).append(r)
    form = {t: c["class_id"] for c in read(OUT, "classes") for t in (c["ft1_id"], c["ft2_id"]) if t}
    post = {s["staff_id"]: "P" if s["post"] == "Principal" else "VP " + s["name"].split()[-1] if s["type"] == "leader" else s["post"] if s["post"].startswith("HOD") else s["name"] for s in staff}
    said = lambda r: r["team"] + (" (%s)" % r["role"] if r["role"] != "Member" else "")
    out = [DEPLOY]
    for s in staff:
        of = lambda kind: does.get((s["staff_id"], kind), [])
        cca, ses, cls, com = of("cca"), of("emergency"), form.get(s["staff_id"], ""), [(said(r), r["area"]) for r in of("committee")] + [("", "")] * 2
        role = "Head of Department" if s["post"].startswith("HOD") else s["post"] or ("Teacher" if s["type"] == "teacher" else "General Office")
        out.append([s["name"], s["department"], "EO", post.get(s["ro_id"], ""), post.get(s["co_id"], ""), role, s["post"] or role, "Sec " + cls[0] if cls else "N.A.", "S" + cls if cls else "N.A.",
                    "; ".join(said(r) for r in of("event")) or "N.A.", cca[0]["role"] if cca and cca[0]["role"] != "Member" else "", cca[0]["team"] if cca else "N.A.", com[0][0] or "N.A.", com[0][1], com[1][0], com[1][1], "", "",
                    "; ".join(said(r) for r in of("programme")), ("[%s] " % ses[0]["area"] if ses[0]["area"] else "") + ses[0]["team"] if ses else "", ses[0]["role"] if ses and ses[0]["role"] != "Member" else "", "", "", s["email"]])
    return out


def cockpit_sheet(level):
    """The made up School Cockpit list, with made up marks in the marks columns. No app may ever show them."""
    rows, rnd = list(csv.reader(open(os.path.join(HERE, "../data/cockpit/subject_combi_sec%s.csv" % level), encoding="utf-8"))), random.Random(int(level))
    top = next(i for i, r in enumerate(rows) if "Name" in r)
    marks = next(i for i, h in enumerate(rows[top]) if h.startswith("Total Subjects")) + 1
    return [r if i <= top or not any(r) else r[:marks] + [str(rnd.randint(41, 89)) for _ in r[marks:]] for i, r in enumerate(rows)]


def book():
    """Run tools/daily.mjs first: it makes the made up relief, late records and headcount. All the made up lists in one workbook, for Spaceship: a sheet for each table, then the same people in the school's own layouts. Every cell is text, so no date or code is changed by Excel."""
    import openpyxl
    from openpyxl.styles import Font
    w = openpyxl.Workbook(); s = w.active; s.title = "Read me"
    for line in ["Admin One-Stop: made up data", "Every person here is made up. The lesson times are real.", "Sheets with small letters are the tables of the app.", "The sheets School Staff List, School Cockpit Sec 1 and School Cockpit Sec 4 hold the same people again, in the layout of the school's own files."]: s.append([line])
    s["A1"].font = Font(bold=True); s.column_dimensions["A"].width = 110
    def sheet(name, rows):
        s = w.create_sheet(name)
        for r in rows: s.append(r)
        for r in s.iter_rows():
            for c in r: c.number_format = "@"
        for c in s[1]: c.font = Font(bold=True)
        s.freeze_panes = "A2"
    for name in json.load(open(os.path.join(HERE, "../data/structure.json"), encoding="utf-8"))["tables"]:
        f = os.path.join(OUT, name + ".csv")
        if os.path.exists(f): sheet(name, csv.reader(open(f, encoding="utf-8")))
    sheet("School Staff List", deployment())
    for level in "14": sheet("School Cockpit Sec " + level, cockpit_sheet(level))
    w.save(os.path.join(HERE, "../spaceship/made_up_data.xlsx")); print("made_up_data.xlsx", len(w.sheetnames) - 1, "sheets")


if __name__ == "__main__":
    {"--exam": exam, "--roles": roles, "--cockpit": cockpits, "--events": events, "--dates": dates, "--brief": brief, "--book": book}.get(sys.argv[1], lambda: main(sys.argv[1]))()
