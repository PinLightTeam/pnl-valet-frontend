import type { BrowserType, Locator, Page } from 'playwright'
import process from 'node:process'
import { chromium, webkit } from 'playwright'

export type ClickButton = (name: string, scope?: Page | Locator) => Promise<void>

export const browsers = [
  { name: 'chromium', engine: chromium },
  { name: 'webkit', engine: webkit },
] as const

export function launchBrowser(engine: BrowserType) {
  return engine.launch({
    executablePath: engine.name() === 'chromium' ? process.env.CHROMIUM_PATH : process.env.WEBKIT_PATH,
  })
}

declare module 'vitest' {
  export interface ProvidedContext {
    browserUrls: { primary: string, secondary: string }
  }
}
