const { driver } = window.driver.js;   
let lang = "en";                       
let tour = null;                       
let stuckAt = 0;
const showUnchecked = true;


function t(english) {
  return languages[lang].text[english] || english;
}

function setLang(newLang) {
  lang = newLang;
  document.documentElement.lang = newLang;

  document.querySelectorAll("[data-en]").forEach(function (el) {
    el.textContent = t(el.dataset.en);
  });

  document.querySelectorAll(".chip").forEach(function (chip) {
    chip.classList.toggle("on", chip.dataset.lang === newLang);
  });

  
  document.querySelector("#unchecked").classList.toggle("hidden", languages[newLang].checked);

  if (!document.querySelector("#stuck").classList.contains("hidden")) showStuck();
}

function canUse(code) {
  return code in languages && (languages[code].checked || showUnchecked);
}

function makeLanguageButtons() {
  const box = document.querySelector(".lang");
  box.textContent = "";
  Object.keys(languages).filter(canUse).forEach(function (code) {
    const btn = document.createElement("button");
    btn.className = "chip";
    btn.lang = code;
    btn.dataset.lang = code;
    btn.textContent = languages[code].name;
    btn.addEventListener("click", function () { setLang(code); });
    box.append(btn);
  });
}

const steps = [
  {
    id: "contact",
    el: "#s-contact",
    title: "Choose the person",
    text: ["In your UPI app, tap the person you want to pay. Then come back here."],
    stuck: [
      ["I can't find the person", "Ask them to show their QR code. Then tap Scan in your UPI app."],
      ["The QR code won't scan", "Hold the phone still, a little further away, in good light."]
    ]
  },
  {
    id: "amount",
    el: "#s-amount",
    title: "Enter the amount",
    text: ["Type how much to pay. Check the number twice."],
    stuck: [
      ["I typed the wrong amount", "Delete it and type it again. Do not tap Pay until it is right."],
      ["I'm not sure how much to pay", "Ask the person again. Do not guess."]
    ]
  },
  {
    id: "name",
    el: "#s-name",
    title: "Check the name",
    text: ["Is this the right person? If the name is different, do not pay."],
    stuck: [
      ["The name is different", "Do not pay. Check with the person first."],
      ["I can't see any name", "Do not pay yet. Go back and check the number or QR code."]
    ]
  },
  {
    id: "safety",
    el: null,                          
    safety: true,
    title: "Safety check",
    text: [
      "Did a stranger ask you to pay?",
      "Is someone rushing or scaring you?",
      "Did they say you need your PIN to receive money?"
    ],
    stuck: [
      ["Someone on the phone is telling me what to do", "Hang up. A real bank never asks you to pay or share your PIN on a call."],
      ["They say I must enter my PIN to get money", "That is a scam. You never need your PIN to receive money."]
    ]
  },
  {
    id: "pay",
    el: "#s-pay",
    title: "Tap Pay",
    text: ["If everything is correct, tap Pay in your UPI app."],
    stuck: [
      ["It asks me to approve a request I didn't send", "Tap Decline. Approving a request sends money out of your account."],
      ["Nothing happens when I tap Pay", "Check your internet and wait a moment. Do not tap many times."]
    ]
  },
  {
    id: "pin",
    el: "#s-pin",
    title: "Enter your PIN",
    text: ["Type your PIN only in your own UPI app. Never tell it to anyone."],
    stuck: [
      ["I forgot my PIN", "Use 'Forgot UPI PIN' in your own app, or ask your bank. Never let anyone else do it."],
      ["I typed the wrong PIN", "Try again slowly. After a few wrong tries, the app may block payments for a while."]
    ]
  },
  {
    id: "done",
    el: "#s-done",
    title: "Check the result",
    text: ["Look for the word Paid. If it says Pending, do not pay again yet."],
    stuck: [
      ["It says Pending", "Do not pay again. Wait, then check your app's history later."],
      ["It says Failed but money left my account", "It usually comes back by itself in a few days. If not, use UPI Help in your app."],
      ["The person says they didn't get it", "Check your history says Paid. Show them the transaction number."]
    ]
  }
];

const words = {
  next: "Next",
  back: "Back",
  done: "Finish",
  ok: "All No – carry on",
  stop: "Yes to any – stop",
  warning: "Stop. Do not pay. This may be a scam.",
  stuck: "I'm stuck",
  question: "What is the problem?",
  none: "My problem is not here",
  noneAnswer: "Do not pay yet. Ask someone in your family, or open UPI Help in your own app."
};

