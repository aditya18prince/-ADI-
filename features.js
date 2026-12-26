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

  // Password persistence handler (Security Policy: Never store or read passwords/keys)
  window.ADI.addHandler(function(text) {
    const lower = text.toLowerCase();
    if (lower.includes('password') || lower.includes('passwords') || lower.includes('key')) {
      window.ADI.say('Security restriction: Passwords and keys cannot be stored or read.');
      return true;
    }
    return false;
  });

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
      // Capitalize each word nicely for Google Fonts query, or keep standard encoding
      const formattedFontName = fontNameRaw.split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const urlEncodedName = fontNameRaw.split(/\s+/).join('+');

      // Dynamically load Google Font via stylesheet
      let fontLink = document.getElementById('adi-dynamic-font-link');
      if (!fontLink) {
        fontLink = document.createElement('link');
        fontLink.id = 'adi-dynamic-font-link';
        fontLink.rel = 'stylesheet';
        document.head.appendChild(fontLink);
      }
      fontLink.href = `https://fonts.googleapis.com/css2?family=${urlEncodedName}&display=swap`;

      // Apply to whole page including inputs and buttons via comprehensive CSS override rule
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

      // Show sample "hlo i am ADI" in it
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

  // Live status panel and memory viewer interface feature handler
  window.ADI.addHandler(function(text) {
    const lower = text.toLowerCase();
    if (lower.includes('status') || lower.includes('panel') || lower.includes('memory viewer') || lower.includes('viewer')) {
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

  // Create Live Status Panel & Memory Viewer UI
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

  // Add a persistent Voice Command button to document.body
  const voiceBtn = document.createElement('button');
  voiceBtn.id = 'adi-voice-btn';
  voiceBtn.innerHTML = '🎤 Voice Command';
  voiceBtn.style.cssText = 'position:fixed;bottom:20px;left:20px;background:#007bff;color:#fff;border:none;padding:10px 16px;border-radius:20px;cursor:pointer;z-index:10000;font-family:sans-serif;box-shadow:0 2px 8px rgba(0,0,0,0.2);';
  
  voiceBtn.onmouseover = function () { voiceBtn.style.background = '#0056b3'; };
  voiceBtn.onmouseout = function () { voiceBtn.style.background = '#007bff'; };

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

    voiceBtn.textContent = 'Listening...';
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
      voiceBtn.textContent = '🎤 Voice Command';
      voiceBtn.style.background = '#007bff';
    };

    try {
      recognition.start();
    } catch (e) {
      window.ADI.say('Could not start voice recognition.');
      voiceBtn.textContent = '🎤 Voice Command';
      voiceBtn.style.background = '#007bff';
    }
  };

  document.body.appendChild(voiceBtn);
})();