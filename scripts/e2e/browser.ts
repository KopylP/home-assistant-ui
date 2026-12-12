import { chromium } from 'playwright'

// The runner image brings the Chromium its Playwright expects. Elsewhere (a cloud session with another Playwright build
// installed) point PW_CHROMIUM at a Chromium binary; native.sh of ha-e2e sets it when one is found.
export const launchChromium = () => chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {})
