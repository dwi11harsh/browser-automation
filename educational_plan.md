# 🎭 Building an Undetectable Browser Automation Tool from Scratch

## Educational Plan & Implementation Guide

> **Your Learning Journey**: This comprehensive guide will teach you everything about browser automation, anti-detection techniques, and how to build a tool like Patchright from scratch using TypeScript.

---

## 📚 Table of Contents

1. [Introduction & Fundamentals](#1-introduction--fundamentals)
2. [Browser Automation Architecture](#2-browser-automation-architecture)
3. [Chrome DevTools Protocol (CDP)](#3-chrome-devtools-protocol-cdp)
4. [Detection Vectors & Anti-Bot Systems](#4-detection-vectors--anti-bot-systems)
5. [Anti-Detection Techniques](#5-anti-detection-techniques)
6. [Firewall & Anti-Bot Bypass Strategies](#6-firewall--anti-bot-bypass-strategies)
7. [How Patchright Works](#7-how-patchright-works)
8. [Step-by-Step Implementation Guide](#8-step-by-step-implementation-guide)
9. [Advanced Topics](#9-advanced-topics)
10. [Resources & Further Learning](#10-resources--further-learning)

---

## 1. Introduction & Fundamentals

### What is Browser Automation?

Browser automation is the process of programmatically controlling a web browser to perform tasks that would typically require human interaction. This includes:

- **Web Scraping**: Extracting data from websites
- **Testing**: Automated testing of web applications
- **Task Automation**: Filling forms, clicking buttons, navigating pages
- **Data Collection**: Gathering information at scale

### Popular Browser Automation Tools

| Tool           | Type               | Language           | Detection Level     |
| -------------- | ------------------ | ------------------ | ------------------- |
| **Selenium**   | WebDriver          | Multi-language     | Easily Detected     |
| **Puppeteer**  | CDP Client         | JavaScript/Node.js | Moderately Detected |
| **Playwright** | CDP Client         | Multi-language     | Moderately Detected |
| **Patchright** | Patched Playwright | JavaScript/Node.js | Undetected ✅       |

### Why Build Your Own?

1. **Deep Understanding**: Learn how browsers, automation, and detection work at a fundamental level
2. **Customization**: Build exactly what you need for your use case
3. **Stealth**: Understand and implement anti-detection from the ground up
4. **Skills**: Gain expertise in TypeScript, browser internals, and security

---

## 2. Browser Automation Architecture

### The Stack

```mermaid
graph TB
    A[Your Automation Script] -->|Commands| B[Automation Library]
    B -->|CDP Protocol| C[Chrome DevTools Protocol]
    C -->|WebSocket| D[Chrome Browser]
    D -->|Renders| E[Web Pages]

    style A fill:#4CAF50
    style B fill:#2196F3
    style C fill:#FF9800
    style D fill:#9C27B0
    style E fill:#F44336
```

### Key Components

#### 1. **Automation Library Layer**

- Your TypeScript/JavaScript code
- High-level API for browser control
- Abstracts complex CDP commands

#### 2. **Protocol Layer (CDP)**

- Chrome DevTools Protocol
- JSON-RPC based communication
- Bidirectional WebSocket connection

#### 3. **Browser Layer**

- Chromium/Chrome browser instance
- Rendering engine
- JavaScript execution environment

### How They Communicate

```typescript
// High-level API call
await page.goto('https://example.com');

// Gets translated to CDP commands
{
  "id": 1,
  "method": "Page.navigate",
  "params": { "url": "https://example.com" }
}
```

---

## 3. Chrome DevTools Protocol (CDP)

### What is CDP?

The Chrome DevTools Protocol allows tools to instrument, inspect, debug and profile Chromium, Chrome and other Blink-based browsers.

### CDP Architecture

```mermaid
graph LR
    A[Client<br/>Your Code] -->|WebSocket| B[CDP Server<br/>Browser]
    B -->|Events| A
    A -->|Commands| B

    style A fill:#4CAF50
    style B fill:#2196F3
```

### Key CDP Domains

| Domain        | Purpose                    | Example Methods                                  |
| ------------- | -------------------------- | ------------------------------------------------ |
| **Page**      | Page navigation, lifecycle | `Page.navigate`, `Page.reload`                   |
| **Runtime**   | JavaScript execution       | `Runtime.evaluate`, `Runtime.callFunctionOn`     |
| **Network**   | Network monitoring         | `Network.enable`, `Network.setUserAgentOverride` |
| **DOM**       | DOM manipulation           | `DOM.getDocument`, `DOM.querySelector`           |
| **Input**     | Mouse/keyboard             | `Input.dispatchMouseEvent`, `Input.insertText`   |
| **Emulation** | Device emulation           | `Emulation.setDeviceMetricsOverride`             |

### Example: Making a CDP Call

```typescript
// Connect to browser via WebSocket
const ws = new WebSocket("ws://localhost:9222/devtools/browser/...");

// Send a command
ws.send(
  JSON.stringify({
    id: 1,
    method: "Page.navigate",
    params: { url: "https://example.com" },
  }),
);

// Receive response
ws.onmessage = (event) => {
  const response = JSON.parse(event.data);
  console.log(response);
  // { id: 1, result: { frameId: "...", loaderId: "..." } }
};
```

### The Problem: Runtime.enable Leak

**This is the #1 detection vector!**

```javascript
// When you call Runtime.enable (used by Playwright/Puppeteer)
CDP.send("Runtime.enable");

// It creates a detectable property
window.__playwright; // or similar detection points
navigator.webdriver = true;
```

---

## 4. Detection Vectors & Anti-Bot Systems

### How Websites Detect Automation

#### 1. **Browser Fingerprinting**

Websites collect hundreds of data points about your browser:

```javascript
// Examples of fingerprinting checks
navigator.webdriver; // true = automation detected!
navigator.plugins.length; // 0 = headless browser
window.chrome; // undefined = suspicious
navigator.permissions; // modified by automation tools
```

#### 2. **Behavioral Analysis**

```javascript
// Human vs Bot behavior
- Mouse movements (bots move in straight lines)
- Typing speed (bots type instantly)
- Scrolling patterns (bots don't scroll naturally)
- Click timing (too fast or too consistent)
```

#### 3. **Browser Properties**

```javascript
// Suspicious properties
Object.getOwnPropertyDescriptor(navigator, "webdriver");
// In automated browser: { configurable: true, enumerable: true }
// In normal browser: { configurable: false, enumerable: false }

// Chrome detection
window.chrome.runtime; // missing in headless
```

#### 4. **Command Flags**

```bash
# These flags expose automation
--enable-automation           # Sets navigator.webdriver = true
--disable-blink-features      # Detectable via feature detection
--headless                    # Headless mode has different fingerprint
```

### Major Anti-Bot Systems

#### Cloudflare

```mermaid
graph TD
    A[Request] -->|1. TLS Fingerprint| B{Cloudflare}
    B -->|2. JavaScript Challenge| C{Browser Check}
    C -->|3. Canvas Fingerprint| D{Bot Detection}
    D -->|Pass| E[Allow]
    D -->|Fail| F[Block/CAPTCHA]

    style E fill:#4CAF50
    style F fill:#F44336
```

**Detection Methods:**

- TLS fingerprinting
- JavaScript challenges
- Canvas fingerprinting
- Browser inconsistencies
- WebGL fingerprinting

#### Akamai, Kasada, DataDome, Shape/F5

Similar techniques:

- Advanced fingerprinting
- Behavioral analysis
- Machine learning models
- Network pattern analysis
- Mouse movement tracking

---

## 5. Anti-Detection Techniques

### Strategy 1: Avoid Runtime.enable

**The Problem:**

```javascript
// Playwright/Puppeteer use this
await page.evaluate(() => {
  // Internally calls Runtime.enable
  // Creates detection points
});
```

**Patchright's Solution:**

```javascript
// Execute in isolated execution contexts WITHOUT Runtime.enable
// Use alternative CDP methods
await page.evaluate(
  () => {
    // No Runtime.enable leak!
  },
  undefined,
  false,
); // isolatedContext: false
```

### Strategy 2: Remove Automation Flags

```typescript
// BAD: Default Playwright args
const browser = await chromium.launch();
// Includes: --enable-automation

// GOOD: Patchright approach
const browser = await chromium.launch({
  args: [
    "--disable-blink-features=AutomationControlled", // Remove webdriver
    // --enable-automation is REMOVED
    // --disable-component-update is REMOVED
  ],
});
```

### Strategy 3: Use Real Chrome (Not Chromium)

```typescript
// Download and use real Chrome
npx patchright install chrome

// Launch with chrome channel
const browser = await chromium.launchPersistentContext('./user-data', {
  channel: 'chrome',  // Use real Chrome, not Chromium
  headless: false,    // Run in headed mode
  viewport: null,     // Don't override viewport
});
```

**Why?** Real Chrome has:

- Proper `window.chrome` object
- All plugins and extensions
- Correct browser fingerprint
- No missing properties

### Strategy 4: Proper Script Injection

**The Problem:**

```javascript
// Playwright adds source URLs to scripts
eval(script + "\\n//# sourceURL=...");
// Detectable by checking script sources!
```

**Patchright's Solution:**

```typescript
// Remove source URL annotations
function addSourceUrlToScript(source: string) {
  return source; // Don't add sourceURL!
}
```

### Strategy 5: Handle Closed Shadow Roots

```typescript
// Normal automation can't access closed shadow roots
const shadowHost = await page.$("#element-with-shadow");
const shadowRoot = await shadowHost.evaluateHandle((el) => el.shadowRoot);
// shadowRoot is null if closed!

// Patchright patches this to pierce closed shadow roots
const element = await page.$("selector-inside-closed-shadow");
// Works even with closed shadow DOM!
```

---

## 6. Firewall & Anti-Bot Bypass Strategies

### Understanding the Challenge

```mermaid
graph LR
    A[Your Bot] -->|Request| B[Firewall/WAF]
    B -->|TLS Check| C{Fingerprint<br/>Analysis}
    C -->|Match Bot| D[Block]
    C -->|Look Human| E[Allow]

    style D fill:#F44336
    style E fill:#4CAF50
```

### Bypass Techniques

#### 1. **TLS Fingerprinting Bypass**

```typescript
// Use real Chrome with proper TLS fingerprint
// Avoid custom user agents or headers

const context = await chromium.launchPersistentContext("./data", {
  channel: "chrome",
  // DO NOT override userAgent
  // DO NOT add custom headers
  // Let real Chrome handle TLS
});
```

#### 2. **Request Interception**

```typescript
// Intercept and modify requests to appear human
await page.route("**/*", async (route) => {
  const headers = route.request().headers();

  // Keep default Chrome headers
  // Don't add automation-specific headers

  await route.continue();
});
```

#### 3. **Timing & Behavior**

```typescript
// Add human-like delays
const humanDelay = () => Math.random() * 1000 + 500;

await page.click("#button");
await page.waitForTimeout(humanDelay());

// Randomize mouse movements
await page.mouse.move(x + Math.random() * 10, y + Math.random() * 10);
```

#### 4. **Session Management**

```typescript
// Use persistent contexts to maintain sessions
const context = await chromium.launchPersistentContext("./user-data", {
  channel: "chrome",
});

// Cookies, localStorage, and session data persist
// Appears more like a real user
```

---

## 7. How Patchright Works

### Core Architecture

Patchright is built on three main components:

```mermaid
graph TB
    A[Patchright Driver<br/>Modified Chromium] --> B[Patchright Core<br/>Patched Playwright Core]
    B --> C[Patchright Package<br/>NodeJS Wrapper]
    C --> D[Your Application]

    E[Patch Scripts] -->|Modify| B
    F[Driver Patches] -->|Modify| A

    style A fill:#9C27B0
    style B fill:#2196F3
    style C fill:#4CAF50
    style D fill:#FF9800
```

### Key Patches Explained

#### 1. **Runtime.enable Bypass**

Located in: `patchright_nodejs_patch.js`

```javascript
// Instead of using Runtime.enable, execute in isolated contexts
const frameEvaluateMethod = clientFrameClass.getMethod("evaluate");
frameEvaluateMethod.addParameter({
  name: "isolatedContext",
  type: "boolean",
  initializer: "true", // Default to isolated (no Runtime.enable)
});

// Modify CDP call to use isolated context
clientFrameEvaluateExpressionCall
  .replaceWithText
  // Adds: isolatedContext: isolatedContext
  ();
```

**What this does:**

- Adds `isolatedContext` parameter to all `evaluate()` methods
- When `true`, executes JavaScript WITHOUT calling `Runtime.enable`
- Prevents the biggest detection leak!

#### 2. **Source URL Removal**

```javascript
// Original Playwright adds source URLs
const addSourceUrlToScriptFunction = clientHelperSourceFile.getFunction(
  "addSourceUrlToScript",
);

// Patch: Return script without source URL
addSourceUrlToScriptFunction.setBodyText(`return source`);
```

**What this does:**

- Removes `//# sourceURL=...` from injected scripts
- Scripts can't be detected by their source annotations

#### 3. **Command Flag Tweaks**

Patchright modifies browser launch arguments:

```javascript
// Added flags
"--disable-blink-features=AutomationControlled"; // Remove navigator.webdriver

// Removed flags
"--enable-automation"; // Removed to hide automation
"--disable-popup-blocking"; // Allow popups (more human-like)
"--disable-component-update"; // Removed (was detectable)
"--disable-default-apps"; // Allow default apps
"--disable-extensions"; // Allow extensions
```

#### 4. **Init Script Injection**

```javascript
// Intercept document requests to inject init scripts
clientBrowserContextInstallInjectRouteMethod.setBodyText(`
  await this.route('**/*', async route => {
    if (route.request().resourceType() === 'document' && 
        route.request().url().startsWith('http')) {
      const protocol = route.request().url().split(':')[0];
      // Inject scripts via custom internal URL
      await route.fallback({ 
        url: protocol + '://patchright-init-script-inject.internal/' 
      });
    } else {
      await route.fallback();
    }
  });
`);
```

**What this does:**

- Injects initialization scripts BEFORE page loads
- Ensures anti-detection measures are in place from the start

#### 5. **Closed Shadow Root Access**

Patchright patches selectors to pierce closed shadow roots, allowing automation to interact with elements that would normally be inaccessible.

### Why Patchright is So Good

1. **Multiple Layers of Protection**
   - Patches at driver level (browser itself)
   - Patches at protocol level (CDP communication)
   - Patches at library level (Playwright code)

2. **Active Maintenance**
   - Constantly updated for new detection methods
   - Community testing against major anti-bot systems
   - Quick fixes for new Playwright versions

3. **Drop-in Replacement**
   - No need to rewrite existing Playwright code
   - Just change the import statement
   - Full API compatibility

4. **Comprehensive Testing**
   - Tested against Cloudflare, Akamai, Kasada, DataDome
   - Passes all major bot detection tests
   - Real-world validation

---

## 8. Step-by-Step Implementation Guide

Now let's build our own browser automation tool with anti-detection!

### Phase 1: Project Setup

#### Step 1: Initialize Project

```bash
# Create project directory
mkdir undetectable-automation
cd undetectable-automation

# Initialize with TypeScript
npm init -y
npm install -D typescript @types/node ts-node
npx tsc --init
```

#### Step 2: Install Dependencies

```bash
# Install Playwright as base
npm install playwright-core

# Install build tools
npm install -D ts-morph      # For code manipulation
npm install -D esbuild       # For bundling
```

#### Step 3: Project Structure

```
undetectable-automation/
├── src/
│   ├── core/
│   │   ├── browser.ts       # Browser management
│   │   ├── page.ts          # Page interactions
│   │   ├── cdp.ts           # CDP wrapper
│   │   └── context.ts       # Browser context
│   ├── patches/
│   │   ├── runtime.ts       # Runtime.enable bypass
│   │   ├── flags.ts         # Command flag modifications
│   │   ├── scripts.ts       # Script injection
│   │   └── fingerprint.ts   # Fingerprint modifications
│   ├── stealth/
│   │   ├── navigator.ts     # Navigator overrides
│   │   ├── webgl.ts         # WebGL fingerprinting
│   │   └── canvas.ts        # Canvas fingerprinting
│   └── index.ts             # Main exports
├── patches/
│   └── apply-patches.ts     # Patch application script
├── examples/
│   └── basic-usage.ts
├── package.json
└── tsconfig.json
```

### Phase 2: Core Implementation

#### Step 1: CDP Wrapper

```typescript
// src/core/cdp.ts
import { WebSocket } from "ws";

export class CDPClient {
  private ws: WebSocket;
  private messageId: number = 0;
  private callbacks: Map<number, (result: any) => void> = new Map();
  private eventHandlers: Map<string, Function[]> = new Map();

  constructor(private wsEndpoint: string) {}

  async connect(): Promise<void> {
    this.ws = new WebSocket(this.wsEndpoint);

    return new Promise((resolve, reject) => {
      this.ws.on("open", () => resolve());
      this.ws.on("error", reject);
      this.ws.on("message", this.handleMessage.bind(this));
    });
  }

  async send(method: string, params: any = {}): Promise<any> {
    const id = ++this.messageId;

    return new Promise((resolve) => {
      this.callbacks.set(id, resolve);
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(event: string, handler: Function): void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event)!.push(handler);
  }

  private handleMessage(data: string): void {
    const message = JSON.parse(data);

    // Response to command
    if (message.id && this.callbacks.has(message.id)) {
      const callback = this.callbacks.get(message.id)!;
      callback(message.result);
      this.callbacks.delete(message.id);
    }

    // Event notification
    if (message.method) {
      const handlers = this.eventHandlers.get(message.method) || [];
      handlers.forEach((handler) => handler(message.params));
    }
  }

  async close(): Promise<void> {
    this.ws.close();
  }
}
```

#### Step 2: Browser Management with Anti-Detection

```typescript
// src/core/browser.ts
import { spawn, ChildProcess } from "child_process";
import { CDPClient } from "./cdp";

export interface BrowserOptions {
  headless?: boolean;
  channel?: "chrome" | "chromium";
  userDataDir?: string;
  locale?: string;
}

export class Browser {
  private process: ChildProcess | null = null;
  private cdp: CDPClient | null = null;

  async launch(options: BrowserOptions = {}): Promise<void> {
    const args = this.buildLaunchArgs(options);

    // Launch browser
    this.process = spawn(this.getBrowserPath(options.channel), args);

    // Wait for DevTools endpoint
    const wsEndpoint = await this.getWSEndpoint();

    // Connect CDP
    this.cdp = new CDPClient(wsEndpoint);
    await this.cdp.connect();

    // Apply stealth patches
    await this.applyStealthPatches();
  }

  private buildLaunchArgs(options: BrowserOptions): string[] {
    const args = [
      "--remote-debugging-port=9222",

      // CRITICAL: Anti-detection flags
      "--disable-blink-features=AutomationControlled",

      // Remove automation indicators
      // NOTE: We DON'T include --enable-automation

      // Optional: User data directory for persistence
      options.userDataDir ? `--user-data-dir=${options.userDataDir}` : "",

      // Locale
      `--lang=${options.locale || "en-US"}`,

      // Allow extensions (more human-like)
      // NOTE: We DON'T include --disable-extensions

      // Performance
      "--no-first-run",
      "--no-default-browser-check",
    ].filter(Boolean);

    if (options.headless) {
      args.push("--headless=new");
    }

    return args;
  }

  private async applyStealthPatches(): Promise<void> {
    if (!this.cdp) throw new Error("CDP not connected");

    // Inject stealth scripts BEFORE any page loads
    await this.cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: this.getStealthScript(),
    });
  }

  private getStealthScript(): string {
    return `
      // Override navigator.webdriver
      Object.defineProperty(navigator, 'webdriver', {
        get: () => undefined,
      });

      // Fix plugins length
      Object.defineProperty(navigator, 'plugins', {
        get: () => [1, 2, 3, 4, 5], // Mock plugins
      });

      // Fix languages
      Object.defineProperty(navigator, 'languages', {
        get: () => ['en-US', 'en'],
      });

      // Fix permissions
      const originalQuery = window.navigator.permissions.query;
      window.navigator.permissions.query = (parameters) => (
        parameters.name === 'notifications' ?
          Promise.resolve({ state: Notification.permission }) :
          originalQuery(parameters)
      );

      // Chrome runtime (for real Chrome only)
      if (!window.chrome) {
        window.chrome = { runtime: {} };
      }
    `;
  }

  private getBrowserPath(channel: string = "chromium"): string {
    // Platform-specific paths
    if (process.platform === "darwin") {
      return channel === "chrome"
        ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
        : "/Applications/Chromium.app/Contents/MacOS/Chromium";
    }
    // Add paths for Windows, Linux...
    return "chromium";
  }

  private async getWSEndpoint(): Promise<string> {
    // Read from stderr or make HTTP request to localhost:9222/json/version
    const response = await fetch("http://localhost:9222/json/version");
    const data = await response.json();
    return data.webSocketDebuggerUrl;
  }

  getCDP(): CDPClient {
    if (!this.cdp) throw new Error("CDP not connected");
    return this.cdp;
  }

  async close(): Promise<void> {
    if (this.cdp) {
      await this.cdp.close();
    }
    if (this.process) {
      this.process.kill();
    }
  }
}
```

#### Step 3: Page Interactions (WITHOUT Runtime.enable)

```typescript
// src/core/page.ts
import { CDPClient } from "./cdp";

export class Page {
  private frameId: string | null = null;
  private executionContextId: number | null = null;
  private isolatedContextId: number | null = null;

  constructor(private cdp: CDPClient) {
    this.init();
  }

  private async init(): Promise<void> {
    // Get frame ID
    const { frameTree } = await this.cdp.send("Page.getFrameTree");
    this.frameId = frameTree.frame.id;

    // Listen for execution contexts (WITHOUT Runtime.enable!)
    this.cdp.on("Page.frameNavigated", async () => {
      await this.setupExecutionContexts();
    });

    await this.setupExecutionContexts();
  }

  private async setupExecutionContexts(): Promise<void> {
    // Get execution context WITHOUT Runtime.enable
    // Use Page domain instead!
    const { context } = await this.cdp.send("Page.createIsolatedWorld", {
      frameId: this.frameId,
      worldName: "automation",
      grantUniveralAccess: true,
    });

    this.isolatedContextId = context.id;
  }

  async goto(url: string): Promise<void> {
    await this.cdp.send("Page.navigate", { url });
    await this.cdp.send("Page.loadEventFired");
  }

  async evaluate<T>(fn: Function | string, ...args: any[]): Promise<T> {
    const expression =
      typeof fn === "function"
        ? `(${fn.toString()})(${args.map((a) => JSON.stringify(a)).join(",")})`
        : fn;

    // Execute in ISOLATED context (no Runtime.enable needed!)
    const result = await this.cdp.send("Runtime.evaluate", {
      expression,
      contextId: this.isolatedContextId, // Use isolated context
      returnByValue: true,
      awaitPromise: true,
    });

    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.text);
    }

    return result.result.value;
  }

  async click(selector: string): Promise<void> {
    // Get element
    const { object } = await this.cdp.send("Runtime.evaluate", {
      expression: `document.querySelector('${selector}')`,
      contextId: this.isolatedContextId,
    });

    if (!object.objectId) {
      throw new Error(`Element not found: ${selector}`);
    }

    // Get bounding box
    const { model } = await this.cdp.send("DOM.getBoxModel", {
      objectId: object.objectId,
    });

    const [x, y] = model.content;

    // Dispatch click
    await this.cdp.send("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x,
      y,
      button: "left",
      clickCount: 1,
    });

    await this.cdp.send("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x,
      y,
      button: "left",
      clickCount: 1,
    });
  }

  async type(selector: string, text: string): Promise<void> {
    // Focus element
    await this.click(selector);

    // Type characters with human-like delays
    for (const char of text) {
      await this.cdp.send("Input.dispatchKeyEvent", {
        type: "char",
        text: char,
      });

      // Random delay between 50-150ms
      await new Promise((r) => setTimeout(r, 50 + Math.random() * 100));
    }
  }

  async waitForSelector(
    selector: string,
    timeout: number = 30000,
  ): Promise<void> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      const exists = await this.evaluate(
        (sel: string) => !!document.querySelector(sel),
        selector,
      );

      if (exists) return;

      await new Promise((r) => setTimeout(r, 100));
    }

    throw new Error(`Timeout waiting for selector: ${selector}`);
  }
}
```

### Phase 3: Advanced Anti-Detection

#### Step 1: Canvas Fingerprinting Protection

```typescript
// src/stealth/canvas.ts
export function getCanvasStealthScript(): string {
  return `
    // Inject noise into canvas fingerprinting
    const originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
    const originalToBlob = HTMLCanvasElement.prototype.toBlob;
    const originalGetImageData = CanvasRenderingContext2D.prototype.getImageData;

    // Add subtle noise to canvas
    function addNoise(imageData) {
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        // Add ±1 noise to RGB values
        data[i] += Math.floor(Math.random() * 3) - 1;
        data[i + 1] += Math.floor(Math.random() * 3) - 1;
        data[i + 2] += Math.floor(Math.random() * 3) - 1;
      }
      return imageData;
    }

    HTMLCanvasElement.prototype.toDataURL = function () {
      const context = this.getContext('2d');
      if (context) {
        const imageData = context.getImageData(0, 0, this.width, this.height);
        addNoise(imageData);
        context.putImageData(imageData, 0, 0);
      }
      return originalToDataURL.apply(this, arguments);
    };

    CanvasRenderingContext2D.prototype.getImageData = function () {
      const imageData = originalGetImageData.apply(this, arguments);
      return addNoise(imageData);
    };
  `;
}
```

#### Step 2: WebGL Fingerprinting Protection

```typescript
// src/stealth/webgl.ts
export function getWebGLStealthScript(): string {
  return `
    // Mock WebGL parameters
    const getParameter = WebGLRenderingContext.prototype.getParameter;
    WebGLRenderingContext.prototype.getParameter = function (parameter) {
      // UNMASKED_VENDOR_WEBGL
      if (parameter === 37445) {
        return 'Intel Inc.';
      }
      // UNMASKED_RENDERER_WEBGL
      if (parameter === 37446) {
        return 'Intel Iris OpenGL Engine';
      }
      return getParameter.apply(this, arguments);
    };
  `;
}
```

### Phase 4: Testing Against Detection

#### Step 1: Create Test Suite

```typescript
// examples/test-detection.ts
import { Browser } from "../src/core/browser";
import { Page } from "../src/core/page";

async function testAgainstDetectors() {
  const browser = new Browser();

  await browser.launch({
    headless: false,
    channel: "chrome",
    userDataDir: "./user-data",
  });

  const page = new Page(browser.getCDP());

  // Test sites
  const testSites = [
    "https://bot.sannysoft.com/",
    "https://bot.incolumitas.com/",
    "https://pixelscan.net/",
    "https://browserscan.net/",
  ];

  for (const site of testSites) {
    console.log(`Testing: ${site}`);
    await page.goto(site);

    // Wait for analysis
    await new Promise((r) => setTimeout(r, 5000));

    // Take screenshot
    const screenshot = await browser.getCDP().send("Page.captureScreenshot");
    // Save and analyze...
  }

  await browser.close();
}

testAgainstDetectors().catch(console.error);
```

### Phase 5: Playwright Patching (Advanced)

#### Step 1: Set Up Patch System

```typescript
// patches/apply-patches.ts
import { Project, SyntaxKind } from "ts-morph";

const project = new Project();

// Add Playwright source files
const frameFile = project.addSourceFileAtPath(
  "node_modules/playwright-core/lib/client/frame.js",
);

// Patch evaluate method to add isolatedContext parameter
const frameClass = frameFile.getClass("Frame");
const evaluateMethod = frameClass.getMethod("evaluate");

// Add parameter
evaluateMethod.insertParameter(2, {
  name: "isolatedContext",
  type: "boolean",
  initializer: "true",
});

// Modify method body to use parameter
// ... (similar to Patchright's approach)

// Save changes
await project.save();
```

---

## 9. Advanced Topics

### Topic 1: TLS Fingerprinting

```typescript
// Use real Chrome to match TLS fingerprint
const browser = await chromium.launchPersistentContext("./data", {
  channel: "chrome", // Must use real Chrome
  proxy: {
    server: "http://proxy:8080", // Use residential proxies
  },
});
```

### Topic 2: Request Timing Analysis

```typescript
// Add human-like delays
class HumanBehavior {
  static async randomDelay(min = 100, max = 500): Promise<void> {
    const delay = Math.random() * (max - min) + min;
    await new Promise((r) => setTimeout(r, delay));
  }

  static async humanClick(page: Page, selector: string): Promise<void> {
    // Move mouse to element
    await this.randomDelay(200, 800);

    // Hover
    await this.randomDelay(100, 300);

    // Click
    await page.click(selector);

    // Post-click delay
    await this.randomDelay(300, 1000);
  }
}
```

### Topic 3: Session Persistence

```typescript
// Use persistent context to maintain cookies and session
const context = await chromium.launchPersistentContext("./user-profile", {
  channel: "chrome",
  locale: "en-US",
  timezoneId: "America/New_York",
  geolocation: { latitude: 40.7128, longitude: -74.006 },
  permissions: ["geolocation"],
});

// All cookies, localStorage, indexedDB persist across runs
```

---

## 10. Resources & Further Learning

### Official Documentation

- [Chrome DevTools Protocol Docs](https://chromedevtools.github.io/devtools-protocol/)
- [Playwright Documentation](https://playwright.dev/)
- [Patchright GitHub](https://github.com/Kaliiiiiiiiii-Vinyzu/patchright)

### Detection Testing Sites

1. **Sannysoft**: https://bot.sannysoft.com/
2. **Incolumitas**: https://bot.incolumitas.com/
3. **Pixelscan**: https://pixelscan.net/
4. **Browserscan**: https://browserscan.net/
5. **Brotector**: https://kaliiiiiiiiii.github.io/brotector/

### Tools & Libraries

- **ts-morph**: AST manipulation for patching
- **chrome-launcher**: Launch Chrome programmatically
- **puppeteer-extra**: Plugin system for Puppeteer
- **playwright-extra**: Plugin system for Playwright

### Research Papers & Articles

1. "Fp-Scanner: The Privacy Implications of Browser Fingerprint Inconsistencies"
2. "Browser Fingerprinting via OS and Hardware Level Features"
3. "Everything You Wanted to Know About Web Tracking (But Were Afraid to Ask)"

### Communities

- **Discord**: Patchright community
- **Reddit**: r/webscraping, r/automation
- **GitHub**: Search for "stealth", "undetected", "anti-detection"

---

## 🎯 Next Steps for Your Implementation

1. **Start Simple**: Build the basic CDP wrapper and browser launcher
2. **Add Stealth**: Implement navigator overrides and basic anti-detection
3. **Test Constantly**: Use detection sites to validate your approach
4. **Iterate**: Add more sophisticated techniques based on failures
5. **Study Patchright**: Read their patch files to understand advanced techniques
6. **Contribute**: Share your findings and improvements with the community

---

## 🔑 Key Takeaways

1. **Runtime.enable is the Enemy**: Avoid it at all costs
2. **Use Real Chrome**: Better fingerprint than Chromium
3. **Command Flags Matter**: Remove automation indicators
4. **Act Human**: Add delays, randomness, and natural behavior
5. **Test, Test, Test**: Validate against real anti-bot systems
6. **Stay Updated**: Detection methods evolve constantly

---

**Good luck building your undetectable automation tool! Remember: the goal is education and understanding, not malicious use.** 🚀
