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
[ $bad = 0 ] && echo "PASS" || { echo "FAILED"; exit 1; }
