/* Saathi guide. General guidance only: never asks for a PIN, OTP or bank details. */

/* ---- A1: Set up ---- */
const { driver } = window.driver.js;   // the spotlight tool from Driver.js
let lang = "en";                       // language now, such as "en" or "hi"
let tour = null;                       // the tour, empty until it starts
let stuckAt = 0;                       // the step where the user got stuck

/* ---- A2: Change language ---- */
function setLang(newLang) {
  lang = newLang;
  document.documentElement.lang = newLang;

  document.querySelectorAll("[data-en]").forEach(function (el) {
    el.textContent = el.dataset[newLang] || el.dataset.en;   // missing? use English
  });

  document.querySelectorAll(".chip").forEach(function (chip) {
    chip.classList.toggle("on", chip.dataset.lang === newLang);
  });

  // if the help panel is open, show it again in the new language
  if (!document.querySelector("#stuck").classList.contains("hidden")) showStuck();
}

/* ---- C1: The steps. Each has [title, text] in every language ---- */
const steps = [
  {
    el: "#s-contact",
    en: ["Choose the person", "In your UPI app, tap the person you want to pay. Then come back here."],
    hi: ["व्यक्ति को चुनें", "अपने UPI ऐप में उस व्यक्ति को दबाएँ जिसे पैसे भेजने हैं। फिर यहाँ वापस आएँ।"],
    stuck: {
      en: [
        ["I can't find the person", "Ask them for their UPI number or QR code. Check the name before you pay."],
        ["Two people have the same name", "Check the phone number. If you are not sure, call the person first."]
      ],
      hi: [
        ["मुझे वह व्यक्ति नहीं मिल रहा", "उनसे उनका UPI नंबर या QR कोड माँगें। पैसे भेजने से पहले नाम जाँचें।"],
        ["एक ही नाम के दो लोग हैं", "फ़ोन नंबर जाँचें। पक्का न हो, तो पहले उस व्यक्ति को कॉल करें।"]
      ]
    }
  },
  {
    el: "#s-amount",
    en: ["Enter the amount", "Type how much to pay. Check the number twice."],
    hi: ["रकम लिखें", "जितने पैसे भेजने हैं, वह लिखें। रकम दो बार जाँचें।"],
    stuck: {
      en: [
        ["I typed the wrong amount", "Delete it and type it again. Do not tap Pay until it is right."],
        ["It says I don't have enough money", "Check your balance in your UPI app. You can pay less, or pay another way."]
      ],
      hi: [
        ["मैंने गलत रकम लिख दी", "उसे मिटाकर फिर से लिखें। रकम सही होने तक Pay न दबाएँ।"],
        ["लिखा है कि पैसे कम हैं", "अपने UPI ऐप में बैलेंस देखें। कम रकम भेजें, या किसी और तरीके से दें।"]
      ]
    }
  },
  {
    el: "#s-name",
    en: ["Check the name", "Is this the right person? If the name is different, do not pay."],
    hi: ["नाम जाँचें", "क्या यह सही व्यक्ति है? अगर नाम अलग है, तो पैसे न भेजें।"],
    stuck: {
      en: [
        ["The name is different", "Do not pay. Call the person and check first."],
        ["I can't see a name", "Do not pay yet. Go back in your UPI app and choose the person again."]
      ],
      hi: [
        ["नाम अलग है", "पैसे न भेजें। पहले उस व्यक्ति को कॉल करके पूछें।"],
        ["मुझे नाम नहीं दिख रहा", "अभी पैसे न भेजें। अपने UPI ऐप में पीछे जाकर व्यक्ति को फिर से चुनें।"]
      ]
    }
  },
  {
    el: null,                          // no picture, so the popup sits in the centre
    safety: true,
    en: ["Safety check", "Did a stranger ask you to pay?<br>Is someone rushing or scaring you?<br>Did they say you need your PIN to receive money?"],
    hi: ["सुरक्षा जाँच", "क्या किसी अनजान व्यक्ति ने पैसे माँगे हैं?<br>क्या कोई जल्दी करवा रहा है या डरा रहा है?<br>क्या किसी ने कहा कि पैसे पाने के लिए PIN डालना होगा?"],
    stuck: {
      en: [
        ["I am not sure", "Do not pay. Ask someone you trust first."],
        ["The caller says they are from the bank", "End the call. A bank never asks for your PIN or OTP."]
      ],
      hi: [
        ["मुझे पक्का नहीं पता", "पैसे न भेजें। पहले किसी भरोसेमंद व्यक्ति से पूछें।"],
        ["फ़ोन करने वाला खुद को बैंक का बताता है", "कॉल काट दें। बैंक कभी आपका PIN या OTP नहीं माँगता।"]
      ]
    }
  },
  {
    el: "#s-pay",
    en: ["Tap Pay", "If everything is correct, tap Pay in your UPI app."],
    hi: ["भुगतान करें", "अगर सब सही है, तो अपने UPI ऐप में Pay दबाएँ।"],
    stuck: {
      en: [
        ["The Pay button does not work", "Check that you typed an amount and that your internet is on. Then try again."],
        ["I changed my mind", "Do not tap Pay. Close your UPI app."]
      ],
      hi: [
        ["Pay बटन काम नहीं कर रहा", "देखें कि रकम लिखी है और इंटरनेट चालू है। फिर दोबारा कोशिश करें।"],
        ["मुझे अब पैसे नहीं भेजने", "Pay न दबाएँ। अपना UPI ऐप बंद कर दें।"]
      ]
    }
  },
  {
    el: "#s-pin",
    en: ["Enter your PIN", "Type your PIN only in your own UPI app. Never tell it to anyone."],
    hi: ["अपना PIN डालें", "PIN सिर्फ़ अपने UPI ऐप में डालें। किसी को भी न बताएँ।"],
    stuck: {
      en: [
        ["I forgot my PIN", "Reset it in your own UPI app. Never tell anyone your PIN."],
        ["It did not ask for a PIN", "Some small payments do not need a PIN. Check if it says Paid."]
      ],
      hi: [
        ["मैं अपना PIN भूल गया/गई", "अपने ही UPI ऐप में नया PIN बनाएँ। अपना PIN किसी को न बताएँ।"],
        ["PIN नहीं माँगा गया", "कुछ छोटे भुगतानों में PIN नहीं लगता। देखें कि भुगतान हो गया या नहीं।"]
      ]
    }
  },
  {
    el: "#s-done",
    en: ["Check the result", "Look for the word Paid. If it says Pending, do not pay again yet."],
    hi: ["नतीजा देखें", "देखें कि भुगतान हो गया या नहीं। अगर Pending लिखा है, तो अभी दोबारा पैसे न भेजें।"],
    stuck: {
      en: [
        ["It says Pending", "Do not pay again yet. Check your payment history later."],
        ["It failed, but my money is gone", "It often comes back in a few days. If not, use Help in your UPI app or ask your bank."]
      ],
      hi: [
        ["Pending लिखा है", "अभी दोबारा पैसे न भेजें। बाद में भुगतान का इतिहास देखें।"],
        ["भुगतान नहीं हुआ, पर पैसे कट गए", "पैसे अक्सर कुछ दिनों में वापस आ जाते हैं। न आएँ, तो UPI ऐप की Help में या बैंक से पूछें।"]
      ]
    }
  }
];

