# 🎯 Step-by-Step Plan: Building an Undetectable Browser Automation Tool

> **How to use this plan**: Work through each step sequentially. Check off items as you complete them. Don't rush ahead - each step builds on the previous one. Take time to understand each concept before moving forward.

---

## 📖 Learning Philosophy

This plan is designed to teach you browser automation through **progressive implementation**. You'll:

- Learn one concept at a time
- Build small, testable components
- Understand WHY things work, not just HOW
- Test your understanding at each step
- Build confidence through incremental success

---

## Phase 1: Foundation & Understanding 🏗️

### 1.1 Understanding the Basics

- [ ] **Read about Browser Architecture**
  - Understand the relationship between browser processes, rendering engine, and JavaScript engine
  - Learn how browsers communicate with external tools
  - **Key concept**: Browsers expose a debugging interface that automation tools use
  - **Resource**: Read [educational_plan.md Section 2](#) for architecture overview

- [ ] **Understand What Chrome DevTools Protocol (CDP) Is**
  - CDP is a protocol that allows external tools to communicate with Chromium-based browsers
  - It uses JSON-RPC over WebSocket
  - Every action you do (clicks, navigation, evaluation) translates to CDP commands
  - **Exercise**: Open Chrome DevTools, go to chrome://inspect, and explore the protocol

- [ ] **Learn About Detection Mechanisms**
  - Understand what `navigator.webdriver` is and why it matters
  - Learn about browser fingerprinting (canvas, WebGL, fonts, plugins)
  - Research what `Runtime.enable` does and why it's detectable
  - **Key insight**: Most automation tools are detected not by behavior, but by browser properties they modify
  - **Resource**: Read [educational_plan.md Section 4](#) on detection vectors

- [ ] **Study How Patchright Differs from Playwright**
  - Compare a simple Playwright script vs Patchright
  - Understand the "drop-in replacement" concept
  - Read the Patchright README to understand their approach
  - **Key difference**: Patchright patches Playwright to avoid detection leaks

### 1.2 Environment Setup

- [ ] **Set Up Your Development Environment**
  - Ensure Node.js v18+ and npm are installed
  - Install TypeScript globally: `npm install -g typescript`
  - Install a code editor (VS Code recommended)
  - **Verify**: Run `node --version`, `npm --version`, `tsc --version`

- [ ] **Create Project Structure**

  ```bash
  cd /Users/harsh/codes/karma/browser_automation
  ```

  - Create the following directories:
    - `src/` - Main source code
    - `src/core/` - Core CDP and browser code
    - `src/stealth/` - Anti-detection mechanisms
    - `src/utils/` - Helper utilities
    - `examples/` - Test scripts
    - `tests/` - Automated tests
  - **Verify**: Run `tree` or `ls -R` to see your structure

- [ ] **Initialize TypeScript Project**
  - Already have `tsconfig.json` - review and understand each option
  - Ensure `"esModuleInterop": true` and `"strict": true` are set
  - Add `"outDir": "./dist"` for compiled output
  - **Exercise**: Understand what each tsconfig option does

- [ ] **Install Base Dependencies**
  - Install WebSocket library: `npm install ws @types/ws`
  - Install testing framework: `npm install -D vitest`
  - DO NOT install Playwright yet - we'll build our own first!
  - **Verify**: Check `package.json` for new dependencies

### 1.3 Understanding CDP Hands-On

- [ ] **Launch Chrome with Remote Debugging**
  - Learn the `--remote-debugging-port` flag
  - Manually launch Chrome with debugging enabled:
    ```bash
    /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222 --user-data-dir=/tmp/chrome-debug
    ```
  - Visit `http://localhost:9222/json` to see available targets
  - **Understanding**: You're opening a WebSocket endpoint that tools can connect to

- [ ] **Manually Connect to CDP**
  - Open the WebSocket URL from previous step in a WebSocket client
  - Send a simple CDP command manually:
    ```json
    {
      "id": 1,
      "method": "Page.navigate",
      "params": { "url": "https://example.com" }
    }
    ```
  - Observe the browser navigate
  - **Key insight**: This is what automation tools do under the hood!

- [ ] **Explore CDP Commands**
  - Use the [CDP Viewer](https://chromedevtools.github.io/devtools-protocol/) to browse available commands
  - Try these commands manually:
    - `Page.navigate` - Navigate to URL
    - `Page.captureScreenshot` - Take screenshot
    - `Runtime.evaluate` - Execute JavaScript
  - **Exercise**: Take a screenshot of example.com using only CDP commands

---

## Phase 2: Building Core CDP Client 🔧

### 2.1 Create CDP WebSocket Client

- [ ] **Understand the CDP Communication Pattern**
  - CDP uses request-response pattern (like HTTP)
  - Each request has an `id` that matches the response
  - Events are sent without `id` (browser pushes events to you)
  - **Draw**: Sketch out the communication flow on paper

- [ ] **Create Basic CDP Client Class**
  - Create `src/core/cdp.ts`
  - Implement a class that:
    - Connects to a WebSocket endpoint
    - Sends commands with unique IDs
    - Receives and routes responses
    - Handles events
  - **Don't implement yet** - just design the interface
  - **Exercise**: Write the class signature and method signatures (no implementation)

- [ ] **Implement Connection Logic**
  - Add WebSocket connection in constructor or `connect()` method
  - Handle `open`, `error`, and `message` events
  - Parse JSON messages received from browser
  - **Test**: Connect to your manually launched Chrome instance

- [ ] **Implement Command Sending**
  - Create a `send(method, params)` method
  - Generate unique IDs (use incrementing counter)
  - Store callbacks in a Map for response handling
  - Return a Promise that resolves with the response
  - **Test**: Send `Page.navigate` command and verify it works

- [ ] **Implement Event Handling**
  - Add an `on(event, handler)` method for event subscriptions
  - Distinguish between responses and events in message handler
  - Route events to registered handlers
  - **Test**: Listen to `Page.loadEventFired` events

- [ ] **Add Error Handling**
  - Handle WebSocket connection errors
  - Handle CDP errors (when `error` field is in response)
  - Add timeout handling for commands that don't respond
  - **Test**: Try to connect to invalid port, send invalid command

- [ ] **Test Your CDP Client**
  - Create `examples/test-cdp.ts`
  - Connect to Chrome
  - Navigate to a website
  - Take a screenshot
  - Execute JavaScript
  - **Success criteria**: All operations work without using any high-level library

### 2.2 Create Browser Launcher

- [ ] **Understand Browser Launch Arguments**
  - Research Chrome command-line flags
  - Understand what each anti-detection flag does:
    - `--disable-blink-features=AutomationControlled`
    - `--enable-automation` (we'll REMOVE this)
    - `--headless=new`
  - **Resource**: Read [educational_plan.md Section 5](#) on anti-detection flags

- [ ] **Create Browser Class**
  - Create `src/core/browser.ts`
  - Design a class that:
    - Spawns Chrome process with correct flags
    - Waits for debugger endpoint
    - Creates CDP client
    - Manages browser lifecycle
  - **Exercise**: Write the class interface first

- [ ] **Implement Process Spawning**
  - Use Node.js `child_process.spawn()` to launch Chrome
  - Find Chrome executable path for your OS (macOS, Windows, Linux)
  - Pass remote debugging port to Chrome
  - **Test**: Launch Chrome programmatically and verify it opens

- [ ] **Implement Endpoint Discovery**
  - After launching, Chrome exposes `http://localhost:9222/json/version`
  - Fetch this endpoint to get WebSocket URL
  - Handle timing (Chrome needs time to start)
  - **Tip**: Poll the endpoint until it's available or use stderr output

- [ ] **Connect CDP Client**
  - Create CDP client instance with discovered WebSocket URL
  - Store it as class property
  - Implement `getCDP()` method to access it
  - **Test**: Launch browser and verify CDP connection

- [ ] **Implement Browser Closure**
  - Close CDP connection gracefully
  - Kill Chrome process
  - Clean up temporary files
  - **Test**: Ensure no zombie processes remain

- [ ] **Add Configuration Options**
  - Support headless vs headed mode
  - Support custom user data directory
  - Support Chrome vs Chromium channel
  - **Exercise**: Make options type-safe with TypeScript interfaces

### 2.3 Create Page Interactions

- [ ] **Understand Execution Contexts**
  - Learn about main world vs isolated world in browsers
  - Understand how Playwright uses `Runtime.enable` (and why we won't)
  - Research `Page.createIsolatedWorld` as alternative
  - **Key concept**: Isolated worlds let you execute JS without Runtime.enable
  - **Resource**: Read Chrome DevTools Protocol docs on execution contexts

- [ ] **Create Page Class**
  - Create `src/core/page.ts`
  - Design interface for common operations:
    - `goto(url)` - Navigate
    - `evaluate(fn)` - Execute JavaScript
    - `click(selector)` - Click element
    - `type(selector, text)` - Type text
  - **Exercise**: Design the API you want to use

- [ ] **Implement Navigation**
  - Use `Page.navigate` CDP command
  - Wait for `Page.loadEventFired` event
  - Handle navigation errors (timeout, network errors)
  - **Test**: Navigate to various websites

- [ ] **Implement JavaScript Evaluation (Without Runtime.enable)**
  - Create isolated world with `Page.createIsolatedWorld`
  - Use `Runtime.evaluate` with specific `contextId` (not global)
  - This is the SECRET to avoiding detection!
  - **Test**: Evaluate `document.title` and verify it works

- [ ] **Implement Element Clicking**
  - Find element using `Runtime.evaluate` (query selector in isolated world)
  - Get bounding box with `DOM.getBoxModel`
  - Dispatch mouse events with `Input.dispatchMouseEvent`
  - **Challenge**: Click a button and verify action occurred

- [ ] **Implement Typing**
  - Focus element first (click it)
  - Send character events with `Input.dispatchKeyEvent`
  - Add random delays between keystrokes (100-200ms)
  - **Test**: Fill a form field with text

- [ ] **Add Waiting Mechanisms**
  - Implement `waitForSelector` with polling
  - Implement `waitForNavigation` with event listening
  - Add configurable timeouts
  - **Test**: Wait for dynamic content to load

- [ ] **Test Complete Page Workflow**
  - Create `examples/test-page.ts`
  - Navigate to a test website
  - Click buttons, fill forms, read content
  - **Success criteria**: Complete a simple workflow without any high-level library

---

## Phase 3: Anti-Detection Fundamentals 🛡️

### 3.1 Understanding Detection

- [ ] **Test Current Implementation Against Detectors**
  - Visit https://bot.sannysoft.com with your tool
  - Take screenshot and review detection points
  - List all failed checks
  - **Understanding**: See what still needs fixing

- [ ] **Analyze Each Detection Point**
  - For each failed check, understand WHY it fails
  - Research the browser property being checked
  - Determine if it's fixable with scripts or needs browser patches
  - **Exercise**: Create a document listing each issue and potential fix

### 3.2 Script-Based Anti-Detection

- [ ] **Create Stealth Scripts Module**
  - Create `src/stealth/index.ts`
  - Design a system to inject stealth scripts before page loads
  - Use `Page.addScriptToEvaluateOnNewDocument`
  - **Understanding**: These scripts run BEFORE any page JavaScript

- [ ] **Fix navigator.webdriver**
  - Create script to override `navigator.webdriver`
  - Use `Object.defineProperty` to make it return `undefined`
  - Make the property descriptor match real browsers
  - **Test**: Check if `navigator.webdriver` is hidden

- [ ] **Fix navigator.plugins**
  - Real browsers have plugins, headless doesn't
  - Create fake plugins array
  - Make it non-empty and realistic
  - **Test**: Check `navigator.plugins.length > 0`

- [ ] **Fix navigator.languages**
  - Set realistic language array `['en-US', 'en']`
  - Match it to your user agent
  - **Test**: Verify language detection passes

- [ ] **Fix window.chrome**
  - Headless Chrome lacks `window.chrome` object
  - Create a basic chrome object with runtime property
  - **Note**: This only works well with real Chrome, not Chromium
  - **Test**: Check if `window.chrome` exists

- [ ] **Fix Permissions API**
  - Override `navigator.permissions.query`
  - Handle notification permission correctly
  - **Test**: Verify permissions check passes

- [ ] **Inject All Stealth Scripts**
  - Combine all fixes into one injection
  - Inject before browser navigates
  - **Test**: Visit bot.sannysoft.com and compare results

### 3.3 Canvas Fingerprinting Protection

- [ ] **Understand Canvas Fingerprinting**
  - Research how websites use canvas to fingerprint
  - Understand `toDataURL` and `getImageData` methods
  - **Key insight**: Same hardware = same canvas fingerprint = tracking
  - **Exercise**: Test your browser's canvas fingerprint

- [ ] **Implement Canvas Noise Injection**
  - Create `src/stealth/canvas.ts`
  - Override `HTMLCanvasElement.prototype.toDataURL`
  - Add subtle random noise to canvas data
  - Keep noise consistent per session (not random every time)
  - **Test**: Verify canvas fingerprint changes between sessions

### 3.4 WebGL Fingerprinting Protection

- [ ] **Understand WebGL Fingerprinting**
  - Research `getParameter` with `UNMASKED_VENDOR_WEBGL`
  - Understand how GPU info leaks identity
  - **Exercise**: Check your WebGL fingerprint

- [ ] **Implement WebGL Spoofing**
  - Create `src/stealth/webgl.ts`
  - Override `WebGLRenderingContext.prototype.getParameter`
  - Return generic vendor/renderer strings
  - **Test**: Verify WebGL info is spoofed

---

## Phase 4: Advanced Anti-Detection 🔬

### 4.1 Using Real Chrome

- [ ] **Download Google Chrome**
  - Install official Chrome (not Chromium)
  - Find Chrome executable path on your system
  - **Why**: Real Chrome has better fingerprint than Chromium

- [ ] **Update Browser Class for Chrome**
  - Add `channel` option (`'chrome'` or `'chromium'`)
  - Use different executable paths based on channel
  - **Test**: Launch real Chrome with your tool

- [ ] **Use Persistent Context**
  - Create a dedicated user data directory
  - Launch Chrome with `--user-data-dir=/path/to/profile`
  - Benefits: cookies persist, login sessions maintained
  - **Test**: Login to a site, close browser, relaunch - still logged in

### 4.2 Human-Like Behavior

- [ ] **Create Behavior Utilities**
  - Create `src/utils/human.ts`
  - Implement random delay generator
  - Implement mouse movement with bezier curves
  - **Understanding**: Bots move in straight lines, humans don't

- [ ] **Add Typing Delays**
  - Modify `type()` method to use random delays
  - Vary delay based on key (longer for capital letters)
  - Occasionally make "mistakes" (typo + backspace)
  - **Test**: Type in a field and observe timing

- [ ] **Add Mouse Movement**
  - Before clicking, move mouse to element gradually
  - Add slight random offset to final position
  - **Test**: Watch mouse movement - does it look human?

- [ ] **Add Scroll Behavior**
  - Implement smooth scrolling
  - Scroll in chunks, not all at once
  - Add random pauses while scrolling
  - **Test**: Scroll a long page naturally

### 4.3 Request Interception

- [ ] **Understand Request Interception**
  - Learn about `Fetch.enable` and `Fetch.requestPaused`
  - Understand why modifying requests can help/hurt
  - **Key insight**: Don't add suspicious headers

- [ ] **Implement Request Interception**
  - Add route handling to Page class
  - Allow modifying headers, blocking requests
  - **Warning**: Keep default Chrome headers, don't modify user-agent here

- [ ] **Block Tracking Scripts (Optional)**
  - Intercept known tracking domains
  - Block or fake responses
  - **Test**: Visit a site with analytics, verify they're blocked

---

## Phase 5: Testing Against Real Anti-Bot Systems 🎯

### 5.1 Testing Infrastructure

- [ ] **Create Test Suite**
  - Create `tests/detection-tests.ts`
  - List of test URLs (sannysoft, incolumitas, pixelscan, etc.)
  - Automated screenshot capture
  - **Goal**: Measure stealth effectiveness

- [ ] **Test Against Basic Detectors**
  - Run against https://bot.sannysoft.com
  - Run against https://bot.incolumitas.com
  - Compare screenshots: before and after your patches
  - **Success metric**: Green checks on most/all tests

### 5.2 Testing Against Cloudflare

- [ ] **Understand Cloudflare Detection**
  - Cloudflare uses TLS fingerprinting + JavaScript challenges
  - Research how Cloudflare bot detection works
  - **Key**: Using real Chrome with no header modifications helps

- [ ] **Test Against Cloudflare Protected Site**
  - Find a Cloudflare-protected website
  - Attempt to access with your tool
  - **Expected**: May get challenge page
  - **Goal**: Pass or at least get to challenge (not instant block)

### 5.3 Iteration and Improvement

- [ ] **Document Failures**
  - For each failed detection test, document:
    - What was detected
    - Why it was detected
    - Potential fix
  - **Exercise**: Create failure analysis document

- [ ] **Research Advanced Techniques**
  - Study Patchright's patch files in detail
  - Look for techniques you haven't implemented
  - **Resource**: Read `patchright_nodejs_patch.js` line by line

- [ ] **Implement Advanced Patches**
  - Add any missing stealth techniques
  - Test iteratively
  - **Goal**: Maximum stealth with your implementation

---

## Phase 6: Understanding Patchright's Magic 🎭

### 6.1 Analyzing Patchright Patches

- [ ] **Study Runtime.enable Bypass**
  - Read Patchright's approach to isolated contexts
  - Understand the `isolatedContext` parameter they add
  - Compare to your implementation
  - **Exercise**: Document differences between your approach and theirs

- [ ] **Study Init Script Injection**
  - Analyze their route-based injection
  - Understand `patchright-init-script-inject.internal`
  - **Understanding**: They inject via request interception, not just CDP commands

- [ ] **Study Source URL Removal**
  - Find where they modify `addSourceUrlToScript`
  - Understand why source URLs are detectable
  - **Test**: Check if your scripts have source URLs

### 6.2 Advanced Patchright Techniques

- [ ] **Study Closed Shadow Root Access**
  - Research how Patchright pierces closed shadow roots
  - Understand the DOM traversal patches
  - **Advanced**: This requires patching Playwright itself

- [ ] **Study ts-morph Usage**
  - Patchright uses ts-morph to modify Playwright source code
  - Read their patch application script
  - Understand AST manipulation
  - **Exercise**: Modify a simple TypeScript file with ts-morph

### 6.3 Playwright Patching (Advanced)

- [ ] **Set Up Playwright Patching**
  - Install ts-morph: `npm install -D ts-morph`
  - Clone or npm install Playwright source
  - Prepare to modify source files
  - **Warning**: This is advanced - ensure you understand previous steps

- [ ] **Patch Playwright evaluate Methods**
  - Add `isolatedContext` parameter to Playwright's evaluate
  - Modify to use your isolated context approach
  - Similar to Patchright's patches
  - **Test**: Verify patched Playwright works

- [ ] **Patch Playwright Command Flags**
  - Modify default launch arguments
  - Remove `--enable-automation`
  - Add `--disable-blink-features=AutomationControlled`
  - **Test**: Check navigator.webdriver with patched version

---

## Phase 7: Production Readiness 🚀

### 7.1 Error Handling and Stability

- [ ] **Add Comprehensive Error Handling**
  - Handle network errors gracefully
  - Handle browser crashes
  - Add retry logic for transient failures
  - **Test**: Pull network cable during operation

- [ ] **Add Logging**
  - Implement structured logging
  - Log all CDP commands (debug mode)
  - Log errors with context
  - **Tool**: Consider using `winston` or `pino`

- [ ] **Add Timeouts**
  - Ensure all operations have timeouts
  - Prevent hanging on infinite waits
  - **Test**: Navigate to unreachable URL

### 7.2 Documentation

- [ ] **Write API Documentation**
  - Document all public methods
  - Add JSDoc comments
  - Generate documentation with TypeDoc
  - **Goal**: Others can use your library

- [ ] **Create Usage Examples**
  - Basic navigation example
  - Form filling example
  - Scraping example
  - Anti-detection demo
  - **Location**: `examples/` directory

- [ ] **Write Technical Deep Dive**
  - Document your learnings
  - Explain design decisions
  - Share insights about detection
  - **Goal**: Help others learn like you did

### 7.3 Performance Optimization

- [ ] **Measure Performance**
  - Time common operations
  - Compare to Playwright/Puppeteer
  - Identify bottlenecks
  - **Tool**: Use Chrome DevTools Performance

- [ ] **Optimize CDP Communication**
  - Batch commands where possible
  - Reduce unnecessary round trips
  - **Test**: Run performance benchmarks

### 7.4 Security Considerations

- [ ] **Review Security Implications**
  - Ensure no credential leaks
  - Secure user data directory
  - Handle sensitive data properly
  - **Resource**: OWASP guidelines

---

## Phase 8: Continuous Learning 📚

### 8.1 Stay Updated

- [ ] **Follow Anti-Bot Developments**
  - Subscribe to Patchright updates
  - Monitor anti-bot system changes
  - **Communities**: Reddit r/webscraping, Discord servers

- [ ] **Test Regularly**
  - Run detection tests monthly
  - Update patches as needed
  - **Reality**: Detection methods evolve constantly

### 8.2 Contribute Back

- [ ] **Share Your Learnings**
  - Write blog posts
  - Create tutorials
  - Help others in communities
  - **Remember**: Education is the goal

- [ ] **Consider Open Sourcing**
  - Share your implementation (if appropriate)
  - Contribute to Patchright
  - Help improve the ecosystem
  - **Ethics**: Ensure responsible use

---

## 🎓 Completion Criteria

You've successfully completed this plan when you can:

✅ Explain how browser automation works at a fundamental level  
✅ Implement CDP communication from scratch  
✅ Launch and control Chrome programmatically  
✅ Execute JavaScript without Runtime.enable  
✅ Implement basic anti-detection techniques  
✅ Pass most bot detection tests  
✅ Understand why Patchright is effective  
✅ Make informed decisions about stealth techniques

---

## 📝 Notes and Observations

Use this space to track your learnings, challenges, and insights:

```
Date: ________
Current Step: ________
Challenges faced:


Solutions found:


Key insights:


Questions for further research:


```

---

## 🆘 When You Get Stuck

1. **Re-read the educational_plan.md** - Theory section might clarify
2. **Check Chrome DevTools Protocol docs** - Official reference
3. **Study Patchright source code** - See how they solved it
4. **Test with manual CDP commands** - Understand at protocol level
5. **Ask for help** - Come back with specific questions

---

**Remember**: This is a learning journey. Take your time, understand each concept deeply, and don't rush to the end. The goal is mastery, not just completion! 🚀
