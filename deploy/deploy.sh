#!/usr/bin/env bash
#
# Push this project to an EC2 instance that has already been prepared with
# deploy/setup-ec2.sh.
#
# Run it from the project root on your own machine (macOS or Linux):
#
#   ./deploy/deploy.sh -h 54.12.34.56 -i ~/keys/webdev.pem
#
# What it does:
#   1. Run unit and E2E tests locally (requires .env.test and its dedicated
#      opticfeed_test database).
#   2. rsync the source to /opt/optic-feed on the server (node_modules, .git,
#      build output, and local-only data are left behind).
#   3. Install production dependencies there.
#   4. Restart the systemd service.
#
# Options:
#   -h HOST   public IP or DNS name of the instance   (required)
#   -i KEY    path to your .pem private key           (optional if ssh-agent has it)
#   -u USER   SSH login user (default: ubuntu; use 'ec2-user' for Amazon Linux)
#   -d DIR    remote directory (default: /opt/optic-feed)

set -euo pipefail

REMOTE_HOST=""
SSH_KEY=""
REMOTE_USER="ubuntu"
REMOTE_DIR="/opt/optic-feed"
SERVICE="optic-feed"

# Print the comment block at the top of this file as the help text.
usage() {
    awk 'NR>1 { if (/^#/) { sub(/^# ?/, ""); print } else { exit } }' "$0"
    exit 1
}

# getopts is built into every shell and behaves the same on macOS and Linux.
# (The `getopt` *command* does not -- macOS ships the old BSD version, so avoid it.)
while getopts ":h:i:u:d:" option; do
    case "$option" in
        h) REMOTE_HOST="$OPTARG" ;;
        i) SSH_KEY="$OPTARG" ;;
        u) REMOTE_USER="$OPTARG" ;;
        d) REMOTE_DIR="$OPTARG" ;;
        :) echo "ERROR: -$OPTARG needs a value" >&2; usage ;;
        \?) echo "ERROR: unknown option -$OPTARG" >&2; usage ;;
    esac
done

[ -n "$REMOTE_HOST" ] || { echo "ERROR: -h HOST is required" >&2; usage; }

# Run from the project root no matter where the script was called from.
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

[ -f package.json ] || { echo "ERROR: no package.json in $PROJECT_DIR" >&2; exit 1; }

# Build the ssh options once and reuse them for both ssh and rsync.
SSH_OPTS=(-o StrictHostKeyChecking=accept-new)
if [ -n "$SSH_KEY" ]; then
    [ -f "$SSH_KEY" ] || { echo "ERROR: key file not found: $SSH_KEY" >&2; exit 1; }
    SSH_OPTS+=(-i "$SSH_KEY")
fi

TARGET="${REMOTE_USER}@${REMOTE_HOST}"

echo "==> Running unit tests before deploying"
npm run test:unit

[ -f .env.test ] || {
    echo "ERROR: .env.test is required for E2E tests. Copy .env.test.example and configure the dedicated opticfeed_test database." >&2
    exit 1
}

echo "==> Running E2E tests before deploying"
npm run test:e2e

echo "==> Copying files to ${TARGET}:${REMOTE_DIR}"
# --delete removes files on the server that you deleted locally, so the server
# is an exact mirror of your source. The excludes keep local-only things out:
# node_modules and .next is rebuilt on the server, and data/ belongs to the server.
rsync -az --delete \
    --exclude '.git' \
    --exclude 'node_modules' \
    --exclude 'data' \
    --exclude '.env.test' \
    --exclude 'uploads/profile-pictures' \
    --exclude 'uploads/profile-pictures-test' \
    --exclude '.DS_Store' \
    --exclude '*.log' \
    --exclude '.next' \
    -e "ssh ${SSH_OPTS[*]}" \
    ./ "${TARGET}:${REMOTE_DIR}/"

echo "==> Installing dependencies and restarting the service"
# 'ssh host command' runs one command remotely and comes straight back.
# Copies .env file in EC2 to project directory
ssh "${SSH_OPTS[@]}" "$TARGET" "
    set -e
    cp ~/.env ${REMOTE_DIR}
    cd '${REMOTE_DIR}'
    npm ci
    npm run build
    sudo systemctl restart ${SERVICE}
    sleep 2
    sudo systemctl is-active --quiet ${SERVICE} && echo 'service is running'
"

echo "==> Checking the health endpoint"
if curl -fsS --max-time 10 "http://${REMOTE_HOST}/api/health"; then
    printf '\n\n==> Deployed. Open http://%s in your browser.\n' "$REMOTE_HOST"
else
    printf '\n'
    echo "WARNING: the health check did not answer." >&2
    echo "Check the EC2 security group (port 80 inbound) and the logs:" >&2
    echo "  ssh ${SSH_OPTS[*]} $TARGET 'journalctl -u ${SERVICE} -n 50'" >&2
    exit 1
fi