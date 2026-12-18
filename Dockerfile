FROM node:24-bookworm-slim

ENV NODE_ENV=production
ENV DATA_DIR=/data
WORKDIR /app

# The admin studio uses these system tools to validate and resize uploaded images.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY --chown=node:node . .
RUN mkdir -p /data

EXPOSE 3000
CMD ["npm", "start"]
