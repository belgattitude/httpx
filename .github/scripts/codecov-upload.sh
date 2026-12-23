#!/usr/bin/env bash
# Uploads the coverage of each package that has a report (packages/*/coverage/coverage-final.json),
# one upload per package, flagged httpx-<directory>-unit as declared in codecov.yml.
# The packages without a report keep their last coverage on Codecov (carryforward).
#
# Env: CODECOV_SHA, CODECOV_BRANCH, CODECOV_PR (pull requests only) and CODECOV_TOKEN
# (not available to pull requests from forks, which Codecov accepts without a token).
# Extra arguments are passed to the Codecov CLI, e.g. --dry-run.
set -euo pipefail
shopt -s nullglob

VERSION="v11.4.0"
SHA256="d52b21992a19872bc3fb3f2561eb90957a79fe33580e8467b53a48838e5c87e1" # codecovcli_linux

root="$(git rev-parse --show-toplevel)"
cd "$root"

reports=(packages/*/coverage/coverage-final.json)
if [ ${#reports[@]} -eq 0 ]; then
  echo "No coverage report: no package changed."
  exit 0
fi

bin="${CODECOV_BIN:-${RUNNER_TEMP:-/tmp}/codecov-${VERSION}}"
if [ ! -x "$bin" ]; then
  curl -fsSL --retry 3 -o "$bin" "https://github.com/codecov/codecov-cli/releases/download/${VERSION}/codecovcli_linux"
  echo "${SHA256}  ${bin}" | sha256sum --check --quiet -
  chmod +x "$bin"
fi

failed=0
for report in "${reports[@]}"; do
  dir="$(basename "$(dirname "$(dirname "$report")")")"
  flag="httpx-${dir}-unit"
  if ! grep -q -- "- name: ${flag}$" codecov.yml; then
    echo "::error file=codecov.yml::The flag ${flag} isn't declared in codecov.yml"
    failed=1
    continue
  fi
  echo "::group::${flag}"
  if ! "$bin" upload-coverage \
    --git-service github \
    --sha "${CODECOV_SHA}" \
    --branch "${CODECOV_BRANCH}" \
    ${CODECOV_PR:+--pr "${CODECOV_PR}"} \
    ${CODECOV_TOKEN:+--token "${CODECOV_TOKEN}"} \
    --flag "${flag}" \
    --name "${flag}" \
    --file "${report}" \
    --disable-search \
    --network-root-folder "${root}" \
    --fail-on-error \
    "$@"; then
    # A Codecov outage must not block the CI: report it as a warning
    echo "::warning::Codecov upload failed for ${flag}"
  fi
  echo "::endgroup::"
done
exit $failed
