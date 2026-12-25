// collect every English sentence in Saathi, once each
function allEnglish() {
  const list = [];
  document.querySelectorAll("[data-en]").forEach(function (el) { list.push(el.dataset.en); });
  steps.forEach(function (step) { list.push(step.title, step.text, step.stuck); });
  list.push(Object.values(words));
  return [...new Set(list.flat(Infinity))];
}

async function makeTranslation(code, show) {
  if (!("Translator" in self)) return show("Please open this page in Chrome on a computer.");

  const pair = { sourceLanguage: "en", targetLanguage: code };
  if (await Translator.availability(pair) === "unavailable") return show("Chrome can't translate into: " + code);

  show("Getting the model ready. The first time can take a few minutes...");
  const translator = await Translator.create(pair);

  const old = languages[code] ? languages[code].text : {};
  const text = {};
  for (const english of allEnglish()) {
    text[english] = old[english] || await translator.translate(english);   // keep lines already checked
  }

  const name = new Intl.DisplayNames([code], { type: "language" }).of(code);
  const block = { name: name, voice: code + "-IN", checked: false, text: text };
  show("  " + code + ": " + JSON.stringify(block, null, 2) + ",");
}

const box = document.createElement("section");
box.className = "stuck";
box.innerHTML = `
  <h2>Translation tool</h2>
  <label for="tool-code">Language code, such as mr, ta or bn</label>
  <input id="tool-code" size="4" maxlength="3" value="mr">
  <button type="button" class="big" id="tool-go">Translate</button>
  <textarea id="tool-out" rows="12" style="width:100%" readonly></textarea>`;
document.querySelector(".app").prepend(box);

document.querySelector("#tool-go").addEventListener("click", function () {
  const show = function (message) { document.querySelector("#tool-out").value = message; };
  const code = document.querySelector("#tool-code").value.trim().toLowerCase();
  makeTranslation(code, show).catch(function (error) { show("Something went wrong: " + error.message); });
});