/* ---- C2: Button words and the spoken warning ---- */
const words = {
  en: {
    next: "Next", back: "Back", done: "Finish",
    ok: "All No – carry on", stop: "Yes to any – stop",
    warning: "Stop. Do not pay. This may be a scam.",
    stuck: "I'm stuck", question: "What is the problem?",
    none: "Something else",
    noneAnswer: "Do not pay yet. Ask someone you trust, or open Help in your own UPI app."
  },
  hi: {
    next: "आगे", back: "पीछे", done: "समाप्त",
    ok: "सब नहीं – आगे बढ़ें", stop: "एक भी हाँ – रुकें",
    warning: "रुकें। पैसे न भेजें। यह धोखा हो सकता है।",
    stuck: "मुझे मदद चाहिए", question: "क्या दिक्कत है?",
    none: "कुछ और",
    noneAnswer: "अभी पैसे न भेजें। किसी भरोसेमंद व्यक्ति से पूछें, या अपने UPI ऐप में Help खोलें।"
  }
};

function getWords() {
  return words[lang] || words.en;      // missing? use English
}

/* ---- C3: Read text aloud ---- */
const voices = { en: "en-IN", hi: "hi-IN" };             // add one for each new language

function speak(text) {
  if (!("speechSynthesis" in window)) return;            // no voice: the text still works
  speechSynthesis.cancel();                              // stop the last sentence first
  const speech = new SpeechSynthesisUtterance(text.replaceAll("<br>", " "));
  speech.lang = voices[lang] || voices.en;
  speech.rate = 0.9;                                     // a little slower than normal
  speechSynthesis.speak(speech);
}

