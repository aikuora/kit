# Claude Code on the model the check uses. Its version, the model and pnpm's are fixed here and raised
# on purpose, so what a release is judged with never changes by itself. Raise the first two together: a
# version that does not know the model cannot tell when it reaches its spending limit. Debian 13, whose C
# library runs an `aikuora` built on Ubuntu 24.04.
FROM node:26.15.0-trixie-slim
RUN apt-get update \
  && apt-get install --yes --no-install-recommends ca-certificates curl git ripgrep \
  && rm -rf /var/lib/apt/lists/* \
  && npm install --global --no-audit --no-fund @anthropic-ai/claude-code@2.1.358 pnpm@12.29.0
# It sends nothing but its calls to the model, to the registry beside it, which puts the key in them.
ENV CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 DISABLE_AUTOUPDATER=1
ENV ANTHROPIC_BASE_URL=http://registry:4873/model ANTHROPIC_API_KEY=the-registry-has-it
ENV AGENT_MODEL=claude-sonnet-5-6 AGENT_MAX_USD=4
COPY run.mjs /agent/run.mjs
# It refuses to work without asking as root.
USER node
CMD ["node", "/agent/run.mjs"]
