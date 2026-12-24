# A made-up agent: no model and no key. It copies a finished project and says what it cost.
FROM node:26.15.0-slim
COPY project /finished
COPY agent.mjs /agent.mjs
CMD ["node", "/agent.mjs"]
