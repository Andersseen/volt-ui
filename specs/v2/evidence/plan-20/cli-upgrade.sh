#!/bin/bash
# Plan 20, workstream F: upgrade a copy-and-own project from the CLI npm serves to the candidate
# tarball, in an empty project outside the repository (nothing resolves from the workspace).
#
#   node -e "import('./scripts/lib/pack.mjs').then(m => m.packAll({root: '.', dest: '<dir>', build: false}))"
#   specs/v2/evidence/plan-20/cli-upgrade.sh <published-version> <candidate.tgz> [workdir]
#
# Prints one line per step; a line starting with FAIL is a failed expectation. Exit 1 on any FAIL.
set -u
FROM=$1
CANDIDATE=$(cd "$(dirname "$2")" && pwd)/$(basename "$2")
W=${3:-$(mktemp -d)}
rm -rf "$W" && mkdir -p "$W/app" && cd "$W/app"
export npm_config_cache=$W/npm-cache
fails=0
check() { # description, condition (a shell test)
  if eval "$2"; then echo "ok   $1"; else echo "FAIL $1"; fails=$((fails + 1)); fi
}
echo '{"name":"upgrade","private":true}' > package.json
npm install --no-audit --no-fund "@voltui/cli@$FROM" > /dev/null 2>&1
B=./node_modules/.bin
installed() { node -p 'require("./node_modules/@voltui/cli/package.json").version'; }
check "installed @voltui/cli@$FROM from npm" "[ \"\$(installed)\" = '$FROM' ]"

$B/volt init > /dev/null 2>&1
$B/volt add button card dialog --track > /dev/null 2>&1
check "$FROM: init + add button card dialog --track" "[ -f src/app/ui/button/button.ts ] && [ -f src/app/ui/.volt-ui.json ]"
echo '// consumer edit' >> src/app/ui/button/button.ts
snapshot() { (cd src/app/ui && find . -type f ! -name .volt-ui.json -exec shasum {} + | sort); }
before=$(snapshot)

npm install --no-audit --no-fund "$CANDIDATE" > /dev/null 2>&1
echo "     to:   $(installed) ($(basename "$CANDIDATE"))"
check "candidate installed over $FROM" "grep -q 'file:' package.json"
check "candidate package has README and LICENSE" "[ -f node_modules/@voltui/cli/README.md ] && [ -f node_modules/@voltui/cli/LICENSE ]"
check "help pins no version" "! $B/volt help | grep -Eq '@voltui/cli@[0-9]'"

$B/volt diff button card dialog --json > diff.json 2> /dev/null
code=$?
check "diff after upgrade reports a difference (exit 1)" "[ $code -eq 1 ]"
check "diff names the consumer edit in button" "node -e 'const d=require(\"./diff.json\");const s=JSON.stringify(d);process.exit(/button/.test(s)&&/modified|local|yours|changed/i.test(s)?0:1)'"
check "diff changed no file" "[ \"\$(snapshot)\" = \"\$before\" ]"

$B/volt add button > add.log 2>&1
code=$?
check "add over the edited button is refused without --force (exit $code)" "[ $code -ne 0 ]"
check "the edit is kept" "grep -q '// consumer edit' src/app/ui/button/button.ts"
check "the refusal says why" "grep -Eqi 'differ|changed|force' add.log"

$B/volt theme add volt-sharp --track > /dev/null 2>&1
check "theme add (new in the candidate) writes the theme" "[ -f src/styles/volt/volt-sharp.css ] || ls src/styles/volt | grep -q css"
$B/volt theme diff volt-sharp > /dev/null 2>&1
code=$?
check "theme diff right after add: same (exit $code)" "[ $code -eq 0 ]"

echo "workdir: $W"
[ $fails -eq 0 ] && echo "PASS" || { echo "$fails FAIL"; exit 1; }
