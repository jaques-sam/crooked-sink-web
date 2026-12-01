# Shared setup for the NAS scripts: source it, don't run it. Leaves the shell in the repo root.
# Override with NAS_HOST=... NAS_DIR=... DOCKER_BIN=... in the environment.
NAS_HOST=${NAS_HOST:-nas}
NAS_DIR=${NAS_DIR:-/volume1/docker/crookedsink}
DOCKER_BIN=${DOCKER_BIN:-/volume1/@appstore/ContainerManager/usr/bin}   # not on PATH in non-interactive DSM shells
cd "$(dirname "${BASH_SOURCE[0]}")/.."

# Non-interactive shells (IDEs, agents) may have no SSH agent variable; fall back to the desktop keyring agent if there is one.
[ -n "${SSH_AUTH_SOCK:-}" ] || { s=/run/user/$(id -u)/keyring/.ssh; [ -S "$s" ] && export SSH_AUTH_SOCK=$s; }

# Run a shell snippet on the NAS, inside NAS_DIR, with docker on PATH. Stdin is passed through.
on_nas() {
  ssh -T "$NAS_HOST" "export PATH=\"\$PATH\":$(printf %q "$DOCKER_BIN") && cd $(printf %q "$NAS_DIR") && $1"
}