function speak(text) {
  if (!("speechSynthesis" in window)) return;            // no voice: the text still works
  speechSynthesis.cancel();                              // stop the last sentence first
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = languages[lang].voice;
  speech.rate = 0.9;                                     // a little slower than normal
  speechSynthesis.speak(speech);
}

function stopSpeaking() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

function saveStep(id) {
  localStorage.setItem("saathi-step", id);
  localStorage.setItem("saathi-time", Date.now());       // when it was saved
}

function forgetStep() {
  localStorage.removeItem("saathi-step");
  localStorage.removeItem("saathi-time");
}

function startGuide(from = 0) {                          // 0 = the first step
  closeStop();
  document.querySelector("#stuck").classList.add("hidden");

  tour = driver({
    popoverClass: "saathi-pop",
    showProgress: true,
    progressText: "{{current}} / {{total}}",
    nextBtnText: t(words.next),
    prevBtnText: t(words.back),
    doneBtnText: t(words.done),
    allowKeyboardControl: false,                         // arrow keys can't skip the safety check
    overlayClickBehavior: function () {},                // a stray tap outside does nothing
    onDestroyed: stopSpeaking,

    steps: steps.map(function (step) {
      const title = t(step.title);
      const lines = step.text.map(t);                    // translate each line
      const popover = { title: title, description: lines.join("<br>") };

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
        onHighlighted: function () {
          speak(title + ". " + lines.join(" "));
          if (step.id === "done") forgetStep();          // finished, nothing to resume
          else saveStep(step.id);
        }
      };
    })
  });

  tour.drive(from);
}

function addSafetyButtons(popover) {
  const ok = document.createElement("button");
  ok.className = "btn-ok";
  ok.textContent = t(words.ok);
  ok.addEventListener("click", function () { tour.moveNext(); });

  const stop = document.createElement("button");
  stop.className = "btn-stop";
  stop.textContent = t(words.stop);
  stop.addEventListener("click", function () {
    tour.destroy();
    showStop();
  });

  popover.footer.append(ok, stop);
}

function showStop() {
  forgetStep();                                          // never carry on with a possible scam
  const panel = document.querySelector("#stop");
  panel.classList.remove("hidden");
  panel.scrollIntoView({ block: "center" });
  speak(t(words.warning));
}

function closeStop() {
  document.querySelector("#stop").classList.add("hidden");
  stopSpeaking();
}

// D1: put the button inside the popup
function addStuckButton(popover) {
  const btn = document.createElement("button");
  btn.className = "btn-stuck";
  btn.textContent = t(words.stuck);
  btn.addEventListener("click", function () {
    stuckAt = tour.getActiveIndex();   // remember the step first
    tour.destroy();                    // then close the tour
    showStuck();
  });
  popover.footer.append(btn);
}

// D2: show the problems for that step as big buttons
function showStuck() {
  const problems = steps[stuckAt].stuck.concat([[words.none, words.noneAnswer]]);

  const list = document.querySelector("#stuck-list");
  list.textContent = "";               // clear the old buttons
  problems.forEach(function ([problem, answer]) {
    const btn = document.createElement("button");
    btn.className = "big ghost";
    btn.textContent = t(problem);
    btn.addEventListener("click", function () { showAnswer(problem, answer); });
    list.append(btn);
  });

  document.querySelector("#stuck-title").textContent = t(words.question);
  document.querySelector("#stuck-answer").classList.add("hidden");
  list.classList.remove("hidden");

  const panel = document.querySelector("#stuck");
  panel.classList.remove("hidden");
  panel.scrollIntoView({ block: "center" });
  speak(t(words.question));
}

// D3: swap the list for one answer, and read it aloud
function showAnswer(problem, answer) {
  document.querySelector("#stuck-title").textContent = t(problem);
  document.querySelector("#stuck-text").textContent = t(answer);
  document.querySelector("#stuck-list").classList.add("hidden");
  document.querySelector("#stuck-answer").classList.remove("hidden");
  speak(t(answer));
}

// D4: open the tour again at the same step
function backToStep() {
  startGuide(stuckAt);
}

makeLanguageButtons();
const phoneLang = navigator.language.slice(0, 2);        // "hi-IN" becomes "hi"
setLang(canUse(phoneLang) ? phoneLang : "en");

if (location.hash === "#translate") {
  const tool = document.createElement("script");
  tool.src = "translate.js";
  document.body.append(tool);
}
