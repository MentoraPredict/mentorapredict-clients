#!/usr/bin/env bash
# Prints the version of a build of qa or main, without the "v", from the tags of the repository
# (DOC-GES-09): X.Y.Z-rc.N on qa and X.Y.Z on main. Prints nothing while no version exists.
# It never creates a tag: that is the work of release-tags.yml.
#
# Environment:
#   BRANCH  qa or main (required)
set -euo pipefail

BRANCH="${BRANCH:?BRANCH is required}"

case "$BRANCH" in
  qa) of_branch='^v[0-9]+\.[0-9]+\.[0-9]+-rc\.[0-9]+$' ;;
  main) of_branch='^v[0-9]+\.[0-9]+\.[0-9]+$' ;;
  *)
    echo "::error::Only qa and main have versions (got '$BRANCH')." >&2
    exit 1
    ;;
esac

# A run that is repeated may find this commit tagged already...
tag=$(git tag --points-at HEAD --list 'v[0-9]*' --sort=-v:refname | grep -E "$of_branch" | head -n 1 || true)

# ...but cd.yml tags after the publications: the same calculation tells which tag it is going to create.
if [[ -z "$tag" ]]; then
  plan=$(DRY_RUN=true FORCE_VERSION='' bash "$(dirname "$0")/release-tag.sh")
  tag=$(sed -n 's/.*New tag: \(v.*\)\.$/\1/p' <<<"$plan")
fi

# Commits that publish no version (docs, ci, chore...) keep the last stable one.
if [[ -z "$tag" ]]; then
  tag=$(git tag --list 'v[0-9]*' --sort=-v:refname | grep -Ev -- '-rc\.[0-9]+$' | head -n 1 || true)
fi

echo "${tag#v}"
