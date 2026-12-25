# Build and render environment for RoboJourney. Nothing here runs on the Windows host.
# Node + Chromium come from the official Playwright image. ffmpeg comes from apt.
FROM mcr.microsoft.com/playwright:v1.49.1-noble

RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg fonts-dejavu-core fonts-liberation \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /work