function stopSpeaking() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

/* ---- C4: Start the guided tour ---- */
function startGuide(from = 0) {                          // 0 = the first step
  closeStop();
  document.querySelector("#stuck").classList.add("hidden");
  const w = getWords();

  tour = driver({
    popoverClass: "saathi-pop",
    showProgress: true,
    progressText: "{{current}} / {{total}}",
    nextBtnText: w.next,
    prevBtnText: w.back,
    doneBtnText: w.done,
    allowKeyboardControl: false,                         // arrow keys can't skip the safety check
    overlayClickBehavior: function () {},                // a stray tap outside does nothing
    onDestroyed: stopSpeaking,

    steps: steps.map(function (step) {
      const [title, text] = step[lang] || step.en;       // missing? use English
      const popover = { title: title, description: text };

      if (step.safety) {
        popover.showButtons = ["previous", "close"];     // no Next button here
      }
      popover.onPopoverRender = function (p) {
        if (step.safety) addSafetyButtons(p);
        addStuckButton(p);                               // every step gets this one
      };

      return {
        element: step.el || undefined,
        popover: popover,
        onHighlighted: function () { speak(title + ". " + text); }
      };
    })
  });

  tour.drive(from);
}

/* ---- C5: The two safety buttons ---- */
function addSafetyButtons(popover) {
  const w = getWords();

  const ok = document.createElement("button");
  ok.className = "btn-ok";
  ok.textContent = w.ok;
  ok.addEventListener("click", function () { tour.moveNext(); });

  const stop = document.createElement("button");
  stop.className = "btn-stop";
  stop.textContent = w.stop;
  stop.addEventListener("click", function () {
    tour.destroy();
    showStop();
  });

  popover.footer.append(ok, stop);
}

/* ---- C6: The red stop panel ---- */
function showStop() {
  const panel = document.querySelector("#stop");
  panel.classList.remove("hidden");
  panel.scrollIntoView({ block: "center" });
  speak(getWords().warning);
}

function closeStop() {
  document.querySelector("#stop").classList.add("hidden");
  stopSpeaking();
}

/* ---- D: "I'm stuck" help ---- */

// D1: put the button inside the popup
function addStuckButton(popover) {
  const btn = document.createElement("button");
  btn.className = "btn-stuck";
  btn.textContent = getWords().stuck;
  btn.addEventListener("click", function () {
    stuckAt = tour.getActiveIndex();   // remember the step first
    tour.destroy();                    // then close the tour
    showStuck();
  });
  popover.footer.append(btn);
}

// D2: show the problems for that step as big buttons
function showStuck() {
  const w = getWords();
  const step = steps[stuckAt];
  const problems = (step.stuck[lang] || step.stuck.en).concat([[w.none, w.noneAnswer]]);

  const list = document.querySelector("#stuck-list");
  list.textContent = "";               // clear the old buttons
  problems.forEach(function ([problem, answer]) {
    const btn = document.createElement("button");
    btn.className = "big ghost";
    btn.textContent = problem;
    btn.addEventListener("click", function () { showAnswer(problem, answer); });
    list.append(btn);
  });

  document.querySelector("#stuck-title").textContent = w.question;
  document.querySelector("#stuck-answer").classList.add("hidden");
  list.classList.remove("hidden");

  const panel = document.querySelector("#stuck");
  panel.classList.remove("hidden");
  panel.scrollIntoView({ block: "center" });
  speak(w.question);
}

// D3: swap the list for one answer, and read it aloud
function showAnswer(problem, answer) {
  document.querySelector("#stuck-title").textContent = problem;
  document.querySelector("#stuck-text").textContent = answer;
  document.querySelector("#stuck-list").classList.add("hidden");
  document.querySelector("#stuck-answer").classList.remove("hidden");
  speak(answer);
}

// D4: open the tour again at the same step
function backToStep() {
  startGuide(stuckAt);
}

/* ---- A3: Start in the phone's language if we have it, or English ---- */
const phoneLang = navigator.language.slice(0, 2);        // "hi-IN" becomes "hi"
setLang(words[phoneLang] ? phoneLang : "en");
