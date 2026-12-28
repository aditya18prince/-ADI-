(function () {
  // Ensure ADI namespace exists
  window.ADI = window.ADI || {};
  window.ADI.handlers = window.ADI.handlers || [];

  // Core API functions if not already defined
  if (!window.ADI.addHandler) {
    window.ADI.addHandler = function (fn) {
      if (typeof fn === 'function') {
        window.ADI.handlers.push(fn);
      }
    };
  }

  if (!window.ADI.say) {
    window.ADI.say = function (message) {
      console.log('ADI:', message);
      
      // Speak the message aloud using the Web Speech API (SpeechSynthesis)
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel(); // Stop any ongoing speech
        const utterance = new SpeechSynthesisUtterance(message);
        utterance.lang = 'en-US';
        window.speechSynthesis.speak(utterance);
      }

      // Create a simple visual banner if no say implementation exists
      let banner = document.getElementById('adi-banner');
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'adi-banner';
        banner.style.cssText = 'position:fixed;bottom:20px;right:20px;background:#333;color:#fff;padding:12px 20px;border-radius:8px;z-index:10000;font-family:sans-serif;box-shadow:0 4px 12px rgba(0,0,0,0.3);transition:opacity 0.3s;';
        document.body.appendChild(banner);
      }
      banner.textContent = message;
      banner.style.opacity = '1';
      clearTimeout(window._adiBannerTimer);
      window._adiBannerTimer = setTimeout(() => {
        banner.style.opacity = '0';
      }, 4000);
    };
  }

  if (!window.ADI.run) {
    window.ADI.run = function (text) {
      for (let i = 0; i < window.ADI.handlers.length; i++) {
        try {
          if (window.ADI.handlers[i](text)) {
            return true;
          }
        } catch (e) {
          console.error('Error in ADI handler:', e);
        }
      }
      window.ADI.say("I didn't understand: " + text);
      return false;
    };
  }

  // Google Search feature handler
  window.ADI.addHandler(function(text) {
    const lower = text.toLowerCase().trim();
    const match = lower.match(/^google\s+(.+)$/i);
    if (match) {
      const query = match[1].trim();
      window.ADI.say(`Searching Google for ${query}...`);
      window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank');
      return true;
    }
    return false;
  });

  // Timer feature handler
  window.ADI.addHandler(function(text) {
    const lower = text.toLowerCase();
    // Matches patterns like "timer 10 seconds", "set a timer for 5 minutes", "timer 1 minute"
    const match = lower.match(/(?:set\s+(?:a\s+)?)?timer\s+(?:for\s+)?(\d+)\s*(second|seconds|sec|secs|minute|minutes|min|mins)/i);
    if (match) {
      const amount = parseInt(match[1], 10);
      const unit = match[2].toLowerCase();
      let ms = amount * 1000;
      if (unit.startsWith('m')) {
        ms = amount * 60 * 1000;
      }

      window.ADI.say(`Timer set for ${amount} ${unit}.`);
      setTimeout(() => {
        window.ADI.say(`Time is up! Your ${amount} ${unit} timer has finished.`);
      }, ms);
      return true;
    }
    return false;
  });

  // Stopwatch and Timer Interactive UI feature handler
  window.ADI.addHandler(function(text) {
    const lower = text.toLowerCase().trim();
    if (lower === 'stopwatch' || lower === 'stopwatch and timer') {
      const panel = document.getElementById('adi-stopwatch-panel');
      if (panel) {
        panel.style.display = panel.style.display === 'none' ? 'flex' : 'none';
        window.ADI.say('Toggled ADI Stopwatch & Timer.');
      } else {
        createStopwatchPanel();
        window.ADI.say('Opened ADI Stopwatch & Timer.');
      }
      return true;
    }
    return false;
  });

  // Stopwatch & Timer Panel Creation
  let swInterval = null;
  let swTime = 0; // in milliseconds
  let swRunning = false;

  let tmInterval = null;
  let tmTime = 0; // in seconds remaining
  let tmRunning = false;

  function formatTimeMS(ms) {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    const millis = Math.floor((ms % 1000) / 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(millis).padStart(2, '0')}`;
  }

  function formatTimeSecs(totalSecs) {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function createStopwatchPanel() {
    const panel = document.createElement('div');
    panel.id = 'adi-stopwatch-panel';
    panel.style.cssText = 'position:fixed;bottom:80px;right:20px;width:340px;background:#1e1e1e;color:#fff;border-radius:12px;z-index:10005;font-family:sans-serif;box-shadow:0 8px 30px rgba(0,0,0,0.6);display:flex;flex-direction:column;overflow:hidden;border:1px solid #444;';

    // Header
    const header = document.createElement('div');
    header.style.cssText = 'background:#007bff;padding:12px 15px;font-weight:bold;display:flex;justify-content:space-between;align-items:center;';
    header.innerHTML = '<span>ADI Stopwatch & Timer</span>';

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '×';
    closeBtn.style.cssText = 'background:transparent;border:none;color:#fff;font-size:18px;cursor:pointer;';
    closeBtn.onclick = () => { panel.style.display = 'none'; };
    header.appendChild(closeBtn);
    panel.appendChild(header);

    // Body container
    const content = document.createElement('div');
    content.style.cssText = 'padding:15px;display:flex;flex-direction:column;gap:15px;';

    // --- STOPWATCH SECTION ---
    const swSection = document.createElement('div');
    swSection.style.cssText = 'background:#252526;padding:12px;border-radius:8px;border:1px solid #333;text-align:center;';
    
    const swTitle = document.createElement('div');
    swTitle.style.cssText = 'font-size:12px;color:#00bcd4;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;';
    swTitle.textContent = 'Stopwatch';
    swSection.appendChild(swTitle);

    const swDisplay = document.createElement('div');
    swDisplay.style.cssText = 'font-size:32px;font-family:monospace;font-weight:bold;margin-bottom:12px;color:#fff;';
    swDisplay.textContent = '00:00.00';
    swSection.appendChild(swDisplay);

    const swBtnRow = document.createElement('div');
    swBtnRow.style.cssText = 'display:flex;justify-content:center;gap:8px;';

    const swStartBtn = document.createElement('button');
    swStartBtn.textContent = 'Start';
    swStartBtn.style.cssText = 'background:#28a745;color:#fff;border:none;padding:6px 14px;border-radius:4px;cursor:pointer;font-weight:bold;';

    const swStopBtn = document.createElement('button');
    swStopBtn.textContent = 'Stop';
    swStopBtn.style.cssText = 'background:#dc3545;color:#fff;border:none;padding:6px 14px;border-radius:4px;cursor:pointer;font-weight:bold;';

    const swResetBtn = document.createElement('button');
    swResetBtn.textContent = 'Reset';
    swResetBtn.style.cssText = 'background:#6c757d;color:#fff;border:none;padding:6px 14px;border-radius:4px;cursor:pointer;font-weight:bold;';

    swBtnRow.appendChild(swStartBtn);
    swBtnRow.appendChild(swStopBtn);
    swBtnRow.appendChild(swResetBtn);
    swSection.appendChild(swBtnRow);
    content.appendChild(swSection);

    // --- TIMER SECTION ---
    const tmSection = document.createElement('div');
    tmSection.style.cssText = 'background:#252526;padding:12px;border-radius:8px;border:1px solid #333;text-align:center;';
    
    const tmTitle = document.createElement('div');
    tmTitle.style.cssText = 'font-size:12px;color:#00bcd4;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;';
    tmTitle.textContent = 'Countdown Timer';
    tmSection.appendChild(tmTitle);

    const tmInputRow = document.createElement('div');
    tmInputRow.style.cssText = 'display:flex;justify-content:center;gap:6px;margin-bottom:8px;';
    
    const tmInput = document.createElement('input');
    tmInput.type = 'number';
    tmInput.min = '1';
    tmInput.value = '60';
    tmInput.style.cssText = 'width:70px;background:#1e1e1e;color:#fff;border:1px solid #555;padding:4px 8px;border-radius:4px;text-align:center;font-size:14px;';
    tmInputRow.appendChild(tmInput);

    const tmUnitSelect = document.createElement('select');
    tmUnitSelect.style.cssText = 'background:#1e1e1e;color:#fff;border:1px solid #555;padding:4px 8px;border-radius:4px;font-size:14px;';
    tmUnitSelect.innerHTML = '<option value="secs">Seconds</option><option value="mins" selected>Minutes</option>';
    tmInputRow.appendChild(tmUnitSelect);
    tmSection.appendChild(tmInputRow);

    const tmDisplay = document.createElement('div');
    tmDisplay.style.cssText = 'font-size:32px;font-family:monospace;font-weight:bold;margin-bottom:12px;color:#fff;';
    tmDisplay.textContent = '01:00';
    tmSection.appendChild(tmDisplay);

    const tmBtnRow = document.createElement('div');
    tmBtnRow.style.cssText = 'display:flex;justify-content:center;gap:8px;';

    const tmStartBtn = document.createElement('button');
    tmStartBtn.textContent = 'Start';
    tmStartBtn.style.cssText = 'background:#28a745;color:#fff;border:none;padding:6px 14px;border-radius:4px;cursor:pointer;font-weight:bold;';

    const tmStopBtn = document.createElement('button');
    tmStopBtn.textContent = 'Stop';
    tmStopBtn.style.cssText = 'background:#dc3545;color:#fff;border:none;padding:6px 14px;border-radius:4px;cursor:pointer;font-weight:bold;';

    const tmResetBtn = document.createElement('button');
    tmResetBtn.textContent = 'Reset';
    tmResetBtn.style.cssText = 'background:#6c757d;color:#fff;border:none;padding:6px 14px;border-radius:4px;cursor:pointer;font-weight:bold;';

    tmBtnRow.appendChild(tmStartBtn);
    tmBtnRow.appendChild(tmStopBtn);
    tmBtnRow.appendChild(tmResetBtn);
    tmSection.appendChild(tmBtnRow);
    content.appendChild(tmSection);

    panel.appendChild(content);
    document.body.appendChild(panel);

    // Stopwatch Controls Logic
    swStartBtn.onclick = function() {
      if (!swRunning) {
        swRunning = true;
        let lastTime = Date.now() - swTime;
        swInterval = setInterval(() => {
          swTime = Date.now() - lastTime;
          swDisplay.textContent = formatTimeMS(swTime);
        }, 30);
      }
    };

    swStopBtn.onclick = function() {
      if (swRunning) {
        swRunning = false;
        clearInterval(swInterval);
      }
    };

    swResetBtn.onclick = function() {
      swRunning = false;
      clearInterval(swInterval);
      swTime = 0;
      swDisplay.textContent = formatTimeMS(0);
    };

    // Timer Controls Logic
    function getSelectedTimerSeconds() {
      const val = parseInt(tmInput.value, 10) || 0;
      return tmUnitSelect.value === 'mins' ? val * 60 : val;
    }

    tmTime = getSelectedTimerSeconds();
    tmDisplay.textContent = formatTimeSecs(tmTime);

    tmInput.oninput = function() {
      if (!tmRunning) {
        tmTime = getSelectedTimerSeconds();
        tmDisplay.textContent = formatTimeSecs(tmTime);
      }
    };

    tmUnitSelect.onchange = function() {
      if (!tmRunning) {
        tmTime = getSelectedTimerSeconds();
        tmDisplay.textContent = formatTimeSecs(tmTime);
      }
    };

    tmStartBtn.onclick = function() {
      if (!tmRunning && tmTime > 0) {
        tmRunning = true;
        tmInput.disabled = true;
        tmUnitSelect.disabled = true;
        tmInterval = setInterval(() => {
          if (tmTime > 0) {
            tmTime--;
            tmDisplay.textContent = formatTimeSecs(tmTime);
          }
          if (tmTime <= 0) {
            tmRunning = false;
            clearInterval(tmInterval);
            tmInput.disabled = false;
            tmUnitSelect.disabled = false;
            window.ADI.say("Countdown timer finished!");
          }
        }, 1000);
      }
    };

    tmStopBtn.onclick = function() {
      if (tmRunning) {
        tmRunning = false;
        clearInterval(tmInterval);
        tmInput.disabled = false;
        tmUnitSelect.disabled = false;
      }
    };

    tmResetBtn.onclick = function() {
      tmRunning = false;
      clearInterval(tmInterval);
      tmInput.disabled = false;
      tmUnitSelect.disabled = false;
      tmTime = getSelectedTimerSeconds();
      tmDisplay.textContent = formatTimeSecs(tmTime);
    };
  }

  // Font customization feature handler
  window.ADI.addHandler(function(text) {
    const lower = text.toLowerCase().trim();
    if (lower === 'font reset' || lower === 'reset font') {
      const existingStyle = document.getElementById('adi-font-style');
      if (existingStyle) {
        existingStyle.remove();
      }
      const existingSample = document.getElementById('adi-font-sample');
      if (existingSample) {
        existingSample.remove();
      }
      window.ADI.say('Font reset to default.');
      return true;
    }

    const fontMatch = lower.match(/^font\s+(.+)$/i);
    if (fontMatch) {
      const fontNameRaw = fontMatch[1].trim();
      const formattedFontName = fontNameRaw.split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const urlEncodedName = fontNameRaw.split(/\s+/).join('+');

      let fontLink = document.getElementById('adi-dynamic-font-link');
      if (!fontLink) {
        fontLink = document.createElement('link');
        fontLink.id = 'adi-dynamic-font-link';
        fontLink.rel = 'stylesheet';
        document.head.appendChild(fontLink);
      }
      fontLink.href = `https://fonts.googleapis.com/css2?family=${urlEncodedName}&display=swap`;

      let fontStyle = document.getElementById('adi-font-style');
      if (!fontStyle) {
        fontStyle = document.createElement('style');
        fontStyle.id = 'adi-font-style';
        document.head.appendChild(fontStyle);
      }
      fontStyle.textContent = `
        *, body, input, button, select, textarea {
          font-family: '${formattedFontName}', sans-serif !important;
        }
      `;

      let sampleModal = document.getElementById('adi-font-sample');
      if (!sampleModal) {
        sampleModal = document.createElement('div');
        sampleModal.id = 'adi-font-sample';
        sampleModal.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(20,20,20,0.95);color:#fff;padding:25px 40px;border-radius:12px;z-index:10005;font-family:sans-serif;box-shadow:0 8px 30px rgba(0,0,0,0.6);text-align:center;border:1px solid #555;transition:opacity 0.4s;';
        document.body.appendChild(sampleModal);
      }
      sampleModal.style.opacity = '1';
      sampleModal.innerHTML = `
        <div style="font-size:12px;color:#00bcd4;margin-bottom:8px;text-transform:uppercase;letter-spacing:1px;">Active Font: ${formattedFontName}</div>
        <div style="font-size:28px;font-weight:bold;margin:10px 0;font-family:'${formattedFontName}', sans-serif !important;">hlo i am ADI</div>
        <div style="font-size:11px;color:#aaa;margin-top:12px;">Applied to all inputs, buttons, and page elements.</div>
      `;

      clearTimeout(window._adiFontSampleTimer);
      window._adiFontSampleTimer = setTimeout(() => {
        sampleModal.style.opacity = '0';
      }, 5000);

      window.ADI.say(`Applied font ${formattedFontName}.`);
      return true;
    }
    return false;
  });

  // Multi-file workspace & simultaneous code editing feature handler
  window.ADI.addHandler(function(text) {
    const lower = text.toLowerCase();
    if (lower.trim() === 'workspace') {
      const workspace = document.getElementById('adi-workspace-panel');
      if (workspace) {
        workspace.style.display = workspace.style.display === 'none' ? 'flex' : 'none';
        window.ADI.say('Toggled ADI Multi-File Workspace.');
      } else {
        createWorkspacePanel();
        window.ADI.say('Opened ADI Multi-File Workspace.');
      }
      return true;
    }
    return false;
  });

  const adiFiles = {
    'index.js': '// Main entry point\nconsole.log("ADI Workspace Active");',
    'styles.css': '/* Main styles */\nbody { background: #121212; color: #fff; }',
    'config.json': '{\n  "version": "1.0.0",\n  "secureMode": true\n}'
  };
  let currentActiveFile = 'index.js';

  function createWorkspacePanel() {
    const panel = document.createElement('div');
    panel.id = 'adi-workspace-panel';
    panel.style.cssText = 'position:fixed;top:60px;left:60px;width:720px;height:450px;background:#1e1e1e;color:#fff;border-radius:10px;z-index:10006;font-family:sans-serif;box-shadow:0 8px 30px rgba(0,0,0,0.6);display:flex;flex-direction:column;overflow:hidden;border:1px solid #444;';

    const header = document.createElement('div');
    header.style.cssText = 'background:#007bff;padding:10px 15px;font-weight:bold;display:flex;justify-content:space-between;align-items:center;';
    header.innerHTML = '<span>ADI Multi-File Workspace & Simultaneous Editor</span>';

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '×';
    closeBtn.style.cssText = 'background:transparent;border:none;color:#fff;font-size:18px;cursor:pointer;';
    closeBtn.onclick = () => { panel.style.display = 'none'; };
    header.appendChild(closeBtn);
    panel.appendChild(header);

    const bodyContainer = document.createElement('div');
    bodyContainer.style.cssText = 'display:flex;flex:1;overflow:hidden;';

    const sidebar = document.createElement('div');
    sidebar.style.cssText = 'width:200px;background:#252526;border-right:1px solid #333;display:flex;flex-direction:column;';
    
    const sidebarTitle = document.createElement('div');
    sidebarTitle.style.cssText = 'padding:10px;font-size:12px;color:#aaa;text-transform:uppercase;letter-spacing:1px;border-bottom:1px solid #333;display:flex;justify-content:space-between;align-items:center;';
    sidebarTitle.innerHTML = '<span>Project Files</span>';
    
    const addFileBtn = document.createElement('button');
    addFileBtn.textContent = '+';
    addFileBtn.style.cssText = 'background:#007bff;border:none;color:#fff;width:20px;height:20px;border-radius:3px;cursor:pointer;font-weight:bold;';
    addFileBtn.title = 'Add new file';
    sidebarTitle.appendChild(addFileBtn);
    sidebar.appendChild(sidebarTitle);

    const fileListContainer = document.createElement('div');
    fileListContainer.style.cssText = 'flex:1;overflow-y:auto;';
    sidebar.appendChild(fileListContainer);

    bodyContainer.appendChild(sidebar);

    const editorArea = document.createElement('div');
    editorArea.style.cssText = 'flex:1;display:flex;flex-direction:column;background:#1e1e1e;';

    const editorTabs = document.createElement('div');
    editorTabs.style.cssText = 'background:#2d2d2d;height:35px;display:flex;align-items:center;padding-left:10px;border-bottom:1px solid #333;';
    editorArea.appendChild(editorTabs);

    const codeTextarea = document.createElement('textarea');
    codeTextarea.style.cssText = 'flex:1;background:#1e1e1e;color:#d4d4d4;border:none;padding:15px;font-family:monospace;font-size:13px;resize:none;outline:none;line-height:1.5;';
    editorArea.appendChild(codeTextarea);

    bodyContainer.appendChild(editorArea);
    panel.appendChild(bodyContainer);
    document.body.appendChild(panel);

    function renderFiles() {
      fileListContainer.innerHTML = '';
      editorTabs.innerHTML = '';

      Object.keys(adiFiles).forEach(filename => {
        const item = document.createElement('div');
        item.style.cssText = `padding:10px 15px;font-size:13px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #2a2a2a;${filename === currentActiveFile ? 'background:#37373d;color:#fff;font-weight:bold;' : 'color:#ccc;'}`;
        item.innerHTML = `<span>${filename}</span>`;
        item.onclick = () => {
          currentActiveFile = filename;
          renderFiles();
        };
        fileListContainer.appendChild(item);

        const tab = document.createElement('div');
        tab.style.cssText = `padding:0 15px;height:100%;display:flex;align-items:center;font-size:12px;cursor:pointer;border-right:1px solid #333;${filename === currentActiveFile ? 'background:#1e1e1e;color:#fff;border-top:2px solid #007bff;' : 'background:#2d2d2d;color:#888;'}`;
        tab.innerHTML = `<span>${filename}</span>`;
        tab.onclick = () => {
          currentActiveFile = filename;
          renderFiles();
        };
        editorTabs.appendChild(tab);
      });

      codeTextarea.value = adiFiles[currentActiveFile] || '';
    }

    codeTextarea.oninput = function() {
      adiFiles[currentActiveFile] = codeTextarea.value;
    };

    addFileBtn.onclick = function() {
      const newName = prompt('Enter new filename (e.g., script.js):');
      if (newName && newName.trim() !== '') {
        const cleanName = newName.trim();
        if (!adiFiles[cleanName]) {
          adiFiles[cleanName] = '// New file content';
          currentActiveFile = cleanName;
          renderFiles();
          window.ADI.say(`Created file ${cleanName}.`);
        } else {
          window.ADI.say('File already exists.');
        }
      }
    };

    renderFiles();
  }

  // Live status panel and memory viewer interface feature handler
  window.ADI.addHandler(function(text) {
    const lower = text.toLowerCase();
    if (lower.trim() === 'status') {
      const panel = document.getElementById('adi-status-panel');
      if (panel) {
        panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
        window.ADI.say('Toggled ADI Status Panel.');
      } else {
        createStatusPanel();
        window.ADI.say('Opened ADI Status Panel.');
      }
      return true;
    }
    return false;
  });

  function createStatusPanel() {
    const panel = document.createElement('div');
    panel.id = 'adi-status-panel';
    panel.style.cssText = 'position:fixed;top:20px;right:20px;width:320px;background:#1e1e1e;color:#fff;border-radius:10px;z-index:10001;font-family:sans-serif;box-shadow:0 6px 20px rgba(0,0,0,0.4);overflow:hidden;border:1px solid #444;';

    const header = document.createElement('div');
    header.style.cssText = 'background:#007bff;padding:10px 15px;font-weight:bold;display:flex;justify-content:space-between;align-items:center;';
    header.innerHTML = '<span>ADI Status & Memory Viewer</span>';

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '×';
    closeBtn.style.cssText = 'background:transparent;border:none;color:#fff;font-size:18px;cursor:pointer;';
    closeBtn.onclick = () => { panel.style.display = 'none'; };
    header.appendChild(closeBtn);
    panel.appendChild(header);

    const content = document.createElement('div');
    content.style.cssText = 'padding:15px;font-size:13px;max-height:350px;overflow-y:auto;';

    const statusSection = document.createElement('div');
    statusSection.innerHTML = '<strong style="color:#00bcd4;">System Status:</strong><br/>• Active Handlers: ' + window.ADI.handlers.length + '<br/>• Speech Synthesis: ' + ('speechSynthesis' in window ? 'Available' : 'Unavailable') + '<br/>• Speech Recognition: ' + ((window.SpeechRecognition || window.webkitSpeechRecognition) ? 'Available' : 'Unavailable') + '<br/><br/>';
    content.appendChild(statusSection);

    const memorySection = document.createElement('div');
    memorySection.innerHTML = '<strong style="color:#00bcd4;">Memory Viewer Interface:</strong><br/><span style="color:#888;font-style:italic;">Note: Never reads stored data, passwords, or keys, and never sends them anywhere.</span><br/><br/>';
    
    const dummyViewer = document.createElement('div');
    dummyViewer.style.cssText = 'background:#2d2d2d;padding:8px;border-radius:4px;font-family:monospace;font-size:12px;color:#a6e22e;';
    dummyViewer.textContent = '{ "status": "secure", "non_sensitive_cache": "active", "credentials_exposed": false }';
    memorySection.appendChild(dummyViewer);

    content.appendChild(memorySection);
    panel.appendChild(content);
    document.body.appendChild(panel);
  }

  // Persistent Stats / Probability state variables
  let coinCounts = { Heads: 0, Tails: 0 };
  let totalCoins = 0;
  let diceCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  let totalDice = 0;
  let globalUpdateStatsFn = null;

  // Dice Rolls & Coin Flip Ratio Table feature handler (supports casual text requests & table commands)
  window.ADI.addHandler(function(text) {
    const lower = text.toLowerCase().trim();

    // Check for casual voice/text requests like "flip 10 times", "flip a coin 50 times", "roll a dice 100 times", "70 percent heads"
    const flipMatch = lower.match(/(?:flip|toss)(?:\s+(?:a|coin))?(?:\s+(?:a\s+)コイン)?\s+(?:(\d+)\s*(?:times?)?|(\d+)\s*percent\s+heads?)/i) || 
                      lower.match(/^(\d+)\s+flips?$/i) ||
                      lower.match(/^flip\s+(\d+)$/i);

    if (flipMatch || lower === 'flip coin' || lower === 'flip a coin') {
      let count = 1;
      let forcedHeadsProb = null;

      if (lower.includes('percent') || lower.includes('%')) {
        const pctMatch = lower.match(/(\d+)\s*(?:percent|%)/);
        if (pctMatch) {
          forcedHeadsProb = parseInt(pctMatch[1], 10) / 100;
        }
      } else {
        const numMatch = lower.match(/\d+/);
        if (numMatch && !lower.startsWith('stats') && !lower.startsWith('dice')) {
          count = parseInt(numMatch[0], 10);
        }
      }

      for (let i = 0; i < count; i++) {
        let outcome;
        if (forcedHeadsProb !== null) {
          outcome = Math.random() < forcedHeadsProb ? 'Heads' : 'Tails';
        } else {
          outcome = Math.random() < 0.5 ? 'Heads' : 'Tails';
        }
        coinCounts[outcome]++;
        totalCoins++;
      }

      if (globalUpdateStatsFn) globalUpdateStatsFn();
      
      // Ensure panel is visible to show results
      let panel = document.getElementById('adi-stats-panel');
      if (!panel) {
        createStatsPanel();
      } else {
        panel.style.display = 'flex';
      }

      window.ADI.say(`Flipped coin ${count} time(s). Check the stats table.`);
      return true;
    }

    const rollMatch = lower.match(/(?:roll)(?:\s+(?:a|dice|die))?\s+(\d+)\s*(?:times?)?/i) ||
                      lower.match(/^(\d+)\s+(?:rolls|dice|dies)$/i) ||
                      lower.match(/^roll\s+(\d+)$/i);

    if (rollMatch || lower === 'roll dice' || lower === 'roll a dice') {
      let count = 1;
      const numMatch = lower.match(/\d+/);
      if (numMatch && !lower.startsWith('stats') && !lower.startsWith('coin')) {
        count = parseInt(numMatch[0], 10);
      }

      for (let i = 0; i < count; i++) {
        const outcome = Math.floor(Math.random() * 6) + 1;
        diceCounts[outcome]++;
        totalDice++;
      }

      if (globalUpdateStatsFn) globalUpdateStatsFn();

      let panel = document.getElementById('adi-stats-panel');
      if (!panel) {
        createStatsPanel();
      } else {
        panel.style.display = 'flex';
      }

      window.ADI.say(`Rolled dice ${count} time(s). Check the stats table.`);
      return true;
    }

    if (lower === 'stats table' || lower === 'dice stats' || lower === 'coin stats' || lower === 'ratios' || lower === 'stats') {
      const panel = document.getElementById('adi-stats-panel');
      if (panel) {
        panel.style.display = panel.style.display === 'none' ? 'flex' : 'none';
        window.ADI.say('Toggled ADI Stats & Probability Table.');
      } else {
        createStatsPanel();
        window.ADI.say('Opened ADI Stats & Probability Table.');
      }
      return true;
    }

    return false;
  });

  // Create Stats Panel UI for Dice Rolls and Coin Flips
  function createStatsPanel() {
    const panel = document.createElement('div');
    panel.id = 'adi-stats-panel';
    panel.style.cssText = 'position:fixed;top:100px;left:100px;width:420px;background:#1e1e1e;color:#fff;border-radius:12px;z-index:10007;font-family:sans-serif;box-shadow:0 8px 30px rgba(0,0,0,0.6);display:flex;flex-direction:column;overflow:hidden;border:1px solid #444;';

    const header = document.createElement('div');
    header.style.cssText = 'background:#007bff;padding:12px 15px;font-weight:bold;display:flex;justify-content:space-between;align-items:center;';
    header.innerHTML = '<span>ADI Probability & Stats Table</span>';

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '×';
    closeBtn.style.cssText = 'background:transparent;border:none;color:#fff;font-size:18px;cursor:pointer;';
    closeBtn.onclick = () => { panel.style.display = 'none'; };
    header.appendChild(closeBtn);
    panel.appendChild(header);

    const content = document.createElement('div');
    content.style.cssText = 'padding:15px;display:flex;flex-direction:column;gap:15px;max-height:400px;overflow-y:auto;';

    const controlsRow = document.createElement('div');
    controlsRow.style.cssText = 'display:flex;gap:10px;justify-content:center;';

    const flipCoinBtn = document.createElement('button');
    flipCoinBtn.textContent = 'Flip Coin 🪙';
    flipCoinBtn.style.cssText = 'background:#28a745;color:#fff;border:none;padding:8px 12px;border-radius:6px;cursor:pointer;font-weight:bold;font-size:13px;flex:1;';

    const rollDiceBtn = document.createElement('button');
    rollDiceBtn.textContent = 'Roll Dice 🎲';
    rollDiceBtn.style.cssText = 'background:#17a2b8;color:#fff;border:none;padding:8px 12px;border-radius:6px;cursor:pointer;font-weight:bold;font-size:13px;flex:1;';

    const resetStatsBtn = document.createElement('button');
    resetStatsBtn.textContent = 'Reset Data';
    resetStatsBtn.style.cssText = 'background:#6c757d;color:#fff;border:none;padding:8px 12px;border-radius:6px;cursor:pointer;font-weight:bold;font-size:13px;';

    controlsRow.appendChild(flipCoinBtn);
    controlsRow.appendChild(rollDiceBtn);
    controlsRow.appendChild(resetStatsBtn);
    content.appendChild(controlsRow);

    // --- COIN FLIP SECTION ---
    const coinSection = document.createElement('div');
    coinSection.style.cssText = 'background:#252526;padding:12px;border-radius:8px;border:1px solid #333;';
    
    const coinTitle = document.createElement('div');
    coinTitle.style.cssText = 'font-size:12px;color:#00bcd4;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;font-weight:bold;';
    coinTitle.textContent = 'Coin Flip Ratios';
    coinSection.appendChild(coinTitle);

    const coinTable = document.createElement('table');
    coinTable.style.cssText = 'width:100%;border-collapse:collapse;text-align:left;font-size:13px;';
    coinTable.innerHTML = `
      <thead>
        <tr style="border-bottom:1px solid #444;color:#aaa;">
          <th style="padding:6px;">Outcome</th>
          <th style="padding:6px;">Count</th>
          <th style="padding:6px;">Ratio (%)</th>
        </tr>
      </thead>
      <tbody>
        <tr><td style="padding:6px;">Heads</td><td id="adi-coin-heads-count" style="padding:6px;">0</td><td id="adi-coin-heads-ratio" style="padding:6px;">0.0%</td></tr>
        <tr><td style="padding:6px;">Tails</td><td id="adi-coin-tails-count" style="padding:6px;">0</td><td id="adi-coin-tails-ratio" style="padding:6px;">0.0%</td></tr>
      </tbody>
    `;
    coinSection.appendChild(coinTable);
    content.appendChild(coinSection);

    // --- DICE ROLLS SECTION ---
    const diceSection = document.createElement('div');
    diceSection.style.cssText = 'background:#252526;padding:12px;border-radius:8px;border:1px solid #333;';
    
    const diceTitle = document.createElement('div');
    diceTitle.style.cssText = 'font-size:12px;color:#00bcd4;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;font-weight:bold;';
    diceTitle.textContent = 'Dice Roll Ratios (6-Sided)';
    diceSection.appendChild(diceTitle);

    const diceTable = document.createElement('table');
    diceTable.style.cssText = 'width:100%;border-collapse:collapse;text-align:left;font-size:13px;';
    
    let diceTbodyHTML = '';
    for (let i = 1; i <= 6; i++) {
      diceTbodyHTML += `<tr style="border-bottom:1px solid #2a2a2a;"><td style="padding:5px;">Face ${i}</td><td id="adi-dice-${i}-count" style="padding:5px;">0</td><td id="adi-dice-${i}-ratio" style="padding:5px;">0.0%</td></tr>`;
    }

    diceTable.innerHTML = `
      <thead>
        <tr style="border-bottom:1px solid #444;color:#aaa;">
          <th style="padding:6px;">Outcome</th>
          <th style="padding:6px;">Count</th>
          <th style="padding:6px;">Ratio (%)</th>
        </tr>
      </thead>
      <tbody>
        ${diceTbodyHTML}
      </tbody>
    `;
    diceSection.appendChild(diceTable);
    content.appendChild(diceSection);

    panel.appendChild(content);
    document.body.appendChild(panel);

    // Update UI Function
    globalUpdateStatsFn = function() {
      const hCountEl = document.getElementById('adi-coin-heads-count');
      const tCountEl = document.getElementById('adi-coin-tails-count');
      if (!hCountEl || !tCountEl) return;

      hCountEl.textContent = coinCounts.Heads;
      tCountEl.textContent = coinCounts.Tails;
      
      const headsRatio = totalCoins > 0 ? ((coinCounts.Heads / totalCoins) * 100).toFixed(1) : '0.0';
      const tailsRatio = totalCoins > 0 ? ((coinCounts.Tails / totalCoins) * 100).toFixed(1) : '0.0';
      document.getElementById('adi-coin-heads-ratio').textContent = `${headsRatio}%`;
      document.getElementById('adi-coin-tails-ratio').textContent = `${tailsRatio}%`;

      for (let i = 1; i <= 6; i++) {
        document.getElementById(`adi-dice-${i}-count`).textContent = diceCounts[i];
        const ratio = totalDice > 0 ? ((diceCounts[i] / totalDice) * 100).toFixed(1) : '0.0';
        document.getElementById(`adi-dice-${i}-ratio`).textContent = `${ratio}%`;
      }
    };

    globalUpdateStatsFn();

    // Event Handlers
    flipCoinBtn.onclick = function() {
      const outcome = Math.random() < 0.5 ? 'Heads' : 'Tails';
      coinCounts[outcome]++;
      totalCoins++;
      globalUpdateStatsFn();
    };

    rollDiceBtn.onclick = function() {
      const outcome = Math.floor(Math.random() * 6) + 1;
      diceCounts[outcome]++;
      totalDice++;
      globalUpdateStatsFn();
    };

    resetStatsBtn.onclick = function() {
      coinCounts.Heads = 0;
      coinCounts.Tails = 0;
      totalCoins = 0;
      for (let i = 1; i <= 6; i++) {
        diceCounts[i] = 0;
      }
      totalDice = 0;
      globalUpdateStatsFn();
    };
  }

  // Live Milestone Counter & Age Tracker Widget feature handler
  window.ADI.addHandler(function(text) {
    const lower = text.toLowerCase().trim();
    if (lower === 'milestone' || lower === 'milestones' || lower === 'age tracker' || lower === 'age') {
      const panel = document.getElementById('adi-milestone-panel');
      if (panel) {
        panel.style.display = panel.style.display === 'none' ? 'flex' : 'none';
        window.ADI.say('Toggled ADI Milestone & Age Tracker.');
      } else {
        createMilestonePanel();
        window.ADI.say('Opened ADI Milestone & Age Tracker.');
      }
      return true;
    }
    return false;
  });

  // Milestone & Age Tracker Panel Creation & Live Ticker
  let milestoneTimer = null;

  function createMilestonePanel() {
    const panel = document.createElement('div');
    panel.id = 'adi-milestone-panel';
    panel.style.cssText = 'position:fixed;top:120px;right:60px;width:360px;background:#1e1e1e;color:#fff;border-radius:12px;z-index:10008;font-family:sans-serif;box-shadow:0 8px 30px rgba(0,0,0,0.6);display:flex;flex-direction:column;overflow:hidden;border:1px solid #444;';

    const header = document.createElement('div');
    header.style.cssText = 'background:#007bff;padding:12px 15px;font-weight:bold;display:flex;justify-content:space-between;align-items:center;';
    header.innerHTML = '<span>ADI Age & Milestone Tracker</span>';

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '×';
    closeBtn.style.cssText = 'background:transparent;border:none;color:#fff;font-size:18px;cursor:pointer;';
    closeBtn.onclick = () => { 
      panel.style.display = 'none'; 
      if (milestoneTimer) clearInterval(milestoneTimer);
    };
    header.appendChild(closeBtn);
    panel.appendChild(header);

    const content = document.createElement('div');
    content.style.cssText = 'padding:15px;display:flex;flex-direction:column;gap:12px;max-height:420px;overflow-y:auto;';

    // Birth / Target Date Input Section
    const configSection = document.createElement('div');
    configSection.style.cssText = 'background:#252526;padding:10px;border-radius:8px;border:1px solid #333;display:flex;flex-direction:column;gap:6px;';
    
    const configLabel = document.createElement('label');
    configLabel.style.cssText = 'font-size:12px;color:#00bcd4;font-weight:bold;text-transform:uppercase;letter-spacing:1px;';
    configLabel.textContent = 'Set Base Birth / Target Date:';
    configSection.appendChild(configLabel);

    const dateInputRow = document.createElement('div');
    dateInputRow.style.cssText = 'display:flex;gap:6px;';

    const dateInput = document.createElement('input');
    dateInput.type = 'datetime-local';
    // Default to 25 years ago or a sample date
    const defaultDate = new Date();
    defaultDate.setFullYear(defaultDate.getFullYear() - 25);
    dateInput.value = defaultDate.toISOString().slice(0, 16);
    dateInput.style.cssText = 'flex:1;background:#1e1e1e;color:#fff;border:1px solid #555;padding:6px;border-radius:4px;font-size:12px;';
    dateInputRow.appendChild(dateInput);

    configSection.appendChild(dateInputRow);
    content.appendChild(configSection);

    // Live Age Breakdown Display
    const ageSection = document.createElement('div');
    ageSection.style.cssText = 'background:#252526;padding:12px;border-radius:8px;border:1px solid #333;';
    
    const ageTitle = document.createElement('div');
    ageTitle.style.cssText = 'font-size:12px;color:#00bcd4;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;font-weight:bold;';
    ageTitle.textContent = 'Live Age Breakdown';
    ageSection.appendChild(ageTitle);

    const ageDisplay = document.createElement('div');
    ageDisplay.style.cssText = 'font-size:13px;line-height:1.6;font-family:monospace;color:#ddd;';
    ageDisplay.innerHTML = 'Calculating...';
    ageSection.appendChild(ageDisplay);
    content.appendChild(ageSection);

    // Milestones Section
    const msSection = document.createElement('div');
    msSection.style.cssText = 'background:#252526;padding:12px;border-radius:8px;border:1px solid #333;';
    
    const msTitle = document.createElement('div');
    msTitle.style.cssText = 'font-size:12px;color:#00bcd4;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;font-weight:bold;';
    msTitle.textContent = 'Upcoming Milestones';
    msSection.appendChild(msTitle);

    const msDisplay = document.createElement('div');
    msDisplay.style.cssText = 'font-size:12px;line-height:1.5;color:#ccc;';
    msDisplay.innerHTML = 'Analyzing milestones...';
    msSection.appendChild(msDisplay);
    content.appendChild(msSection);

    panel.appendChild(content);
    document.body.appendChild(panel);

    function updateTracker() {
      const targetVal = dateInput.value;
      if (!targetVal) return;

      const birthDate = new Date(targetVal);
      const now = new Date();
      const diffMs = now - birthDate;

      if (isNaN(diffMs)) return;

      const isFuture = diffMs < 0;
      const absMs = Math.abs(diffMs);

      const totalSecs = Math.floor(absMs / 1000);
      const totalMins = Math.floor(totalSecs / 60);
      const totalHours = Math.floor(totalMins / 60);
      const totalDays = Math.floor(totalHours / 24);
      const totalWeeks = Math.floor(totalDays / 7);

      // Approximate years, months, days
      let years = now.getFullYear() - birthDate.getFullYear();
      let months = now.getMonth() - birthDate.getMonth();
      let days = now.getDate() - birthDate.getDate();

      if (days < 0) {
        months--;
        const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
        days += prevMonth.getDate();
      }
      if (months < 0) {
        years--;
        months += 12;
      }

      if (isFuture) {
        ageDisplay.innerHTML = `<span style="color:#e0a800;">Time until target:</span><br/>• ${totalDays} days, ${totalHours % 24} hours away`;
        msDisplay.innerHTML = `Target is set in the future.`;
        return;
      }

      ageDisplay.innerHTML = `
        • <strong>${years}</strong> years, <strong>${months}</strong> months, <strong>${days}</strong> days<br/>
        • Total Days: <strong>${totalDays.toLocaleString()}</strong> days<br/>
        • Total Weeks: <strong>${totalWeeks.toLocaleString()}</strong> weeks<br/>
        • Total Hours: <strong>${totalHours.toLocaleString()}</strong> hrs<br/>
        • Total Seconds: <span style="color:#a6e22e;font-weight:bold;">${totalSecs.toLocaleString()}</span>
      `;

      // Next Milestones calculations
      const nextBillionSecs = Math.ceil(totalSecs / 1000000000) * 1000000000;
      const secsToBillion = nextBillionSecs - totalSecs;
      const daysToBillion = (secsToBillion / 86400).toFixed(1);

      const next10kDays = Math.ceil(totalDays / 10000) * 10000;
      const daysTo10k = next10kDays - totalDays;

      msDisplay.innerHTML = `
        • <strong>${next10kDays.toLocaleString()} Days Alive:</strong> in ${daysTo10k} days<br/>
        • <strong>Billion Second Club (${(nextBillionSecs/1e9).toFixed(0)}B secs):</strong> in ~${daysToBillion} days<br/>
        • <strong>Next Age Milestone:</strong> Age ${years + 1}
      `;
    }

    updateTracker();
    milestoneTimer = setInterval(updateTracker, 1000);
    dateInput.oninput = updateTracker;
  }

  // Visual Layout Inspector Tool feature handler
  window.ADI.addHandler(function(text) {
    const lower = text.toLowerCase().trim();
    if (lower === 'layout inspector' || lower === 'inspect layout' || lower === 'inspector' || lower === 'layout') {
      const panel = document.getElementById('adi-inspector-panel');
      if (panel) {
        panel.style.display = panel.style.display === 'none' ? 'flex' : 'none';
        window.ADI.say('Toggled ADI Layout Inspector.');
      } else {
        createInspectorPanel();
        window.ADI.say('Opened ADI Layout Inspector.');
      }
      return true;
    }
    return false;
  });

  let inspectorActive = false;
  let inspectorHoverHandler = null;
  let inspectorClickHandler = null;

  function createInspectorPanel() {
    const panel = document.createElement('div');
    panel.id = 'adi-inspector-panel';
    panel.style.cssText = 'position:fixed;bottom:140px;right:20px;width:340px;background:#1e1e1e;color:#fff;border-radius:12px;z-index:10010;font-family:sans-serif;box-shadow:0 8px 30px rgba(0,0,0,0.6);display:flex;flex-direction:column;overflow:hidden;border:1px solid #444;';

    const header = document.createElement('div');
    header.style.cssText = 'background:#007bff;padding:12px 15px;font-weight:bold;display:flex;justify-content:space-between;align-items:center;';
    header.innerHTML = '<span>ADI Layout Inspector</span>';

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '×';
    closeBtn.style.cssText = 'background:transparent;border:none;color:#fff;font-size:18px;cursor:pointer;';
    closeBtn.onclick = () => { 
      panel.style.display = 'none';
      if (inspectorActive) toggleInspectorMode(false);
    };
    header.appendChild(closeBtn);
    panel.appendChild(header);

    const content = document.createElement('div');
    content.style.cssText = 'padding:15px;display:flex;flex-direction:column;gap:12px;max-height:400px;overflow-y:auto;';

    const toggleRow = document.createElement('div');
    toggleRow.style.cssText = 'display:flex;gap:10px;justify-content:center;';

    const toggleBtn = document.createElement('button');
    toggleBtn.textContent = 'Enable Inspector Mode 🔍';
    toggleBtn.style.cssText = 'background:#28a745;color:#fff;border:none;padding:8px 12px;border-radius:6px;cursor:pointer;font-weight:bold;font-size:13px;flex:1;';
    toggleRow.appendChild(toggleBtn);

    const highlightOverflowBtn = document.createElement('button');
    highlightOverflowBtn.textContent = 'Check Overflows ⚠️';
    highlightOverflowBtn.style.cssText = 'background:#ffc107;color:#000;border:none;padding:8px 12px;border-radius:6px;cursor:pointer;font-weight:bold;font-size:13px;';
    toggleRow.appendChild(highlightOverflowBtn);

    content.appendChild(toggleRow);

    const infoBox = document.createElement('div');
    infoBox.style.cssText = 'background:#252526;padding:12px;border-radius:8px;border:1px solid #333;font-size:12px;font-family:monospace;color:#ccc;line-height:1.5;';
    infoBox.innerHTML = 'Click "Enable Inspector Mode", then hover or click any element on the page to diagnose sizing, padding, and overflow.';
    content.appendChild(infoBox);

    panel.appendChild(content);
    document.body.appendChild(panel);

    // Overlay element for inspection highlight box
    let hlBox = document.getElementById('adi-hl-box');
    if (!hlBox) {
      hlBox = document.createElement('div');
      hlBox.id = 'adi-hl-box';
      hlBox.style.cssText = 'position:absolute;pointer-events:none;border:2px dashed #00bcd4;background:rgba(0,188,212,0.15);z-index:99999;display:none;transition:all 0.05s ease;';
      document.body.appendChild(hlBox);
    }

    toggleBtn.onclick = function() {
      inspectorActive = !inspectorActive;
      if (inspectorActive) {
        toggleBtn.textContent = 'Disable Inspector Mode ⏹';
        toggleBtn.style.background = '#dc3545';
        toggleInspectorMode(true, infoBox, hlBox);
        window.ADI.say('Layout inspector mode enabled.');
      } else {
        toggleBtn.textContent = 'Enable Inspector Mode 🔍';
        toggleBtn.style.background = '#28a745';
        toggleInspectorMode(false, infoBox, hlBox);
        hlBox.style.display = 'none';
        window.ADI.say('Layout inspector mode disabled.');
      }
    };

    highlightOverflowBtn.onclick = function() {
      let count = 0;
      const allElements = document.querySelectorAll('*');
      allElements.forEach(el => {
        if (el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight) {
          if (el.id !== 'adi-inspector-panel' && !el.closest('#adi-inspector-panel')) {
            el.style.outline = '2px solid #ff4444';
            count++;
          }
        }
      });
      infoBox.innerHTML = `<span style="color:#ff4444;font-weight:bold;">Found ${count} elements with potential overflow issues.</span> Highlighted in red outlines.`;
      window.ADI.say(`Found ${count} elements with potential overflows.`);
    };
  }

  function toggleInspectorMode(enable, infoBox, hlBox) {
    if (enable) {
      inspectorHoverHandler = function(e) {
        if (!inspectorActive) return;
        const el = e.target;
        if (el.closest('#adi-inspector-panel')) return;

        const rect = el.getBoundingClientRect();
        hlBox.style.display = 'block';
        hlBox.style.top = (rect.top + window.scrollY) + 'px';
        hlBox.style.left = (rect.left + window.scrollX) + 'px';
        hlBox.style.width = rect.width + 'px';
        hlBox.style.height = rect.height + 'px';

        const computed = window.getComputedStyle(el);
        const hasOverflow = el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight;

        infoBox.innerHTML = `
          <strong style="color:#00bcd4;">&lt;${el.tagName.toLowerCase()}${el.id ? ' id="' + el.id + '"' : ''}${el.className ? ' class="' + el.className + '"' : ''}&gt;</strong><br/>
          • Size: ${Math.round(rect.width)}px × ${Math.round(rect.height)}px<br/>
          • Padding: ${computed.paddingTop}, ${computed.paddingRight}, ${computed.paddingBottom}, ${computed.paddingLeft}<br/>
          • Display: ${computed.display} | Position: ${computed.position}<br/>
          • Overflow: <span style="color:${hasOverflow ? '#ff4444' : '#a6e22e'};">${hasOverflow ? 'Overflow Detected ⚠️' : 'Normal'}</span>
        `;
      };

      document.addEventListener('mouseover', inspectorHoverHandler, true);
    } else {
      if (inspectorHoverHandler) {
        document.removeEventListener('mouseover', inspectorHoverHandler, true);
      }
    }
  }

  // Voice Command button next to Send
  let voiceBtn = document.getElementById('adi-voice-btn');
  if (!voiceBtn) {
    voiceBtn = document.createElement('button');
    voiceBtn.id = 'adi-voice-btn';
    voiceBtn.type = 'button';
    voiceBtn.title = 'Voice Command';
    voiceBtn.textContent = '🎤';
    voiceBtn.style.cssText = 'padding:10px 14px;background:#0e639c;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:1rem;display:inline-flex;align-items:center;justify-content:center;transition:background 0.2s;';
    const sendBtn = document.getElementById('send');
    if (sendBtn && sendBtn.parentNode) {
      sendBtn.parentNode.insertBefore(voiceBtn, sendBtn.nextSibling);
    }
  }

  if (voiceBtn) {
    voiceBtn.onclick = function () {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        window.ADI.say('Voice recognition is not supported in this browser.');
        return;
      }

      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      voiceBtn.textContent = '🎙️';
      voiceBtn.title = 'Listening...';
      voiceBtn.style.background = '#28a745';

      recognition.onresult = function (event) {
        const speechResult = event.results[0][0].transcript;
        window.ADI.say('Heard: ' + speechResult);
        window.ADI.run(speechResult);
      };

      recognition.onerror = function (event) {
        window.ADI.say('Voice error: ' + event.error);
      };

      recognition.onend = function () {
        voiceBtn.textContent = '🎤';
        voiceBtn.title = 'Voice Command';
        voiceBtn.style.background = '';
      };

      try {
        recognition.start();
      } catch (e) {
        window.ADI.say('Could not start voice recognition.');
        voiceBtn.textContent = '🎤';
        voiceBtn.title = 'Voice Command';
        voiceBtn.style.background = '';
      }
    };
  }

  // Daily Planner Skill
  function getPlannerTasks() {
    try { return JSON.parse(localStorage.getItem('adi_planner_tasks') || '[]'); }
    catch(e) { return []; }
  }
  function savePlannerTasks(tasks) {
    localStorage.setItem('adi_planner_tasks', JSON.stringify(tasks));
  }
  function playReminderAudio() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.3); // G5
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch(e) {}
  }
  function checkPlannerReminders() {
    const tasks = getPlannerTasks();
    const now = Date.now();
    let updated = false;
    tasks.forEach(t => {
      if (!t.done && !t.reminded && t.dueTs && now >= t.dueTs) {
        t.reminded = true;
        updated = true;
        playReminderAudio();
        setTimeout(() => alert('⏰ Daily Planner Reminder: ' + t.text), 50);
      }
    });
    if (updated) savePlannerTasks(tasks);
  }
  setInterval(checkPlannerReminders, 10000);

  function parsePlannerTime(str) {
    const m = str.match(/\b(?:at|for)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i) || str.match(/\b(\d{1,2}):(\d{2})\s*(am|pm)?\b/i);
    if (!m) return { cleanText: str.trim(), timeStr: null, dueTs: null };
    let hrs = parseInt(m[1], 10);
    let mins = m[2] ? parseInt(m[2], 10) : 0;
    const ampm = m[3] ? m[3].toLowerCase() : null;
    if (ampm === 'pm' && hrs < 12) hrs += 12;
    if (ampm === 'am' && hrs === 12) hrs = 0;
    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hrs, mins, 0, 0);
    if (target.getTime() < now.getTime() - 60000) target.setDate(target.getDate() + 1);
    const timeFormatted = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    const cleanText = str.replace(m[0], '').replace(/\s+/g, ' ').trim();
    return { cleanText, timeStr: timeFormatted, dueTs: target.getTime() };
  }

  function renderPlannerTable(tasks) {
    if (!tasks.length) return 'No planner tasks found.';
    const rows = [
      '| # | Task | Reminder Time | Status |',
      '|---|---|---|---|'
    ];
    tasks.forEach((t, i) => {
      const status = t.done ? 'Done' : 'Pending';
      rows.push(`| ${i + 1} | ${t.text} | ${t.timeStr || '-'} | ${status} |`);
    });
    return rows.join('\n');
  }

  window.ADI.addHandler(function(text) {
    const lower = text.trim().toLowerCase();

    // What is left today / list tasks
    if (/^(what('s|\s+is)\s+(left|pending)(\s+today)?|tasks|planner|show\s+tasks|to-?do\s+list|what\s+are\s+my\s+tasks)$/i.test(lower) || lower.includes('what is left today') || lower.includes("what's left today")) {
      const tasks = getPlannerTasks();
      const left = tasks.filter(t => !t.done);
      if (!left.length) {
        window.ADI.say('No pending tasks left for today! 🎉\n\n' + renderPlannerTable(tasks));
      } else {
        window.ADI.say(`You have ${left.length} task(s) left today:\n\n` + renderPlannerTable(tasks));
      }
      return true;
    }

    // Mark task done
    const doneMatch = text.match(/^(?:mark|complete|finish)\s+(?:task\s+)?(.+?)\s+(?:as\s+)?done$/i) ||
                      text.match(/^(?:mark\s+task\s+|done\s+|complete\s+task\s+)(.+)$/i);
    if (doneMatch) {
      const target = doneMatch[1].trim().toLowerCase();
      const tasks = getPlannerTasks();
      let found = false;
      const idx = parseInt(target, 10);
      if (!isNaN(idx) && idx >= 1 && idx <= tasks.length) {
        tasks[idx - 1].done = true;
        found = tasks[idx - 1].text;
      } else {
        tasks.forEach(t => {
          if (!t.done && t.text.toLowerCase().includes(target)) {
            t.done = true;
            found = t.text;
          }
        });
      }
      if (found) {
        savePlannerTasks(tasks);
        window.ADI.say(`Marked task "${found}" as done.\n\n` + renderPlannerTable(tasks));
      } else {
        window.ADI.say(`Could not find an uncompleted task matching "${target}".\n\n` + renderPlannerTable(tasks));
      }
      return true;
    }

    // Add task / set reminder
    const addMatch = text.match(/^(?:add\s+task|add\s+to-?do|new\s+task|set\s+a?\s*reminder(?:\s+at|\s+to)?|remind\s+me\s+to)\s+(.+)$/i);
    if (addMatch) {
      const raw = addMatch[1].trim();
      const { cleanText, timeStr, dueTs } = parsePlannerTime(raw);
      const tasks = getPlannerTasks();
      const task = {
        id: Date.now(),
        text: cleanText || raw,
        timeStr: timeStr,
        dueTs: dueTs,
        done: false,
        reminded: false
      };
      tasks.push(task);
      savePlannerTasks(tasks);
      const reminderMsg = timeStr ? ` with reminder set for ${timeStr}` : '';
      window.ADI.say(`Added task: "${task.text}"${reminderMsg}.\n\n` + renderPlannerTable(tasks));
      return true;
    }

    return false;
  });
})();
// ADI's own brain: answers without Google
ADI.addHandler(text => {
  const t = text.trim().toLowerCase().replace(/\?+$/, "");
  const learned = JSON.parse(localStorage.getItem("adi-brain") || "{}");
  const lesson = text.match(/^teach (.+?)\s*=\s*(.+)$/i);
  let reply;
  if (lesson) {
    learned[lesson[1].toLowerCase().replace(/\?+$/, "")] = lesson[2];
    localStorage.setItem("adi-brain", JSON.stringify(learned));
    reply = "Learned it.";
  } else if (Object.hasOwn(learned, t)) reply = learned[t];
  else if (t === "time") reply = new Date().toLocaleTimeString();
  else if (t === "date") reply = new Date().toDateString();
  else if (/^[\d\s.+\-*\/()]+$/.test(t) && /\d\s*[+\-*\/]/.test(t)) {
    try { reply = String(Function("return " + t)()); } catch { return false; }
  }
  if (reply) ADI.say(reply);
  return Boolean(reply);
});