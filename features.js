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