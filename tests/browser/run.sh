#!/bin/bash
# Runs every browser check: npm run test:browser
# It starts a practice copy of Supabase in Docker, builds the app against it, and opens it in a real browser.
# The practice copy has the same rules and fake people. Nothing here reaches the real project.
# The keys below belong to the practice copy only, and the passwords are made new each time.
set -euo pipefail
cd "$(dirname "$0")/../.."
out=${1:-test-results}
mkdir -p "$out"
for port in 3100 3101; do
  if curl -s -o /dev/null -m 2 "http://localhost:$port"; then echo "Port $port is in use. Stop the old server first. Nothing ran, and the results in $out are old."; exit 1; fi
done
# Old results go away, so nobody reads them as the results of this run.
rm -f "$out"/*.log
export DO_NOT_TRACK=1 SUPABASE_INTERNAL_IMAGE_REGISTRY=${SUPABASE_INTERNAL_IMAGE_REGISTRY:-docker.io}
supabase="${SUPABASE_CLI:-npx --yes supabase@3.8.0}"

if ! docker info >/dev/null 2>&1; then
  echo "Starting Docker"
  nohup dockerd >"$out/docker.log" 2>&1 &
  for _ in $(seq 30); do docker info >/dev/null 2>&1 && break; sleep 1; done
fi
$supabase start >"$out/supabase.log" 2>&1 || { tail -20 "$out/supabase.log"; exit 1; }
$supabase migration up --local >>"$out/supabase.log" 2>&1

status=$($supabase status -o json 2>/dev/null)
value() { node -e 'const all = JSON.parse(process.argv[1]); process.stdout.write(all[process.argv[2]])' "$status" "$1"; }
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:24321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$(value PUBLISHABLE_KEY); export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY=$(value SECRET_KEY); export SUPABASE_SECRET_KEY
TEST_PASSWORD=$(openssl rand -hex 16); export TEST_PASSWORD
export SERVER_LOG="$out/server.log"

psql postgresql://postgres:postgres@127.0.0.1:24322/postgres -Xq -v ON_ERROR_STOP=1 -v password="$TEST_PASSWORD" <<'SQL'
truncate private.login_tries;
delete from auth.sessions;
update auth.users set encrypted_password = extensions.crypt(:'password', extensions.gen_salt('bf', 10));
SQL
curl -s -X DELETE http://127.0.0.1:24324/api/v1/messages >/dev/null
# Pictures or a stopped run can leave their own requests behind, so every run starts with fresh sample data.
node -e 'import("./tests/browser/tools.mjs").then(({ freshData }) => freshData())' "$out"

npm run build >"$out/build.log" 2>&1 || { tail -40 "$out/build.log"; exit 1; }
# TEST_PAGES opens /pieces, the page with every shared piece. The second server shows that it is closed without it.
TEST_PAGES=yes node node_modules/next/dist/bin/next start -p 3100 >"$SERVER_LOG" 2>&1 &
server=$!
env -u SUPABASE_SECRET_KEY node node_modules/next/dist/bin/next start -p 3101 >"$out/server-no-key.log" 2>&1 &
second=$!
trap 'kill $server $second 2>/dev/null || true' EXIT
for _ in $(seq 40); do curl -s -o /dev/null http://localhost:3100 && break; sleep 0.25; done

parts=${PARTS:-login screens widths owner tenant pieces theme payments lost money edit desk opening timing movement guests free visits own-name rules extra-fields new-passwords lock contracts signing same-moment moved-out staying widths-visits widths-signing widths-moved-out widths-staying language sw-widths sw-widths-visits sw-widths-signing sw-widths-moved-out sw-widths-staying}
# These measure movement or time, change the data, or are heavy, so they run alone, one after another, when the computer is quiet.
quiet=" login widths guests free payments lost money edit desk pieces theme opening timing movement visits own-name rules extra-fields new-passwords lock contracts signing same-moment moved-out staying widths-visits widths-signing widths-moved-out widths-staying language sw-widths sw-widths-visits sw-widths-signing sw-widths-moved-out sw-widths-staying "
# "sw-widths" is the check "widths" with a phone in Swahili.
check() { TEST_LANGUAGE=$([[ $1 == sw-* ]] && echo sw || echo en) timeout 290 node "tests/browser/${1#sw-}.mjs" "$out" >"$out/$1.log" 2>&1; }
failed=0
pids=()
for part in $parts; do
  [[ $quiet == *" $part "* ]] && continue
  check "$part" &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid" || failed=1; done
for part in $parts; do
  [[ $quiet == *" $part "* ]] || continue
  check "$part" || failed=1
done
for part in $parts; do
  echo "== $part: $(tail -1 "$out/$part.log")"
  grep -E "^(FAIL|CRASH)" -A6 "$out/$part.log" | cut -c1-400 || true
done
exit $failed
