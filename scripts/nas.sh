#!/usr/bin/env bash
#
# Shared setup for the NAS scripts; source it. Leaves the shell in the repo root.
# Override with NAS_HOST=... NAS_DIR=... in the environment.
NAS_HOST=${NAS_HOST:-nas}
NAS_DIR=${NAS_DIR:-/volume1/docker/crookedsink}
cd "$(dirname "${BASH_SOURCE[0]}")/.."

# Claude Code's shell has no agent variable; fall back to the desktop keyring agent if there is one.
[ -n "${SSH_AUTH_SOCK:-}" ] || { s=/run/user/$(id -u)/keyring/.ssh; [ -S "$s" ] && export SSH_AUTH_SOCK=$s; }
