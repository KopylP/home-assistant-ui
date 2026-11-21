# Runner for the UI end-to-end checks: Node plus Chromium (Playwright), no browser download at run time.
FROM mcr.microsoft.com/playwright:v1.65.1-noble
WORKDIR /work
COPY package.json package-lock.json ./
RUN npm install --no-audit --no-fund
CMD ["npx", "tsx", "scripts/e2e/run.ts"]
