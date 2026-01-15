document.addEventListener('DOMContentLoaded', () => {
    const els = {
        scanBtn: document.getElementById('scanBtn'),
        confirmBtn: document.getElementById('confirmBtn'),
        stopBtn: document.getElementById('stopBtn'),
        queueCount: document.getElementById('queueCount'),
        unfollowedCount: document.getElementById('unfollowedCount'),
        status: document.getElementById('statusBadge'),
        logs: document.getElementById('logsArea'),
        batchInput: document.getElementById('batchSizeInput'),
        inputGroup: document.getElementById('inputGroup')
    };

    function updateUI(mode, stats, queueSize) {
        if (stats) els.unfollowedCount.innerText = stats.unfollowed;
        if (queueSize !== undefined) els.queueCount.innerText = queueSize;

        switch (mode) {
            case 'IDLE':
                els.scanBtn.style.display = 'block';
                els.scanBtn.disabled = false;
                els.confirmBtn.style.display = 'none';
                els.stopBtn.disabled = true;
                els.status.innerText = 'Idle';
                els.batchInput.disabled = false;
                els.inputGroup.style.opacity = '1';
                break;
            case 'SCANNING':
                els.scanBtn.innerText = 'Scanning...';
                els.scanBtn.disabled = true;
                els.confirmBtn.style.display = 'none';
                els.stopBtn.disabled = false;
                els.status.innerText = 'Scanning';
                els.batchInput.disabled = true;
                els.inputGroup.style.opacity = '0.5';
                break;
            case 'WAITING_CONFIRM':
                els.scanBtn.style.display = 'none';
                els.confirmBtn.style.display = 'block';
                els.confirmBtn.innerText = `Unfollow ${queueSize} Selected`;
                els.stopBtn.disabled = false;
                els.status.innerText = 'Confirm';
                els.batchInput.disabled = true;
                break;
            case 'EXECUTING':
                els.scanBtn.style.display = 'none';
                els.confirmBtn.disabled = true;
                els.confirmBtn.innerText = 'Unfollowing...';
                els.stopBtn.disabled = false;
                els.status.innerText = 'Running';
                els.batchInput.disabled = true;
                break;
        }
    }

    function addLog(msg) {
        const div = document.createElement('div');
        div.className = 'log-item';
        div.innerText = `> ${msg}`;
        els.logs.appendChild(div);
        els.logs.scrollTop = els.logs.scrollHeight;
    }

    // Messaging
    async function send(action, data = {}) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab) return;
        chrome.tabs.sendMessage(tab.id, { action, ...data }, (res) => {
            if (chrome.runtime.lastError) { /* ignore */ }
        });
    }

    // Listeners
    els.scanBtn.addEventListener('click', () => {
        const count = parseInt(els.batchInput.value) || 50;
        send('START_SCAN', { batchSize: count });
    });

    els.confirmBtn.addEventListener('click', () => send('CONFIRM_BATCH'));
    els.stopBtn.addEventListener('click', () => send('STOP'));

    // Status Loop
    setInterval(() => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]) {
                chrome.tabs.sendMessage(tabs[0].id, { action: 'GET_STATUS' }, (res) => {
                    if (res && res.status) {
                        updateUI(res.status, res.stats, res.queueSize);
                    } else if (chrome.runtime.lastError) {
                        updateUI('IDLE', null, 0);
                    }
                });
            }
        });
    }, 1000);

    // Log Listener
    chrome.runtime.onMessage.addListener((msg) => {
        if (msg.type === 'LOG') addLog(msg.message);
        if (msg.type === 'UPDATE_STATE') {
            updateUI(msg.mode, msg.stats, msg.queueSize);
        }
    });
});
