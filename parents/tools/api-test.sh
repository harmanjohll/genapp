#!/usr/bin/env bash
# Smoke test for the server. Starts it on a spare port with an empty data folder, and checks the main paths.
set -u; cd "$(dirname "$0")/.."
T=$(mktemp -d); PORT=8791; A="http://localhost:$PORT/api/"; J='Content-Type: application/json'; CJ="$T/cj"; bad=0
BPS_DATA="$T/data" php -S localhost:$PORT -t . >/dev/null 2>&1 & PID=$!; trap 'kill $PID 2>/dev/null; rm -rf "$T"' EXIT; sleep 1
ok() { if echo "$2" | grep -q "$3"; then echo "ok   $1"; else echo "FAIL $1: $2" | head -c 300; echo; bad=1; fi; }
ok "state serves content"        "$(curl -s "$A?r=state")" '"terms"'
ok "setup is needed first"       "$(curl -s -c $CJ "$A?r=me")" '"setup":true'
ok "wrong setup key refused"     "$(curl -s -X POST -H "$J" "$A?r=setup" -d '{"key":"no","name":"A","email":"a@b.sg","password":"0123456789ab"}')" 'error'
KEY=$(tail -1 "$T/data/setup-key.txt.php")
R=$(curl -s -b $CJ -c $CJ -X POST -H "$J" "$A?r=setup" -d "{\"key\":\"$KEY\",\"name\":\"Lead\",\"email\":\"l@b.sg\",\"password\":\"0123456789ab\"}"); ok "setup creates a leader" "$R" '"role":"leader"'
CS=$(echo "$R" | sed 's/.*"csrf":"\([a-f0-9]*\)".*/\1/')
ok "staff change without token refused" "$(curl -s -b $CJ -X POST -H "$J" "$A?r=update.save" -d '{"title":"x","body":["y"]}')" 'error'
ok "leader publishes an update"  "$(curl -s -b $CJ -X POST -H "$J" -H "X-CSRF: $CS" "$A?r=update.save" -d '{"title":"Hello","body":["World"],"status":"published"}')" '"status":"published"'
ok "parents see the update"      "$(curl -s "$A?r=state")" '"title":"Hello"'
ok "contributor added"           "$(curl -s -b $CJ -X POST -H "$J" -H "X-CSRF: $CS" "$A?r=user.save" -d '{"name":"P","email":"p@b.sg","role":"contributor","group":"psg","password":"0123456789ab"}')" '"new":true'
R2=$(curl -s -c "$T/c2" -X POST -H "$J" "$A?r=login" -d '{"email":"p@b.sg","password":"0123456789ab"}'); C2=$(echo "$R2" | sed 's/.*"csrf":"\([a-f0-9]*\)".*/\1/')
ok "contributor cannot publish"  "$(curl -s -b "$T/c2" -X POST -H "$J" -H "X-CSRF: $C2" "$A?r=update.save" -d '{"title":"x","body":["y"],"status":"published"}')" 'error'
ok "contributor cannot add people" "$(curl -s -b "$T/c2" -X POST -H "$J" -H "X-CSRF: $C2" "$A?r=user.save" -d '{"name":"Z","email":"z@b.sg","password":"0123456789ab"}')" 'error'
for i in 1 2 3 4 5 6 7 8 9 10; do LAST=$(curl -s -X POST -H "$J" "$A?r=login" -d '{"email":"l@b.sg","password":"0123456789ab"}'); done
ok "ten correct sign ins are never locked out" "$LAST" '"role":"leader"'
ok "saved ticks keep their shape"  "$(curl -s -X POST -H "$J" "$A?r=sync.new" -d '{"state":{"levels":["<b>",2,9],"done":{}}}' | sed 's/.*"code":"\([^"]*\)".*/\1/' | xargs -I{} curl -s "$A?r=sync&code={}")" '"levels":\[2\],"done":{}'
ok "wrong password refused"      "$(curl -s -X POST -H "$J" "$A?r=login" -d '{"email":"l@b.sg","password":"nope"}')" 'error'
curl -s "$A?r=state" | php -r '$d=json_decode(stream_get_contents(STDIN),true); echo json_encode(["content"=>$d["content"],"base"=>$d["v"]]);' > "$T/pub.json"
ok "content publishes"           "$(curl -s -b $CJ -X POST -H "$J" -H "X-CSRF: $CS" "$A?r=content.publish" -d @"$T/pub.json")" '"v":1'
ok "stale publish refused"       "$(curl -s -b $CJ -X POST -H "$J" -H "X-CSRF: $CS" "$A?r=content.publish" -d @"$T/pub.json")" 'error'
SC=$(curl -s -X POST -H "$J" "$A?r=sync.new" -d '{"state":{"levels":[2]}}'); CODE=$(echo "$SC" | sed 's/.*"code":"\([^"]*\)".*/\1/')
ok "sync code round trip"        "$(curl -s "$A?r=sync&code=$CODE")" '"levels":\[2\]'
ok "unknown code refused"        "$(curl -s "$A?r=sync&code=not-a-real-code-00000")" 'error'
ok "data folder is closed"       "$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$PORT/api/data/users.php")" '404'
# years, library files, calendar, notifications
ok "every year is listed"        "$(curl -s "$A?r=state")" '"years":\[2026,2027\]'
ok "a year can be asked for"     "$(curl -s "$A?r=state&y=2027")" '"frame":"REACH"'
ok "one year's publish leaves the other" "$(curl -s "$A?r=state&y=2027")" '"v":0'
printf '<h1>hi</h1><script>document.title=1</script>' > "$T/a.html"; printf '%%PDF-1.4 test' > "$T/a.pdf"; printf 'MZ' > "$T/a.exe"
UP=$(curl -s -b $CJ -H "X-CSRF: $CS" -F "file=@$T/a.html" "$A?r=media.upload"); ok "leader uploads a page" "$UP" '"kind":"html"'
SRC=$(echo "$UP" | sed 's/.*"src":"\([^"]*\)".*/\1/' | sed 's/\\//g')
ok "an uploaded page is sandboxed" "$(curl -s -D - -o /dev/null "http://localhost:$PORT/$SRC")" 'Content-Security-Policy: sandbox'
ok "uploads are not served raw"  "$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$PORT/api/data/media/$(basename "${SRC#*f=}")")" '404'
ok "other file types refused"    "$(curl -s -b $CJ -H "X-CSRF: $CS" -F "file=@$T/a.exe" "$A?r=media.upload")" 'error'
ok "upload without sign in refused" "$(curl -s -F "file=@$T/a.pdf" "$A?r=media.upload")" 'error'
ok "path tricks refused"         "$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$PORT/api/media.php?f=../users.php")" '404'
CAL=$(curl -s "http://localhost:$PORT/api/calendar.php?lv=1"); ok "calendar feed" "$CAL" 'BEGIN:VEVENT'; ok "calendar carries next year" "$CAL" 'DTSTART;VALUE=DATE:2027'
ok "push needs a real push service" "$(curl -s -X POST -H "$J" "$A?r=push.sub" -d '{"endpoint":"https://example.com/x"}')" 'error'
ok "push key is offered"         "$(curl -s "$A?r=state")" '"push":"B'
kill $PID; mkdir "$T/fake"; printf '<?php file_put_contents(getenv("LOG"), ($_SERVER["HTTP_AUTHORIZATION"] ?? "none") . " " . $_SERVER["REQUEST_URI"] . "\\n", FILE_APPEND); http_response_code($_SERVER["REQUEST_URI"] === "/gone" ? 410 : 201);' > "$T/fake/r.php"
LOG="$T/push.log" php -S localhost:8793 "$T/fake/r.php" >/dev/null 2>&1 & P2=$!
BPS_PUSH_HOSTS=localhost:8793 BPS_DATA="$T/data" PHP_CLI_SERVER_WORKERS=2 php -S localhost:$PORT -t . >/dev/null 2>&1 & PID=$!; trap 'kill $PID $P2 2>/dev/null; rm -rf "$T"' EXIT; sleep 1
curl -s -X POST -H "$J" "$A?r=push.sub" -d '{"endpoint":"http://localhost:8793/sec1","levels":[1]}' >/dev/null; curl -s -X POST -H "$J" "$A?r=push.sub" -d '{"endpoint":"http://localhost:8793/sec4","levels":[4]}' >/dev/null; curl -s -X POST -H "$J" "$A?r=push.sub" -d '{"endpoint":"http://localhost:8793/gone"}' >/dev/null
ok "notify reaches the right devices" "$(curl -s -b $CJ -X POST -H "$J" -H "X-CSRF: $CS" "$A?r=update.save" -d '{"title":"Sec 1 note","body":["Hi"],"levels":[1],"status":"published","notify":true}')" '"notified":1'
ok "the nudge is signed, and empty" "$(cat "$T/push.log")" 'vapid t=ey.* /sec1'
ok "other levels are left alone" "$(grep -c sec4 "$T/push.log")" '^0$'
ok "dead devices are dropped"    "$(curl -s -b $CJ "$A?r=staff")" '"pushsubs":2'
ok "publishing without notify sends nothing" "$(curl -s -b $CJ -X POST -H "$J" -H "X-CSRF: $CS" "$A?r=update.save" -d '{"title":"Quiet","body":["Hi"],"status":"published"}' | grep -c notified)" '^0$'
[ $bad = 0 ] && echo "PASS" || { echo "FAILED"; exit 1; }
