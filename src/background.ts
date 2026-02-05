console.log('[Fableforce Background] Background script loaded');

const sendToggleWithScreenshot = async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tabs.length || !tabs[0].id) return;

  const tabId = tabs[0].id;
  const windowId = tabs[0].windowId;

  let screenshot: string | null = null;
  try {
    screenshot = await chrome.tabs.captureVisibleTab(windowId!, { format: 'png' });
  } catch (err) {
    console.log('[Fableforce Background] Could not capture on toggle:', (err as Error).message);
  }

  try {
    await chrome.tabs.sendMessage(tabId, {
      type: 'FF_TOOL_TOGGLE',
      screenshot,
    });
  } catch {
    // Content script not available on this tab
  }
};

chrome.action.onClicked.addListener(() => {
  void sendToggleWithScreenshot();
});

chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-overlay') {
    void sendToggleWithScreenshot();
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'DOWNLOAD_IMAGE') {
    chrome.downloads.download({
      url: message.dataUrl,
      filename: message.filename,
      saveAs: false,
    }).then((downloadId) => {
      sendResponse({ success: true, downloadId });
    }).catch((err) => {
      sendResponse({ error: (err as Error).message });
    });
    return true;
  }

  if (message.type === 'CAPTURE_VISIBLE_TAB') {
    const windowId = sender?.tab?.windowId;

    chrome.tabs.captureVisibleTab(windowId!, { format: 'png' })
      .then((dataUrl) => sendResponse({ success: true, dataUrl }))
      .catch((err) => sendResponse({ error: (err as Error).message }));

    return true;
  }

  if (message.type === 'CHECK_LINKS_STATUS') {
    const hrefs: string[] = message.hrefs || [];
    const results: Record<string, number> = {};
    const CONCURRENCY = 6;

    const checkLink = async (href: string) => {
      try {
        const resp = await fetch(href, {
          method: 'HEAD',
          redirect: 'follow',
          signal: AbortSignal.timeout(8000),
        });
        results[href] = resp.status;
      } catch {
        // HEAD might be blocked, try GET
        try {
          const resp = await fetch(href, {
            method: 'GET',
            redirect: 'follow',
            signal: AbortSignal.timeout(8000),
          });
          // Abort body to avoid downloading
          resp.body?.cancel();
          results[href] = resp.status;
        } catch {
          results[href] = 0; // 0 = unreachable
        }
      }
    };

    (async () => {
      // Process in batches
      for (let i = 0; i < hrefs.length; i += CONCURRENCY) {
        const batch = hrefs.slice(i, i + CONCURRENCY);
        await Promise.all(batch.map(checkLink));
      }
      sendResponse({ results });
    })();

    return true;
  }

  if (message.type === 'OPEN_LINKS_IN_TABS') {
    const hrefs: string[] = message.hrefs || [];
    for (const href of hrefs) {
      chrome.tabs.create({ url: href, active: false });
    }
    return false;
  }
});
