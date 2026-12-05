#!/bin/sh
set -eu
umask 077
# The mounted volume starts owned by root. The application runs as the node user.
mkdir -p /data
chown node:node /data
chmod 700 /data
exec gosu node "$@"
