#!/bin/bash
# Runs every tests/*-browser.py against the built www/ folder, a few at a time.
# Usage: npm run build && scripts/run-browser-tests.sh [how-many-at-once]
# A test that fails is run once more on its own: if it passes then, it's listed as FLAKY
# (slow-machine timing) and doesn't fail the run. Exits non-zero only on real failures.
# Logs for every test land in test-results/.
cd "$(dirname "$0")/.."
JOBS=${1:-2}
rm -rf test-results && mkdir -p test-results
ls tests/*-browser.py | xargs -n1 basename | xargs -P "$JOBS" -I{} sh -c '
  if timeout 300 python3 "tests/{}" > "test-results/{}.log" 2>&1; then echo "PASS {}"; else echo "FAIL {}"; fi' | sort > test-results/first-run.txt
: > test-results/summary.txt
while read -r status name; do
  if [ "$status" = FAIL ]; then
    if timeout 300 python3 "tests/$name" > "test-results/$name.retry.log" 2>&1; then status=FLAKY; fi
  fi
  echo "$status $name" >> test-results/summary.txt
done < test-results/first-run.txt
cat test-results/summary.txt
echo "$(grep -c '^PASS' test-results/summary.txt) passed, $(grep -c '^FLAKY' test-results/summary.txt) flaky, $(grep -c '^FAIL' test-results/summary.txt) failed"
! grep -q '^FAIL' test-results/summary.txt
