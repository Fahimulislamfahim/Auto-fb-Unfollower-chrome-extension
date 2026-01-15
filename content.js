// Facebook Auto Unfollower - Batch Mode (Customizable)

let currentState = {
    isRunning: false,
    mode: 'IDLE', // IDLE, SCANNING, WAITING_CONFIRM, EXECUTING
    sessionId: 0,
    queue: [],
    stats: { scanned: 0, unfollowed: 0 }
};

let CONFIG = {
    batchSize: 50, // Default, updated dynamically
    actionDelay: { min: 50, max: 150 },
    menuDelay: { min: 250, max: 500 },
    dotsSelectors: [
        'div[aria-label*="Action"]',
        'div[aria-label*="Option"]',
        'div[aria-label="Menu"]',
        'div[role="button"] i'
    ],
    menuItemText: "Unfollow"
};

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    switch (msg.action) {
        case 'START_SCAN':
            if (currentState.mode === 'IDLE') {
                // UPDATE BATCH SIZE
                if (msg.batchSize) {
                    CONFIG.batchSize = parseInt(msg.batchSize);
                    log(`Batch size set to: ${CONFIG.batchSize}`);
                }

                currentState.mode = 'SCANNING';
                currentState.sessionId = Date.now();
                currentState.queue = [];
                currentState.stats = { scanned: 0, unfollowed: 0 };
                currentState.isRunning = true;
                runScanLoop(currentState.sessionId);
                sendResponse({ status: 'SCANNING_STARTED' });
            } else {
                sendResponse({ status: 'BUSY' });
            }
            break;

        case 'CONFIRM_BATCH':
            if (currentState.mode === 'WAITING_CONFIRM') {
                currentState.mode = 'EXECUTING';
                runBatchExecution(currentState.sessionId);
                sendResponse({ status: 'EXECUTION_STARTED' });
            }
            break;

        case 'STOP':
            stopProcess();
            sendResponse({ status: 'STOPPED' });
            break;

        case 'GET_STATUS':
            sendResponse({
                status: currentState.mode,
                stats: currentState.stats,
                queueSize: currentState.queue.length
            });
            break;
    }
});

function stopProcess() {
    currentState.isRunning = false;
    currentState.mode = 'IDLE';
    currentState.sessionId = 0;
    updateUI();
}

function updateUI() {
    chrome.runtime.sendMessage({
        type: 'UPDATE_STATE',
        mode: currentState.mode,
        stats: currentState.stats,
        queueSize: currentState.queue.length
    }).catch(() => { });
}

function log(text) {
    console.log(`[Auto Unfollower] ${text}`);
    chrome.runtime.sendMessage({ type: 'LOG', message: text }).catch(() => { });
}

// --- PHASE 1: SCANNING ---
async function runScanLoop(sessionId) {
    log('Scanning started...');
    document.body.style.border = "4px solid #fbbf24";

    while (currentState.mode === 'SCANNING' && currentState.sessionId === sessionId) {

        if (currentState.queue.length >= CONFIG.batchSize) {
            log(`Batch target reached (${CONFIG.batchSize}). STOPPING scan.`);
            currentState.mode = 'WAITING_CONFIRM';
            updateUI();
            break;
        }

        let foundNew = false;
        const allButtons = document.querySelectorAll('div[role="button"]');

        for (const btn of allButtons) {
            if (currentState.queue.length >= CONFIG.batchSize) break;
            if (btn.dataset.aufProcessed) continue;

            const label = (btn.ariaLabel || "").toLowerCase();
            const isDots = label.includes('action') || label.includes('option') || (label.includes('more') && !label.includes('view'));

            if (!isDots) continue;

            const card = findCardContainer(btn);
            if (card && card.dataset.aufCardProcessed) {
                btn.dataset.aufProcessed = 'skipped';
                continue;
            }

            btn.dataset.aufProcessed = 'queued';
            if (card) card.dataset.aufCardProcessed = 'true';

            currentState.queue.push(btn);

            if (card) {
                card.style.border = "3px solid #fbbf24";
                card.style.transition = "border 0.2s";
            } else {
                btn.style.border = "3px solid #fbbf24";
            }

            currentState.stats.scanned++;
            foundNew = true;
            updateUI();
        }

        if (currentState.queue.length >= CONFIG.batchSize) {
            currentState.mode = 'WAITING_CONFIRM';
            updateUI();
            break;
        }

        if (currentState.queue.length < CONFIG.batchSize) {
            if (!foundNew) {
                log(`Scanning... (${currentState.queue.length} / ${CONFIG.batchSize})`);
            }
            window.scrollBy(0, 1000);
            await randomDelay(800, 1200);
        }
    }
}

function findCardContainer(btn) {
    let card = btn.closest('div[role="listitem"]');
    if (!card) {
        let parent = btn.parentElement;
        for (let i = 0; i < 6; i++) {
            if (!parent) break;
            if (parent.tagName === 'DIV' && parent.clientWidth > 300) {
                card = parent;
                break;
            }
            parent = parent.parentElement;
        }
    }
    return card;
}

// --- PHASE 2: EXECUTION ---
async function runBatchExecution(sessionId) {
    log(`Executing Unfollow on ${currentState.queue.length} items...`);
    document.body.style.border = "4px solid #ef4444";

    for (let i = 0; i < currentState.queue.length; i++) {
        if (currentState.mode !== 'EXECUTING' || currentState.sessionId !== sessionId) break;

        const btn = currentState.queue[i];
        const card = findCardContainer(btn);

        btn.scrollIntoView({ block: 'center', behavior: 'smooth' });

        if (card) card.style.border = "3px solid #ef4444";
        else btn.style.border = "3px solid #ef4444";

        try {
            btn.click();
            await randomDelay(CONFIG.actionDelay.min, CONFIG.actionDelay.max);

            const menu = await findMenuWithText(CONFIG.menuItemText);

            if (menu) {
                log(`Unfollowing ${i + 1}/${currentState.queue.length}`);
                menu.click();

                currentState.stats.unfollowed++;
                await randomDelay(CONFIG.menuDelay.min, CONFIG.menuDelay.max);

                if (card) card.style.border = "3px solid #22c55e";
                else btn.style.border = "3px solid #22c55e";
            } else {
                log(`Skipped ${i + 1} (No Option)`);
                document.body.click();
                await randomDelay(200, 500);

                if (card) card.style.border = "3px solid #9ca3af";
                else btn.style.border = "3px solid #9ca3af";
            }
        } catch (e) {
            log(`Error idx ${i}: ${e.message}`);
        }

        updateUI();
    }

    log('Batch completed.');
    stopProcess();
}

function findMenuWithText(text) {
    return new Promise(resolve => {
        let attempts = 0;
        const check = () => {
            const xpath = `//span[contains(text(), '${text}')] | //div[contains(text(), '${text}')]`;
            const result = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
            const node = result.singleNodeValue;

            if (node && node.offsetParent !== null) {
                let clickable = node;
                while (clickable && clickable.getAttribute('role') !== 'menuitem' && clickable.tagName !== 'A' && clickable !== document.body) {
                    clickable = clickable.parentElement;
                }
                resolve(clickable === document.body ? node : clickable);
            } else {
                attempts++;
                if (attempts < 10) setTimeout(check, 100);
                else resolve(null);
            }
        };
        check();
    });
}

function randomDelay(min, max) {
    return new Promise(r => setTimeout(r, Math.floor(Math.random() * (max - min + 1)) + min));
}
