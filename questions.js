var questions = [];
var i = 0;
var count = 0;
var score = 0;
var Ansgiven = [];
var previousQuestionIndex = null;
var topicName = "";
const submitSound = document.getElementById("submit-sound");

const uniqueKey = "G6_One amount as percent of other word problems";

// ─── LocalStorage helpers ─────────────────────────────────────────────────────
function saveToLocalStorage(key, value) {
  let storageData = JSON.parse(localStorage.getItem(uniqueKey)) || {};
  storageData[key] = value;
  localStorage.setItem(uniqueKey, JSON.stringify(storageData));
}
function answersMatch(given, correct) {
  const g = given.toLowerCase().trim();
  const c = correct.toLowerCase().trim();
  if (g === c) return true;
  // numeric equivalence: "1.50" === "1.5", "1.500" === "1.5"
  const gNum = parseFloat(g);
  const cNum = parseFloat(c);
  if (!isNaN(gNum) && !isNaN(cNum)) return gNum === cNum;
  return false;
}
function getFromLocalStorage(key) {
  let storageData = JSON.parse(localStorage.getItem(uniqueKey)) || {};
  return storageData[key];
}

// ─── Fetch questions ──────────────────────────────────────────────────────────
fetch("questions.json")
  .then((response) => response.json())
  .then((data) => {
    const urlParams = new URLSearchParams(window.location.search);
    topicName = urlParams.get("topic");

    const selectedTopic = data.topics.find((t) => t.heading === topicName);

    if (selectedTopic) {
      questions = selectedTopic.questions;
      count = questions.length;

      const savedAnswers = getFromLocalStorage("Ansgiven");
      if (
        savedAnswers &&
        Array.isArray(savedAnswers) &&
        savedAnswers.length === count
      ) {
        Ansgiven = savedAnswers;
      } else {
        Ansgiven = new Array(count).fill(null);
      }

      saveToLocalStorage(topicName + "_totalQuestions", count);
      document.getElementById("heading").innerText = topicName || "PS";

      const savedIndex = getFromLocalStorage("currentQuestionIndex");
      if (
        savedIndex !== undefined &&
        savedIndex !== null &&
        savedIndex < count
      ) {
        i = savedIndex;
      }

      loadButtons();
      loadQuestion(i);

      const existingTopics = getFromLocalStorage("topics") || [];
      if (!existingTopics.find((t) => t.heading === topicName)) {
        existingTopics.push(selectedTopic);
        saveToLocalStorage("topics", existingTopics);
      }
    } else {
      document.getElementById("heading").innerText = "Topic not found";
      document.getElementById("buttonContainer").innerHTML =
        "No questions available for this topic.";
    }
  });

// ─── Question buttons ─────────────────────────────────────────────────────────
function loadButtons() {
  var buttonContainer = document.getElementById("buttonContainer");
  buttonContainer.innerHTML = "";
  for (var j = 0; j < questions.length; j++) {
    var btn = document.createElement("button");
    btn.className = "btnButton btn smallbtn";
    btn.innerHTML = "Q" + (j + 1);
    btn.setAttribute("onclick", "abc(" + (j + 1) + ")");
    if (getFromLocalStorage(topicName + "_completed")) {
      btn.classList.add("disabled-btn");
      btn.disabled = true;
    }
    buttonContainer.appendChild(btn);
  }
  updateButtonStyles();
}

// ─── Render fraction in question text ────────────────────────────────────────
function renderQuestionText(questionParts, questionElement) {
  questionElement.innerHTML = "";
  questionParts.forEach((part) => {
    if (typeof part === "string") {
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = part;
      if (part.includes("<") && part.includes(">")) {
        while (tempDiv.firstChild)
          questionElement.appendChild(tempDiv.firstChild);
      } else {
        questionElement.appendChild(document.createTextNode(part));
      }
    } else if (part.fraction) {
      const { whole, numerator, denominator } = part.fraction;
      const span = document.createElement("span");
      span.className = "mixed-fraction";
      if (whole !== undefined && whole !== "") {
        span.innerHTML = `
          <span class="whole">${whole}</span>
          <span class="fraction">
            <span class="numerator">${numerator}</span>
            <span class="denominator">${denominator}</span>
          </span>`;
      } else {
        span.innerHTML = `
          <span class="whole">&nbsp;</span>
          <span class="fraction">
            <span class="numerator">${numerator}</span>
            <span class="denominator">${denominator}</span>
          </span>`;
      }
      questionElement.appendChild(span);
    }
  });
}

// ─── Main question loader ─────────────────────────────────────────────────────
function loadQuestion(index) {
  var randomQuestion = questions[index];
  if (!randomQuestion) {
    console.error("No question found at index:", index);
    return;
  }

  var questionElement = document.getElementById("question");
  var optionsElement = document.getElementById("options");
  optionsElement.innerHTML = "";

  // Show question image
  var picDiv = document.getElementById("picdiv");
  picDiv.innerHTML = "";
  if (randomQuestion.image) {
    document.querySelector(".question-image-area").style.display = "block";
    picDiv.style.display = "flex";
    document.querySelector(".question-content").style.display = "flex";
    var img = document.createElement("img");
    img.src = randomQuestion.image;
    img.alt = "Question Image";
    img.style.cssText =
      "max-width:100%;max-height:300px;object-fit:contain;border-radius:8px;";
    picDiv.appendChild(img);
  } else {
    picDiv.style.display = "none";
    document.querySelector(".question-image-area").style.display = "none";
    document.querySelector(".question-content").style.display = "block";
  }

  // ── DIAGRAM question ──────────────────────────────────────────────────────
  if (randomQuestion.diagram) {
    if (Array.isArray(randomQuestion.question)) {
      renderQuestionText(randomQuestion.question, questionElement);
    } else {
      questionElement.innerHTML = randomQuestion.question;
    }
    loadDiagramQuestion(randomQuestion, optionsElement, index);

    // ── INPUT question ────────────────────────────────────────────────────────
  } else if (randomQuestion.input && Array.isArray(randomQuestion.input)) {
    questionElement.innerHTML = "";
    loadInputQuestion(randomQuestion, optionsElement, index);

    // ══════════════════════════════════════════════════════════════════════════
    // ── NEW TYPE: chain-fraction ──────────────────────────────────────────────
  } else if (randomQuestion.type === "chain-fraction") {
    if (Array.isArray(randomQuestion.question)) {
      renderQuestionText(randomQuestion.question, questionElement);
    } else {
      questionElement.innerHTML = randomQuestion.question;
    }
    loadChainFractionQuestion(randomQuestion, optionsElement, index);

    // ── NEW TYPE: fraction-to-percent ─────────────────────────────────────────
  } else if (randomQuestion.type === "fraction-to-percent") {
    if (Array.isArray(randomQuestion.question)) {
      renderQuestionText(randomQuestion.question, questionElement);
    } else {
      questionElement.innerHTML = randomQuestion.question;
    }
    loadFractionToPercentQuestion(randomQuestion, optionsElement, index);

    // ── NEW TYPE: division ────────────────────────────────────────────────────
  } else if (randomQuestion.type === "division") {
    if (Array.isArray(randomQuestion.question)) {
      renderQuestionText(randomQuestion.question, questionElement);
    } else {
      questionElement.innerHTML = randomQuestion.question;
    }
    loadDivisionQuestion(randomQuestion, optionsElement, index);

    // ── NEW TYPE: addition ────────────────────────────────────────────────────
  } else if (randomQuestion.type === "addition") {
    if (Array.isArray(randomQuestion.question)) {
      renderQuestionText(randomQuestion.question, questionElement);
    } else {
      questionElement.innerHTML = randomQuestion.question;
    }
    loadAdditionQuestion(randomQuestion, optionsElement, index);

    // ── NEW TYPE: subtraction ─────────────────────────────────────────────────
  } else if (randomQuestion.type === "subtraction") {
    if (Array.isArray(randomQuestion.question)) {
      renderQuestionText(randomQuestion.question, questionElement);
    } else {
      questionElement.innerHTML = randomQuestion.question;
    }
    loadSubtractionQuestion(randomQuestion, optionsElement, index);

    // ── NEW TYPE: multiply ────────────────────────────────────────────────────
  } else if (randomQuestion.type === "multiply") {
    if (Array.isArray(randomQuestion.question)) {
      renderQuestionText(randomQuestion.question, questionElement);
    } else {
      questionElement.innerHTML = randomQuestion.question;
    }
    loadMultiplyQuestion(randomQuestion, optionsElement, index);

    // ── NEW TYPE: multiply-input ──────────────────────────────────────────────
  } else if (randomQuestion.type === "multiply-input") {
    if (Array.isArray(randomQuestion.question)) {
      renderQuestionText(randomQuestion.question, questionElement);
    } else {
      questionElement.innerHTML = randomQuestion.question;
    }
    loadMultiplyInputQuestion(randomQuestion, optionsElement, index);

    // ── NEW TYPE: table ───────────────────────────────────────────────────────
  } else if (randomQuestion.type === "table") {
    if (Array.isArray(randomQuestion.question)) {
      renderQuestionText(randomQuestion.question, questionElement);
    } else {
      questionElement.innerHTML = randomQuestion.question;
    }
    loadTableQuestion(randomQuestion, optionsElement, index);

    // ── NEW TYPE: drop-down ───────────────────────────────────────────────────
  } else if (randomQuestion.type === "drop-down") {
    if (Array.isArray(randomQuestion.question)) {
      renderQuestionText(randomQuestion.question, questionElement);
    } else {
      questionElement.innerHTML = randomQuestion.question;
    }
    loadDropDownQuestion(randomQuestion, optionsElement, index);

    // ── MCQ question ──────────────────────────────────────────────────────────
  } else {
    if (Array.isArray(randomQuestion.question)) {
      renderQuestionText(randomQuestion.question, questionElement);
    } else {
      questionElement.innerHTML = randomQuestion.question;
    }
    loadOptionQuestion(randomQuestion, optionsElement, index);
  }

  updateButtonVisibility();
  updateButtonStyles();
  updateButtonText();
}

// ═══════════════════════════════════════════════════════════════════════════════
//  DIAGRAM QUESTION  (original — unchanged)
// ═══════════════════════════════════════════════════════════════════════════════

function buildDiagramHTML(d) {
  const op = d.op || "×";
  const aid = d.arrowId;
  let slotIdx = 0;
  const slots = d.slots || [];

  function slot(value, id, tx, ty, anchor, fontSize, rx, ry, rw, rh, iw, ih) {
    if (value !== "") {
      return `<text x="${tx}" y="${ty}" text-anchor="${anchor}" font-size="${fontSize}" font-weight="bold" fill="#111">${value}</text>`;
    } else {
      const sid = slots[slotIdx++] || id;
      return `
      <rect id="rect-${sid}" x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="8" ry="8" fill="white" stroke="#444" stroke-width="3"/>
      <foreignObject x="${rx}" y="${ry}" width="${rw}" height="${rh}">
        <div xmlns="http://www.w3.org/1999/xhtml" style="width:${rw}px;height:${rh}px;display:flex;align-items:center;justify-content:center;">
          <input type="text" id="${sid}" class="diagram-input answer-input" autocomplete="off"
            style="width:${iw}px;height:${ih}px;border:none;outline:none;font-size:${fontSize}px;font-weight:bold;text-align:center;background:transparent;"/>
        </div>
      </foreignObject>`;
    }
  }

  function labelSlot(value, fallbackId, tx, ty, anchor, rx, ry) {
    if (value !== "") {
      return `<text x="${tx}" y="${ty}" text-anchor="${anchor}" font-size="20" font-weight="bold" fill="#222">${op} ${value}</text>`;
    } else {
      const sid = slots[slotIdx++] || fallbackId;
      return `
      <text x="202" y="${ty}" text-anchor="end" font-size="22" font-weight="bold" fill="#222">${op}</text>
      <rect id="rect-${sid}" x="207" y="${ry}" width="65" height="42" rx="7" ry="7" fill="white" stroke="#444" stroke-width="3"/>
      <foreignObject x="207" y="${ry}" width="65" height="42">
        <div xmlns="http://www.w3.org/1999/xhtml" style="width:65px;height:42px;display:flex;align-items:center;justify-content:center;">
          <input type="text" id="${sid}" class="diagram-input answer-input" autocomplete="off"
            style="width:55px;height:34px;border:none;outline:none;font-size:22px;font-weight:bold;text-align:center;background:transparent;"/>
        </div>
      </foreignObject>`;
    }
  }

  const fracNumSVG = slot(
    d.fracNum,
    "fn",
    58,
    85,
    "middle",
    62,
    12,
    38,
    80,
    60,
    70,
    48,
  );
  const fracDenSVG = slot(
    d.fracDen,
    "fd",
    58,
    170,
    "middle",
    62,
    12,
    125,
    80,
    60,
    70,
    48,
  );
  const topSVG = labelSlot(d.topLabel, "tl", 245, 22, "middle", 180, 2);
  const botSVG = labelSlot(d.botLabel, "bl", 245, 218, "middle", 180, 198);
  const resNumSVG = slot(
    d.resNum,
    "rn",
    432,
    85,
    "middle",
    62,
    390,
    38,
    80,
    60,
    70,
    48,
  );
  const resDenSVG = slot(
    d.resDen,
    "rd",
    432,
    170,
    "middle",
    62,
    390,
    116,
    80,
    60,
    70,
    48,
  );

  return `
  <div style="display:flex;justify-content:center;align-items:center;">
    <svg width="520" height="230" viewBox="0 0 520 230" style="overflow:visible;max-width:100%;">
      <defs>
        <marker id="atop-${aid}" markerWidth="10" markerHeight="10" refX="9" refY="3.5" orient="auto">
          <path d="M0,0 L0,7 L10,3.5 z" fill="#333"/>
        </marker>
        <marker id="abot-${aid}" markerWidth="10" markerHeight="10" refX="9" refY="3.5" orient="auto">
          <path d="M0,0 L0,7 L10,3.5 z" fill="#333"/>
        </marker>
      </defs>
      ${fracNumSVG}
      <line x1="12" y1="103" x2="104" y2="103" stroke="#111" stroke-width="5"/>
      ${fracDenSVG}
      <text x="245" y="128" text-anchor="middle" font-size="52" font-weight="bold" fill="#222">=</text>
      ${topSVG}
      <path d="M 108 78 Q 255 28 388 78" stroke="#333" stroke-width="2.8" fill="none" marker-end="url(#atop-${aid})"/>
      <path d="M 108 155 Q 255 205 388 155" stroke="#333" stroke-width="2.8" fill="none" marker-end="url(#abot-${aid})"/>
      ${botSVG}
      ${resNumSVG}
      <line x1="390" y1="108" x2="475" y2="108" stroke="#444" stroke-width="4"/>
      ${resDenSVG}
    </svg>
  </div>`;
}

function styleDiagramInput(elId, isCorrect) {
  const color = isCorrect ? "#4CAF50" : "#f44336";
  const bg = isCorrect ? "#d4edda" : "#f8d7da";
  const txt = isCorrect ? "#155724" : "#721c24";
  const el = document.getElementById(elId);
  if (!el) return;
  el.style.background = bg;
  el.style.color = txt;
  const fo = el.closest("foreignObject");
  if (fo) {
    let prev = fo.previousElementSibling;
    while (prev) {
      if (prev.tagName.toLowerCase() === "rect") {
        prev.setAttribute("stroke", color);
        prev.setAttribute("fill", bg);
        break;
      }
      prev = prev.previousElementSibling;
    }
  } else {
    el.style.borderColor = color;
  }
}

function loadDiagramQuestion(randomQuestion, optionsElement, index) {
  optionsElement.style.display = "flex";
  optionsElement.style.flexDirection = "column";
  optionsElement.style.alignItems = "center";
  optionsElement.classList.add("input-question");

  const d = randomQuestion.diagram;

  const diagramWrapper = document.createElement("div");
  diagramWrapper.className = "diagram-wrapper";
  diagramWrapper.innerHTML = buildDiagramHTML(d);
  optionsElement.appendChild(diagramWrapper);

  if (randomQuestion.hcf && randomQuestion.hcfId) {
    const hcfDiv = document.createElement("div");
    hcfDiv.style.cssText =
      "display:flex;align-items:center;gap:12px;margin-top:18px;font-size:1.6em;font-weight:900;";

    if (randomQuestion.hcfFixed) {
      hcfDiv.innerHTML = `<span style="font-style:italic;font-weight:900;">HCF =</span>
        <span style="font-weight:900;">${randomQuestion.hcfFixed}</span>`;
    } else {
      hcfDiv.innerHTML = `
        <span style="font-style:italic;font-weight:900;">HCF =</span>
        <input type="text" id="${randomQuestion.hcfId}" class="answer-input"
          style="width:65px;height:55px;border:3px solid #444;border-radius:8px;font-size:1em;font-weight:bold;text-align:center;outline:none;"
          autocomplete="off"/>`;
    }
    optionsElement.appendChild(hcfDiv);
  }

  optionsElement.querySelectorAll(".answer-input").forEach((input) => {
    input.addEventListener("input", handleInputAnswerChange);
    input.addEventListener("keyup", (e) => {
      if (e.key === "Enter") checkAnswer();
    });
  });

  const prev = Ansgiven[index];
  if (prev && Array.isArray(prev)) {
    const allInputs = optionsElement.querySelectorAll(".answer-input");
    allInputs.forEach((input, idx) => {
      if (prev[idx] !== undefined) input.value = prev[idx];
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  INPUT QUESTION  (original — unchanged)
// ═══════════════════════════════════════════════════════════════════════════════
function loadInputQuestion(randomQuestion, optionsElement, index) {
  optionsElement.innerHTML = "";
  optionsElement.style.display = "flex";
  optionsElement.style.flexDirection = "column";
  optionsElement.style.alignItems = "center";
  optionsElement.classList.add("input-question");

  var questionContainer = document.createElement("div");
  questionContainer.className = "question-container";
  questionContainer.style.cssText =
    "display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:5px;font-size:1.5em;text-align:center;";

  let inputIndex = 0;

  if (Array.isArray(randomQuestion.question)) {
    randomQuestion.question.forEach((part) => {
      if (typeof part === "string") {
        let stringParts = part.split("______");
        stringParts.forEach((stringPart, idx) => {
          if (stringPart) {
            if (stringPart.includes("<br>")) {
              let brParts = stringPart.split("<br>");
              brParts.forEach((brPart, brIdx) => {
                if (brPart.trim()) {
                  let span = document.createElement("span");
                  span.innerHTML = brPart;
                  questionContainer.appendChild(span);
                }
                if (brIdx < brParts.length - 1) {
                  questionContainer.appendChild(document.createElement("br"));
                  let lb = document.createElement("div");
                  lb.style.cssText = "flex-basis:100%;height:0;";
                  questionContainer.appendChild(lb);
                }
              });
            } else {
              let span = document.createElement("span");
              span.innerHTML = stringPart;
              questionContainer.appendChild(span);
            }
          }
          if (
            idx < stringParts.length - 1 &&
            inputIndex < randomQuestion.input.length
          ) {
            addInputField(questionContainer, randomQuestion.input[inputIndex]);
            inputIndex++;
          }
        });
      } else if (part.fraction) {
        const { whole, numerator, denominator } = part.fraction;
        const span = document.createElement("span");
        span.className = "mixed-fraction";
        const wholeSpan = document.createElement("span");
        wholeSpan.className = "whole";
        const fractionSpan = document.createElement("span");
        fractionSpan.className = "fraction";
        const numeratorSpan = document.createElement("span");
        numeratorSpan.className = "numerator";
        const denominatorSpan = document.createElement("span");
        denominatorSpan.className = "denominator";

        if (whole === "______") {
          wholeSpan.innerHTML = "";
          wholeSpan.appendChild(
            createInputElement(randomQuestion.input[inputIndex]),
          );
          inputIndex++;
        } else {
          wholeSpan.innerHTML = whole ? whole : "&nbsp;";
        }
        if (numerator === "______") {
          numeratorSpan.appendChild(
            createInputElement(randomQuestion.input[inputIndex]),
          );
          inputIndex++;
        } else {
          numeratorSpan.innerHTML = numerator;
        }
        if (denominator === "______") {
          denominatorSpan.appendChild(
            createInputElement(randomQuestion.input[inputIndex]),
          );
          inputIndex++;
        } else {
          denominatorSpan.innerHTML = denominator;
        }

        fractionSpan.appendChild(numeratorSpan);
        fractionSpan.appendChild(denominatorSpan);
        span.appendChild(wholeSpan);
        span.appendChild(fractionSpan);
        questionContainer.appendChild(span);
      }
    });
  } else {
    let brParts = randomQuestion.question.split("<br>");
    brParts.forEach((brPart, brIdx) => {
      if (brPart.trim()) {
        let stringParts = brPart.split("______");
        stringParts.forEach((part, idx) => {
          if (part) {
            let span = document.createElement("span");
            span.innerHTML = part;
            questionContainer.appendChild(span);
          }
          if (
            idx < stringParts.length - 1 &&
            inputIndex < randomQuestion.input.length
          ) {
            addInputField(questionContainer, randomQuestion.input[inputIndex]);
            inputIndex++;
          }
        });
      }
      if (brIdx < brParts.length - 1) {
        questionContainer.appendChild(document.createElement("br"));
        let lb = document.createElement("div");
        lb.style.cssText = "flex-basis:100%;height:0;";
        questionContainer.appendChild(lb);
      }
    });
  }

  optionsElement.appendChild(questionContainer);

  var prev = Ansgiven[index];
  if (prev && Array.isArray(prev)) {
    let inputs = questionContainer.querySelectorAll(".answer-input");
    inputs.forEach((input, idx) => {
      if (prev[idx] !== undefined) input.value = prev[idx];
    });
  }
}

function addInputField(container, inputField) {
  container.appendChild(createInputElement(inputField));
}

function createInputElement(inputField) {
  let el = document.createElement("input");
  el.type = "text";
  el.className = "answer-input";
  el.style.cssText =
    "padding:8px;font-size:1em;border:2px solid #ccc;border-radius:6px;text-align:center;width:85px;max-width:300px;";
  el.addEventListener("input", handleInputAnswerChange);
  el.addEventListener("input", function () {
    this.style.width = "80px";
    if (this.scrollWidth > 80) {
      this.style.width = this.scrollWidth + 10 + "px";
    }
  });
  return el;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  MCQ QUESTION  (original — unchanged)
// ═══════════════════════════════════════════════════════════════════════════════
function loadOptionQuestion(randomQuestion, optionsElement, index) {
  var hasImageOptions = randomQuestion.options.some((o) => o.image);
  var hasTextOnlyOptions = randomQuestion.options.every((o) => !o.image);

  if (hasImageOptions) {
    optionsElement.style.display = "grid";
    optionsElement.style.gridTemplateColumns = "repeat(2, 1fr)";
    optionsElement.style.gap = "1rem";
    optionsElement.style.justifyContent = "center";
    optionsElement.classList.remove("text-only");
  } else if (hasTextOnlyOptions) {
    optionsElement.classList.add("text-only");
    optionsElement.classList.remove("input-question");
  }

  var selectedLi = null;

  randomQuestion.options.forEach(function (option, idx) {
    var li = document.createElement("li");
    li.classList.add("option-container");
    li.setAttribute("onclick", "optionContainer()");
    li.onclick = function () {
      if (selectedLi) selectedLi.style.border = "";
      selectedLi = li;
    };

    var radioButton = document.createElement("input");
    radioButton.type = "radio";
    radioButton.name = "answer";
    radioButton.value = idx;
    radioButton.style.display = "none";

    if (option.image) {
      var optionImage = document.createElement("img");
      optionImage.src = option.image;
      optionImage.alt = "Option Image";
      optionImage.style.cssText =
        "width:100%;max-width:400px;cursor:pointer;border:3px solid black;";
      optionImage.onclick = function () {
        radioButton.checked = true;
        optionsElement
          .querySelectorAll("img")
          .forEach((img) => (img.style.border = "3px solid black"));
        optionImage.style.border = "3px solid #007bff";
        handleAnswerChange();
      };
      li.appendChild(optionImage);
    } else {
      optionsElement.style.display = "grid";
      var optionTextButton = document.createElement("button");
      optionTextButton.className = "btnOption";

      if (option.textParts) {
        option.textParts.forEach((part) => {
          if (typeof part === "string") {
            const span = document.createElement("span");
            span.textContent = part;
            optionTextButton.appendChild(span);
          } else if (part.fraction) {
            const { whole, numerator, denominator } = part.fraction;
            const frac = document.createElement("span");
            frac.className = "mixed-fraction";
            frac.innerHTML = `
              <span class="whole">${whole || ""}</span>
              <span class="fraction">
                <span class="numerator">${numerator}</span>
                <span class="denominator">${denominator}</span>
              </span>`;
            optionTextButton.appendChild(frac);
          }
        });
      } else if (option.fraction) {
        const { whole, numerator, denominator } = option.fraction;
        optionTextButton.innerHTML = `
          <span class="mixed-fraction">
            <span class="whole">${whole || ""}</span>
            <span class="fraction">
              <span class="numerator">${numerator}</span>
              <span class="denominator">${denominator}</span>
            </span>
          </span>`;
      } else {
        optionTextButton.innerHTML = option.text;
      }

      optionTextButton.onclick = function () {
        radioButton.checked = true;
        document.querySelectorAll(".btnOption").forEach((btn) => {
          btn.style.backgroundColor = "";
          btn.style.border = "";
        });
        optionTextButton.style.backgroundColor = "#e3f2fd";
        optionTextButton.style.border = "2px solid #007bff";
        optionTextButton.style.color = "black";
        handleAnswerChange();
      };
      li.appendChild(optionTextButton);
    }

    li.appendChild(radioButton);
    optionsElement.appendChild(li);
  });

  var prev = Ansgiven[index];
  if (prev !== null && prev !== undefined) {
    var prevEl = optionsElement.querySelector(
      'input[name="answer"][value="' + prev + '"]',
    );
    if (prevEl) {
      prevEl.checked = true;
      var prevLi = prevEl.closest("li");
      if (prevLi) {
        var textBtn = prevLi.querySelector(".btnOption");
        if (textBtn) {
          textBtn.style.backgroundColor = "#e3f2fd";
          textBtn.style.border = "2px solid #007bff";
          textBtn.style.color = "black";
        }
        var img = prevLi.querySelector("img");
        if (img) {
          optionsElement
            .querySelectorAll("img")
            .forEach((im) => (im.style.border = "3px solid black"));
          img.style.border = "3px solid #007bff";
        }
      }
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  NEW TYPE: CHAIN-FRACTION
// ═══════════════════════════════════════════════════════════════════════════════
function buildChainFractionHTML(d) {
  const slots = d.slots || [];
  let slotIdx = 0;
  const aid = d.arrowId;

  function fracSlot(value, rx, ry, rw, rh) {
    if (value !== "") {
      return `<text x="${rx + rw / 2}" y="${ry + rh / 2 + 8}" text-anchor="middle" font-size="26" font-weight="bold" fill="#111">${value}</text>`;
    }
    const sid = slots[slotIdx++];
    return `
    <rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="8" ry="8" fill="white" stroke="#444" stroke-width="3"/>
    <foreignObject x="${rx}" y="${ry}" width="${rw}" height="${rh}">
      <div xmlns="http://www.w3.org/1999/xhtml" style="width:${rw}px;height:${rh}px;display:flex;align-items:center;justify-content:center;">
        <input type="text" id="${sid}" class="answer-input" autocomplete="off"
          style="width:${rw - 10}px;height:${rh - 10}px;border:none;outline:none;font-size:22px;font-weight:bold;text-align:center;background:transparent;"/>
      </div>
    </foreignObject>`;
  }

  function labelBox(value, lx, ly) {
    if (value !== "") {
      return `<rect x="${lx}" y="${ly}" width="44" height="32" rx="6" fill="white" stroke="#444" stroke-width="2.5"/>
              <text x="${lx + 22}" y="${ly + 21}" text-anchor="middle" font-size="18" font-weight="bold" fill="#111">${value}</text>`;
    }
    const sid = slots[slotIdx++];
    return `
    <rect x="${lx}" y="${ly}" width="44" height="32" rx="6" fill="white" stroke="#444" stroke-width="2.5"/>
    <foreignObject x="${lx}" y="${ly}" width="44" height="32">
      <div xmlns="http://www.w3.org/1999/xhtml" style="width:44px;height:32px;display:flex;align-items:center;justify-content:center;">
        <input type="text" id="${sid}" class="answer-input" autocomplete="off"
          style="width:36px;height:26px;border:none;outline:none;font-size:18px;font-weight:bold;text-align:center;background:transparent;"/>
      </div>
    </foreignObject>`;
  }

  const fracs = d.fractions || [];
  const W = 620,
    H = 220;
  const bw = 80,
    bh = 54;
  const lineY = 96;
  const fy_num = 30,
    fy_den = 112;
  const f1x = 20,
    f2x = 220,
    f3x = 470;
  const arr1MidX = (f1x + bw + f2x) / 2;

  const f1n = fracSlot(fracs[0]?.numerator ?? "", f1x, fy_num, bw, bh);
  const f1d = fracSlot(fracs[0]?.denominator ?? "", f1x, fy_den, bw, bh);
  const f2n = fracSlot(fracs[1]?.numerator ?? "", f2x, fy_num, bw, bh);
  const f2d = fracSlot(fracs[1]?.denominator ?? "", f2x, fy_den, bw, bh);

  const topLabel = labelBox(d.label1Top ?? "", arr1MidX - 22, -10);
  const botLabel = labelBox(d.label1Bot ?? "", arr1MidX - 22, H - 36);

  let f3n, f3d, f3line = `<line x1="${f3x}" y1="${lineY}" x2="${f3x+bw}" y2="${lineY}" stroke="#111" stroke-width="5"/>`;
if (d.endBox) {
    const sid = slots[slotIdx++];
    const by = lineY - bh/2;
    f3n = `
    <rect x="${f3x}" y="${by}" width="${bw}" height="${bh}" rx="8" ry="8" fill="white" stroke="#444" stroke-width="3"/>
    <foreignObject x="${f3x}" y="${by}" width="${bw}" height="${bh}">
      <div xmlns="http://www.w3.org/1999/xhtml" style="width:${bw}px;height:${bh}px;display:flex;align-items:center;justify-content:center;">
        <input type="text" id="${sid}" class="answer-input" autocomplete="off"
          style="width:${bw-10}px;height:${bh-10}px;border:none;outline:none;font-size:22px;font-weight:bold;text-align:center;background:transparent;"/>
      </div>
    </foreignObject>
    <text x="${f3x+bw+8}" y="${lineY+10}" font-size="26" font-weight="bold" fill="#111">${d.endBox.suffix}</text>`;
    f3d = '';
    f3line = '';
} else {
    const sf = d.simplest || {};
    f3n = fracSlot(sf.numerator ?? '', f3x, fy_num, bw, bh);
    f3d = fracSlot(sf.denominator ?? '', f3x, fy_den, bw, bh);
}

  return `
  <div style="display:flex;justify-content:center;align-items:center;overflow-x:auto;padding-top:20px;">
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="overflow:visible;max-width:100%;">
      <defs>
        <marker id="arr-top-${aid}" markerWidth="10" markerHeight="10" refX="9" refY="3.5" orient="auto">
          <path d="M0,0 L0,7 L10,3.5 z" fill="#333"/>
        </marker>
        <marker id="arr-bot-${aid}" markerWidth="10" markerHeight="10" refX="9" refY="3.5" orient="auto">
          <path d="M0,0 L0,7 L10,3.5 z" fill="#333"/>
        </marker>
      </defs>
      ${f1n}
      <line x1="${f1x}" y1="${lineY}" x2="${f1x + bw}" y2="${lineY}" stroke="#111" stroke-width="5"/>
      ${f1d}
      <text x="${(f1x + bw + f2x) / 2}" y="${lineY + 12}" text-anchor="middle" font-size="44" font-weight="bold" fill="#222">=</text>
      <text x="${arr1MidX - 28}" y="10" text-anchor="middle" font-size="17" font-weight="bold" fill="#222">${d.op1 || "×"}</text>
      ${topLabel}
      <path d="M ${f1x + bw + 6} ${fy_num + 20} Q ${arr1MidX} 5 ${f2x - 6} ${fy_num + 20}" stroke="#333" stroke-width="2.5" fill="none" marker-end="url(#arr-top-${aid})"/>
      <path d="M ${f1x + bw + 6} ${fy_den + 30} Q ${arr1MidX} ${H - 5} ${f2x - 6} ${fy_den + 30}" stroke="#333" stroke-width="2.5" fill="none" marker-end="url(#arr-bot-${aid})"/>
      <text x="${arr1MidX - 30}" y="${H - 15}" text-anchor="middle" font-size="17" font-weight="bold" fill="#222">${d.op1 || "×"}</text>
      ${botLabel}
      ${f2n}
      <line x1="${f2x}" y1="${lineY}" x2="${f2x + bw}" y2="${lineY}" stroke="#111" stroke-width="5"/>
      ${f2d}
      <text x="${(f2x + bw + f3x) / 2}" y="${lineY + 12}" text-anchor="middle" font-size="44" font-weight="bold" fill="#222">=</text>
      ${f3n}
${f3line}
${f3d}
    </svg>
  </div>`;
}

function loadChainFractionQuestion(randomQuestion, optionsElement, index) {
  optionsElement.style.display = "flex";
  optionsElement.style.flexDirection = "column";
  optionsElement.style.alignItems = "center";
  optionsElement.classList.add("input-question");

  const wrapper = document.createElement("div");
  wrapper.innerHTML = buildChainFractionHTML(randomQuestion.chainFraction);
  optionsElement.appendChild(wrapper);

  optionsElement.querySelectorAll(".answer-input").forEach((input) => {
    input.addEventListener("input", handleInputAnswerChange);
    input.addEventListener("keyup", (e) => {
      if (e.key === "Enter") checkAnswer();
    });
  });

  const prev = Ansgiven[index];
  if (prev && Array.isArray(prev)) {
    const slots =
      (randomQuestion.chainFraction && randomQuestion.chainFraction.slots) ||
      [];
    slots.forEach((slotId, idx) => {
      const input = document.getElementById(slotId);
      if (input && prev[idx] !== undefined) input.value = prev[idx];
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  NEW TYPE: FRACTION-TO-PERCENT
// ═══════════════════════════════════════════════════════════════════════════════
function buildFractionToPercentHTML(q) {
  const expression = q.expression || [];
  const arrows = q.arrows || [];
  const SVG_H = 160;
  const LINE_Y = 85;
  const NUM_Y = 48;
  const DEN_Y = 98;
  const BOX_W = 65,
    BOX_H = 42;
  const TEXT_Y = LINE_Y + 8;
  const FONT = 26;
  const FRAC_FONT = 22;

  let svgElements = "";
  let foreignObjects = "";
  let markerDefs = "";
  let arrowPaths = "";
  let currentX = 10;
  const inputPositions = {};

  expression.forEach((item) => {
    if (item.type === "text") {
      const approxW = item.value.length * FONT * 0.55;
      svgElements += `<text x="${currentX}" y="${TEXT_Y}" font-size="${FONT}" font-weight="bold" fill="#222">${item.value}</text>`;
      currentX += approxW;
    } else if (item.type === "fraction") {
      const isInputNum = item.numerator && item.numerator.startsWith("input_");
      const isInputDen =
        item.denominator && item.denominator.startsWith("input_");
      const fw =
        isInputNum || isInputDen
          ? BOX_W
          : Math.max(
              28,
              Math.max(
                String(item.numerator).length,
                String(item.denominator).length,
              ) *
                FRAC_FONT *
                0.65,
            );

      if (isInputNum) {
        const id = item.numerator;
        const bx = currentX,
          by = NUM_Y - 2;
        inputPositions[id] = {
          cx: bx + fw / 2,
          cy_top: by,
          cy_bot: by + BOX_H,
          x: bx,
          y: by,
          w: fw,
          h: BOX_H,
        };
        svgElements += `<rect x="${bx}" y="${by}" width="${fw}" height="${BOX_H}" rx="7" fill="white" stroke="#444" stroke-width="2.5"/>`;
        foreignObjects += `<foreignObject x="${bx}" y="${by}" width="${fw}" height="${BOX_H}">
          <div xmlns="http://www.w3.org/1999/xhtml" style="width:${fw}px;height:${BOX_H}px;display:flex;align-items:center;justify-content:center;">
            <input type="text" id="${id}" class="answer-input" autocomplete="off"
              style="width:${fw - 8}px;height:${BOX_H - 8}px;border:none;outline:none;font-size:${FRAC_FONT}px;font-weight:bold;text-align:center;background:transparent;"/>
          </div>
        </foreignObject>`;
      } else {
        svgElements += `<text x="${currentX + fw / 2}" y="${NUM_Y + FRAC_FONT - 4}" text-anchor="middle" font-size="${FRAC_FONT}" font-weight="bold" fill="#222">${item.numerator}</text>`;
      }

      svgElements += `<line x1="${currentX - 2}" y1="${LINE_Y}" x2="${currentX + fw + 2}" y2="${LINE_Y}" stroke="#111" stroke-width="3"/>`;

      if (isInputDen) {
        const id = item.denominator;
        const bx = currentX,
          by = DEN_Y - 2;
        inputPositions[id] = {
          cx: bx + fw / 2,
          cy_top: by,
          cy_bot: by + BOX_H,
          x: bx,
          y: by,
          w: fw,
          h: BOX_H,
        };
        svgElements += `<rect x="${bx}" y="${by}" width="${fw}" height="${BOX_H}" rx="7" fill="white" stroke="#444" stroke-width="2.5"/>`;
        foreignObjects += `<foreignObject x="${bx}" y="${by}" width="${fw}" height="${BOX_H}">
          <div xmlns="http://www.w3.org/1999/xhtml" style="width:${fw}px;height:${BOX_H}px;display:flex;align-items:center;justify-content:center;">
            <input type="text" id="${id}" class="answer-input" autocomplete="off"
              style="width:${fw - 8}px;height:${BOX_H - 8}px;border:none;outline:none;font-size:${FRAC_FONT}px;font-weight:bold;text-align:center;background:transparent;"/>
          </div>
        </foreignObject>`;
      } else {
        svgElements += `<text x="${currentX + fw / 2}" y="${DEN_Y + FRAC_FONT - 4}" text-anchor="middle" font-size="${FRAC_FONT}" font-weight="bold" fill="#222">${item.denominator}</text>`;
      }
      currentX += fw + 8;
    } else if (item.type === "input") {
      const id = item.id;
      const bx = currentX;
      const by = LINE_Y - BOX_H / 2;
      inputPositions[id] = {
        cx: bx + BOX_W / 2,
        cy_top: by,
        cy_bot: by + BOX_H,
        x: bx,
        y: by,
        w: BOX_W,
        h: BOX_H,
      };
      svgElements += `<rect x="${bx}" y="${by}" width="${BOX_W}" height="${BOX_H}" rx="7" fill="white" stroke="#444" stroke-width="2.5"/>`;
      foreignObjects += `<foreignObject x="${bx}" y="${by}" width="${BOX_W}" height="${BOX_H}">
        <div xmlns="http://www.w3.org/1999/xhtml" style="width:${BOX_W}px;height:${BOX_H}px;display:flex;align-items:center;justify-content:center;">
          <input type="text" id="${id}" class="answer-input" autocomplete="off"
            style="width:${BOX_W - 8}px;height:${BOX_H - 8}px;border:none;outline:none;font-size:${FRAC_FONT}px;font-weight:bold;text-align:center;background:transparent;"/>
        </div>
      </foreignObject>`;
      currentX += BOX_W + 8;
    }
  });

  const totalW = currentX + 10;

  arrows.forEach((a) => {
    const fromPos = inputPositions[a.fromId];
    const toPos = inputPositions[a.toId] || inputPositions[a.fromId];
    if (!fromPos) return;

    markerDefs += `<marker id="ftp-marker-${a.id}" markerWidth="10" markerHeight="10" refX="9" refY="3.5" orient="auto">
      <path d="M0,0 L0,7 L10,3.5 z" fill="#333"/>
    </marker>`;

    if (a.direction === "top") {
      const startX = fromPos.x + 4,
        startY = fromPos.cy_top;
      const endX = toPos.x + toPos.w - 4,
        endY = toPos.cy_top;
      const midX = (startX + endX) / 2,
        midY = startY - 55;
      arrowPaths += `<path d="M ${startX} ${startY} Q ${midX} ${midY} ${endX} ${endY}" stroke="#333" stroke-width="2.5" fill="none" marker-end="url(#ftp-marker-${a.id})"/>`;
      const labelX = midX - 22,
        labelY = midY - 38;
      if (a.labelValue && a.labelValue !== "") {
        arrowPaths += `<rect x="${labelX}" y="${labelY}" width="44" height="30" rx="6" fill="white" stroke="#444" stroke-width="2.5"/>
          <text x="${labelX + 22}" y="${labelY + 20}" text-anchor="middle" font-size="18" font-weight="bold" fill="#111">${a.labelValue}</text>
          <text x="${labelX - 6}" y="${labelY + 20}" text-anchor="end" font-size="15" font-weight="bold" fill="#444">${a.op || "×"}</text>`;
      } else if (a.labelInputId) {
        arrowPaths += `<rect x="${labelX}" y="${labelY}" width="44" height="30" rx="6" fill="white" stroke="#444" stroke-width="2.5"/>
          <text x="${labelX - 6}" y="${labelY + 20}" text-anchor="end" font-size="15" font-weight="bold" fill="#444">${a.op || "×"}</text>`;
        foreignObjects += `<foreignObject x="${labelX}" y="${labelY}" width="44" height="30">
          <div xmlns="http://www.w3.org/1999/xhtml" style="width:44px;height:30px;display:flex;align-items:center;justify-content:center;">
            <input type="text" id="${a.labelInputId}" class="answer-input" autocomplete="off"
              style="width:36px;height:24px;border:none;outline:none;font-size:17px;font-weight:bold;text-align:center;background:transparent;"/>
          </div>
        </foreignObject>`;
      }
    } else if (a.direction === "bottom") {
      const startX = fromPos.x + 4,
        startY = fromPos.cy_bot;
      const endX = toPos.x + toPos.w - 4,
        endY = toPos.cy_bot;
      const midX = (startX + endX) / 2,
        midY = startY + 55;
      arrowPaths += `<path d="M ${startX} ${startY} Q ${midX} ${midY} ${endX} ${endY}" stroke="#333" stroke-width="2.5" fill="none" marker-end="url(#ftp-marker-${a.id})"/>`;
      const labelX = midX - 22,
        labelY = midY + 8;
      if (a.labelValue && a.labelValue !== "") {
        arrowPaths += `<rect x="${labelX}" y="${labelY}" width="44" height="30" rx="6" fill="white" stroke="#444" stroke-width="2.5"/>
          <text x="${labelX + 22}" y="${labelY + 20}" text-anchor="middle" font-size="18" font-weight="bold" fill="#111">${a.labelValue}</text>
          <text x="${labelX - 6}" y="${labelY + 20}" text-anchor="end" font-size="15" font-weight="bold" fill="#444">${a.op || "×"}</text>`;
      } else if (a.labelInputId) {
        arrowPaths += `<rect x="${labelX}" y="${labelY}" width="44" height="30" rx="6" fill="white" stroke="#444" stroke-width="2.5"/>
          <text x="${labelX - 6}" y="${labelY + 20}" text-anchor="end" font-size="15" font-weight="bold" fill="#444">${a.op || "×"}</text>`;
        foreignObjects += `<foreignObject x="${labelX}" y="${labelY}" width="44" height="30">
          <div xmlns="http://www.w3.org/1999/xhtml" style="width:44px;height:30px;display:flex;align-items:center;justify-content:center;">
            <input type="text" id="${a.labelInputId}" class="answer-input" autocomplete="off"
              style="width:36px;height:24px;border:none;outline:none;font-size:17px;font-weight:bold;text-align:center;background:transparent;"/>
          </div>
        </foreignObject>`;
      }
    }
  });

  const VB_TOP = -80,
    VB_BOT = SVG_H + 80,
    VB_H = VB_BOT - VB_TOP;

  return `
  <div style="display:flex;justify-content:center;align-items:center;width:100%;overflow-x:auto;padding:10px 0;">
    <svg viewBox="0 ${VB_TOP} ${totalW} ${VB_H}" style="width:100%;max-width:${totalW}px;overflow:visible;" xmlns="http://www.w3.org/2000/svg">
      <defs>${markerDefs}</defs>
      ${svgElements}
      ${arrowPaths}
      ${foreignObjects}
    </svg>
  </div>`;
}

function loadFractionToPercentQuestion(randomQuestion, optionsElement, index) {
  optionsElement.style.display = "flex";
  optionsElement.style.flexDirection = "column";
  optionsElement.style.alignItems = "center";
  optionsElement.classList.add("input-question");

  const wrapper = document.createElement("div");
  wrapper.style.width = "100%";
  wrapper.innerHTML = buildFractionToPercentHTML(randomQuestion);
  optionsElement.appendChild(wrapper);

  optionsElement.querySelectorAll(".answer-input").forEach((input) => {
    input.addEventListener("input", handleInputAnswerChange);
    input.addEventListener("keyup", (e) => {
      if (e.key === "Enter") checkAnswer();
    });
  });

  const prev = Ansgiven[index];
  if (prev && Array.isArray(prev)) {
    const allInputs = optionsElement.querySelectorAll(".answer-input");
    allInputs.forEach((input, idx) => {
      if (prev[idx] !== undefined) input.value = prev[idx];
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  NEW TYPE: DIVISION
// ═══════════════════════════════════════════════════════════════════════════════
function loadDivisionQuestion(randomQuestion, optionsElement, index) {
  optionsElement.style.display = "flex";
  optionsElement.style.flexDirection = "column";
  optionsElement.style.alignItems = "center";
  optionsElement.classList.add("input-question");

  const { divisor, dividend, quotient, steps } = randomQuestion.division;
  let inputIndex = 0;

  const decPositions = dividend.reduce((acc, ch, i) => {
    if (ch === ".") acc.push(i);
    return acc;
  }, []);
  const digitColMap = dividend.reduce((acc, ch, i) => {
    if (ch !== ".") acc.push(i);
    return acc;
  }, []);
  const totalCols = 3 + divisor.length + dividend.length;

  let html = `<div style="display:flex;justify-content:center;margin-bottom:20px;overflow-x:auto;"><table style="border-collapse:collapse;font-size:1.6em;text-align:center;">`;

  // quotient row
  html += `<tr>`;
  for (let k = 0; k <= divisor.length; k++)
    html += `<td style="border:none;width:36px;height:40px;"></td>`;
  quotient.forEach((ch, qi) => {
    if (ch === ".") {
      html += `<td style="border:none;width:8px;height:40px;font-weight:bold;text-align:center;">
        <input type="text" class="answer-input" style="width:28px;height:34px;border:2px solid #667eea;border-radius:6px;font-size:0.8em;text-align:center;outline:none;" autocomplete="off"/>
      </td>`;
    } else {
      const borderB = qi === 0 ? "3px solid #000" : "3px solid #000";
      html += `<td style="border:none;width:36px;height:40px;border-bottom:${borderB};">
        <input type="text" class="answer-input" style="width:34px;height:34px;border:2px solid #667eea;border-radius:6px;font-size:0.8em;text-align:center;outline:none;" autocomplete="off"/>
      </td>`;
    }
  });
  for (let k = quotient.length; k < dividend.length; k++)
    html += `<td style="border:none;width:36px;"></td>`;
  html += `</tr>`;

  // divisor + dividend row
  html += `<tr>`;
  html += `<td style="border:none;width:36px;height:40px;"></td>`;
  html += `<td style="border-bottom:3px solid black;font-weight:bold;text-align:center;" colspan="${divisor.length}">${divisor.join("")}</td>`;
  dividend.forEach((d, di) => {
    if (d === ".") {
      html += `<td style="border-top:3px solid black;width:8px;font-weight:bold;text-align:center;">${d}</td>`;
    } else {
      html += `<td style="border-top:3px solid black;width:36px;height:40px;font-weight:bold;">${d}</td>`;
    }
  });
  html += `</tr>`;

  // steps
  steps.forEach((step) => {
    const subDigitOff =
      step.subOffset !== undefined
        ? step.subOffset
        : step.offset !== undefined
          ? step.offset
          : 0;
    const resultDigitOff =
      step.resultOffset !== undefined ? step.resultOffset : subDigitOff;
    const subArr = step.sub || step.top || [];
    const resArr = step.result || [];
    const subColOff =
      subDigitOff < digitColMap.length
        ? digitColMap[subDigitOff]
        : digitColMap.length;
    const resultColOff =
      resultDigitOff < digitColMap.length
        ? digitColMap[resultDigitOff]
        : digitColMap.length;

    // subtract row
    html += `<tr><td style="border:none;"></td>`;
    for (let k = 0; k < subColOff; k++)
      html += decPositions.includes(k)
        ? `<td style="border:none;width:8px;"></td>`
        : `<td style="border:none;width:36px;"></td>`;
    html += `<td style="font-weight:bold;text-align:center;">−</td>`;
    let curCol = subColOff;
    subArr.forEach(() => {
      while (decPositions.includes(curCol)) {
        html += `<td style="border:none;width:8px;"></td>`;
        curCol++;
      }
      html += `<td style="border:none;width:36px;height:40px;"><input type="text" class="answer-input" style="width:34px;height:34px;border:2px solid #667eea;border-radius:6px;font-size:0.8em;text-align:center;outline:none;" autocomplete="off"/></td>`;
      curCol++;
    });
    while (curCol < dividend.length) {
      html += decPositions.includes(curCol)
        ? `<td style="border:none;width:8px;"></td>`
        : `<td style="border:none;width:36px;"></td>`;
      curCol++;
    }
    html += `</tr>`;

    // subtract line
    html += `<tr>`;
    for (let k = 0; k < totalCols; k++)
      html += `<td style="height:2px;padding:0;border-top:2px solid #000;border-left:none;border-right:none;border-bottom:none;"></td>`;
    html += `</tr>`;

    // result row
    if (resArr.length > 0) {
      html += `<tr><td style="border:none;"></td>`;
      for (let k = 0; k < divisor.length; k++)
        html += `<td style="border:none;"></td>`;
      for (let k = 0; k < resultColOff; k++)
        html += decPositions.includes(k)
          ? `<td style="border:none;width:8px;"></td>`
          : `<td style="border:none;width:36px;"></td>`;
      let rCol = resultColOff;
      resArr.forEach(() => {
        while (decPositions.includes(rCol)) {
          html += `<td style="border:none;width:8px;"></td>`;
          rCol++;
        }
        html += `<td style="border:none;width:36px;height:40px;"><input type="text" class="answer-input" style="width:34px;height:34px;border:2px solid #667eea;border-radius:6px;font-size:0.8em;text-align:center;outline:none;" autocomplete="off"/></td>`;
        rCol++;
      });
      while (rCol < dividend.length) {
        html += decPositions.includes(rCol)
          ? `<td style="border:none;width:8px;"></td>`
          : `<td style="border:none;width:36px;"></td>`;
        rCol++;
      }
      html += `</tr>`;
    }
  });

  html += `</table></div>`;

  // extraInputs below division
  if (randomQuestion.extraInputs) {
    let extraHTML = "";
    const parts = randomQuestion.extraInputs.html;
    if (Array.isArray(parts)) {
      parts.forEach((part) => {
        if (typeof part === "string") {
          extraHTML += part;
        } else if (part.fraction) {
          const { whole, numerator, denominator } = part.fraction;
          extraHTML += `<span class="mixed-fraction"><span class="whole">${whole || "&nbsp;"}</span><span class="fraction"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span></span>`;
        }
      });
    } else {
      extraHTML = randomQuestion.extraInputs.html;
    }
    let extraIdx = 0;
    extraHTML = extraHTML.replace(
      /_____/g,
      () =>
        `<input type="text" class="answer-input" style="width:80px;height:38px;border:2px solid #667eea;border-radius:6px;font-size:0.9em;text-align:center;outline:none;vertical-align:middle;" autocomplete="off"/>`,
    );
    const extraDiv = document.createElement("div");
    extraDiv.style.cssText =
      "font-size:1.2em;line-height:2.8em;margin:10px;text-align:center;";
    extraDiv.innerHTML = extraHTML;
    optionsElement.appendChild(
      document.createRange().createContextualFragment(html),
    );
    optionsElement.appendChild(extraDiv);
    html = "";
  }

  if (html) {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    while (tmp.firstChild) optionsElement.appendChild(tmp.firstChild);
  }

  optionsElement.querySelectorAll(".answer-input").forEach((input) => {
    input.addEventListener("input", handleInputAnswerChange);
    input.addEventListener("keyup", (e) => {
      if (e.key === "Enter") checkAnswer();
    });
  });

  const prev = Ansgiven[index];
  if (prev && Array.isArray(prev)) {
    const allInputs = optionsElement.querySelectorAll(".answer-input");
    allInputs.forEach((input, idx) => {
      if (prev[idx] !== undefined) input.value = prev[idx];
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  NEW TYPE: ADDITION
// ═══════════════════════════════════════════════════════════════════════════════
function loadAdditionQuestion(randomQuestion, optionsElement, index) {
  _loadAddSubQuestion(randomQuestion, optionsElement, index, "addition");
}

function loadSubtractionQuestion(randomQuestion, optionsElement, index) {
  _loadAddSubQuestion(randomQuestion, optionsElement, index, "subtraction");
}

function _loadAddSubQuestion(randomQuestion, optionsElement, index, type) {
  optionsElement.style.display = "flex";
  optionsElement.style.flexDirection = "column";
  optionsElement.style.alignItems = "center";
  optionsElement.classList.add("input-question");

  const qData =
    type === "subtraction"
      ? randomQuestion.subtraction
      : randomQuestion.addition;
  const topLen = qData.top.length;
  const resultLen = qData.result.length;
  const extraCells = Math.max(0, resultLen - topLen);

  let html = `<div style="display:flex;justify-content:center;margin-top:20px;"><table style="border-collapse:collapse;font-size:1.6em;text-align:center;">`;

  // carries/borrows row
  html += `<tr><td style="border:none;padding:4px 8px;"></td>`;
  for (let k = 0; k < extraCells; k++)
    html += `<td style="border:none;padding:4px 8px;"></td>`;
  const carryData = qData.carries || qData.borrows || [];
  carryData.forEach((carry, k) => {
    if (carry === null) {
      html += `<td style="border:none;padding:4px 8px;"></td>`;
      return;
    }
    if (carry === "") {
      html += `<td style="border:none;padding:4px 8px;"><input type="text" class="answer-input" style="width:38px;height:38px;border:2px solid #667eea;border-radius:6px;font-size:0.75em;text-align:center;outline:none;" autocomplete="off"/></td>`;
    } else {
      html += `<td style="border:none;padding:4px 8px;font-weight:bold;">${carry}</td>`;
    }
  });
  html += `</tr>`;

  // top row
  html += `<tr><td style="border:none;padding:4px 8px;"></td>`;
  for (let k = 0; k < extraCells; k++)
    html += `<td style="border:none;padding:4px 8px;"></td>`;
  qData.top.forEach((d, k) => {
    if (d === null) {
      html += `<td style="border:none;padding:4px 8px;"></td>`;
      return;
    }
    if (qData.top_empty && qData.top_empty[k] === "") {
      html += `<td style="border:none;padding:4px 8px;"><input type="text" class="answer-input" style="width:38px;height:38px;border:2px solid #667eea;border-radius:6px;font-size:0.75em;text-align:center;outline:none;" autocomplete="off"/></td>`;
    } else {
      html += `<td style="border:none;padding:4px 8px;font-weight:bold;">${d}</td>`;
    }
  });
  html += `</tr>`;

  // bottom row
  html += `<tr><td style="border:none;padding:4px 8px;font-size:1.2em;font-weight:bold;">${type === "subtraction" ? "−" : "+"}</td>`;
  for (let k = 0; k < extraCells; k++)
    html += `<td style="border:none;padding:4px 8px;"></td>`;
  qData.bottom.forEach((d, k) => {
    if (d === null) {
      html += `<td style="border:none;padding:4px 8px;"></td>`;
      return;
    }
    if (qData.bottom_empty && qData.bottom_empty[k] === "") {
      html += `<td style="border:none;padding:4px 8px;"><input type="text" class="answer-input" style="width:38px;height:38px;border:2px solid #667eea;border-radius:6px;font-size:0.75em;text-align:center;outline:none;" autocomplete="off"/></td>`;
    } else {
      html += `<td style="border:none;padding:4px 8px;font-weight:bold;">${d}</td>`;
    }
  });
  html += `</tr>`;

  // line
  html += `<tr><td colspan="${topLen + extraCells + 1}" style="border-top:3px solid #000;height:5px;padding:0;"></td></tr>`;

  // result row
  html += `<tr><td style="border:none;padding:4px 8px;"></td>`;
  qData.result.forEach((d, k) => {
    if (d === null) {
      html += `<td style="border:none;padding:4px 8px;"></td>`;
      return;
    }
    if (qData.result_empty && qData.result_empty[k] === "") {
      html += `<td style="border:none;padding:4px 8px;"><input type="text" class="answer-input" style="width:38px;height:38px;border:2px solid #667eea;border-radius:6px;font-size:0.75em;text-align:center;outline:none;" autocomplete="off"/></td>`;
    } else {
      html += `<td style="border:none;padding:4px 8px;font-weight:bold;">${d}</td>`;
    }
  });
  const emptyRight = Math.max(0, topLen - qData.result.length);
  for (let k = 0; k < emptyRight; k++) html += `<td style="border:none;"></td>`;
  html += `</tr>`;

  html += `</table></div>`;

  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  while (tmp.firstChild) optionsElement.appendChild(tmp.firstChild);

  optionsElement.querySelectorAll(".answer-input").forEach((input) => {
    input.addEventListener("input", handleInputAnswerChange);
    input.addEventListener("keyup", (e) => {
      if (e.key === "Enter") checkAnswer();
    });
  });

  const prev = Ansgiven[index];
  if (prev && Array.isArray(prev)) {
    const allInputs = optionsElement.querySelectorAll(".answer-input");
    allInputs.forEach((input, idx) => {
      if (prev[idx] !== undefined) input.value = prev[idx];
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  NEW TYPE: MULTIPLY
// ═══════════════════════════════════════════════════════════════════════════════
function loadMultiplyQuestion(randomQuestion, optionsElement, index) {
  _loadMultiplyCore(randomQuestion, optionsElement, index, false);
}

function loadMultiplyInputQuestion(randomQuestion, optionsElement, index) {
  _loadMultiplyCore(randomQuestion, optionsElement, index, true);
}

function _loadMultiplyCore(
  randomQuestion,
  optionsElement,
  index,
  hasInlineInputs,
) {
  optionsElement.style.display = "flex";
  optionsElement.style.flexDirection = "column";
  optionsElement.style.alignItems = "center";
  optionsElement.classList.add("input-question");

  const m = randomQuestion.multiply;
  const top = m.top || [],
    bottom = m.bottom || [],
    carry = m.carry || [];
  const place = m.place || [],
    result = m.result || [],
    partials = m.partials || [];
  const hasPartials = partials.length > 0;

  const maxCols = Math.max(
    carry.length,
    place.length,
    top.length,
    bottom.length + 1,
    result.length,
    ...(hasPartials ? partials.map((p) => p.length + 1) : [0]),
  );

  let html = `<div style="display:flex;justify-content:center;margin-bottom:20px;"><table style="border-collapse:collapse;font-size:1.6em;text-align:center;">`;

  const inputCell = () =>
    `<td style="width:45px;height:45px;border:none;"><input type="text" class="answer-input" style="width:38px;height:38px;border:2px solid #667eea;border-radius:6px;font-size:0.75em;text-align:center;outline:none;" autocomplete="off"/></td>`;
  const numCell = (v) =>
    `<td style="width:45px;height:45px;border:none;font-weight:bold;text-align:center;">${v}</td>`;
  const emptyCell = () =>
    `<td style="width:45px;height:45px;border:none;"></td>`;

  // carry row
  if (carry.length) {
    html += `<tr>`;
    for (let k = maxCols - carry.length; k > 0; k--) html += emptyCell();
    carry.forEach((c) => {
      html += c === "" ? inputCell() : c === null ? emptyCell() : numCell(c);
    });
    html += `</tr>`;
  }

  // place row
  if (place.length) {
    html += `<tr>`;
    for (let k = maxCols - place.length; k > 0; k--) html += emptyCell();
    place.forEach((p) => (html += numCell(p)));
    html += `</tr>`;
  }

  // top row
  html += `<tr>`;
  for (let k = maxCols - top.length; k > 0; k--) html += emptyCell();
  top.forEach((d) => (html += d === "_" ? inputCell() : numCell(d)));
  html += `</tr>`;

  // bottom row (with ×)
  html += `<tr>`;
  for (let k = maxCols - bottom.length - 1; k > 0; k--) html += emptyCell();
  html += `<td style="width:45px;height:45px;border:none;font-size:1.2em;font-weight:bold;text-align:center;">×</td>`;
  bottom.forEach((d) => (html += d === "_" ? inputCell() : numCell(d)));
  html += `</tr>`;

  // partial separator line
  if (hasPartials)
    html += `<tr><td colspan="${maxCols}" style="border-top:3px solid #000;height:5px;padding:0;"></td></tr>`;

  // partials rows
  partials.forEach((row, r) => {
    html += `<tr>`;
    for (let k = maxCols - row.length - 1; k > 0; k--) html += emptyCell();
    html += `<td style="width:45px;height:45px;border:none;font-size:1.2em;font-weight:bold;text-align:center;">${r > 0 ? "+" : ""}</td>`;
    row.forEach((v) => (html += v === "_" ? inputCell() : numCell(v)));
    html += `</tr>`;
  });

  // result line
  html += `<tr><td colspan="${maxCols}" style="border-top:3px solid #000;height:5px;padding:0;"></td></tr>`;

  // result row
  html += `<tr>`;
  for (let k = maxCols - result.length; k > 0; k--) html += emptyCell();
  result.forEach((v) => (html += v === "_" ? inputCell() : numCell(v)));
  html += `</tr>`;

  html += `</table></div>`;

  // multiply-input: inline inputs below the table
  if (hasInlineInputs && randomQuestion.inputQuestion) {
    let inlineHTML = randomQuestion.inputQuestion;
    let inlineIdx = 0;
    inlineHTML = inlineHTML.replace(
      /_____/g,
      () =>
        `<input type="text" class="answer-input" style="width:80px;height:38px;border:2px solid #667eea;border-radius:6px;font-size:0.9em;text-align:center;outline:none;vertical-align:middle;margin:2px 4px;" autocomplete="off"/>`,
    );
    html += `<div style="font-size:1.3em;line-height:2.5em;text-align:center;">${inlineHTML}</div>`;
  }

  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  while (tmp.firstChild) optionsElement.appendChild(tmp.firstChild);

  optionsElement.querySelectorAll(".answer-input").forEach((input) => {
    input.addEventListener("input", handleInputAnswerChange);
    input.addEventListener("keyup", (e) => {
      if (e.key === "Enter") checkAnswer();
    });
  });

  const prev = Ansgiven[index];
  if (prev && Array.isArray(prev)) {
    const allInputs = optionsElement.querySelectorAll(".answer-input");
    allInputs.forEach((input, idx) => {
      if (prev[idx] !== undefined) input.value = prev[idx];
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  NEW TYPE: TABLE
// ═══════════════════════════════════════════════════════════════════════════════
function loadTableQuestion(randomQuestion, optionsElement, index) {
  optionsElement.style.display = "flex";
  optionsElement.style.flexDirection = "column";
  optionsElement.style.alignItems = "center";
  optionsElement.classList.add("input-question");

  const t = randomQuestion.table;
  const isArrayTitle = Array.isArray(t.title);

  let html = `<div style="display:flex;justify-content:center;margin-top:20px;"><table style="border-collapse:collapse;font-size:1.3em;text-align:center;min-width:300px;">`;
  html += `<thead><tr><th colspan="2" style="border:2px solid #000;padding:6px 12px;background:#4d62eb;color:white;font-size:1.2em;">`;

  if (isArrayTitle) {
    t.title.forEach((part) => {
      if (part === "_____") {
        html += `<input type="text" class="answer-input" style="width:80px;text-align:center;font-size:0.85em;border:2px solid #fff;border-radius:4px;outline:none;" autocomplete="off"/>`;
      } else {
        html += `<span>${part}</span>`;
      }
    });
  } else {
    html += `<span>${t.title}</span>`;
  }

  html += `</th></tr>`;
  html += `<tr><th style="border:2px solid #000;padding:6px 12px;background:#f3aee6;">${t.headers[0]}</th><th style="border:2px solid #000;padding:6px 12px;background:#f3aee6;">${t.headers[1]}</th></tr></thead><tbody>`;

  t.rows.forEach((row) => {
    html += `<tr>`;
    row.forEach((cell) => {
      if (cell === "_____") {
        html += `<td style="border:2px solid #000;padding:6px 12px;"><input type="text" class="answer-input" style="width:80px;text-align:center;font-size:0.85em;border:2px solid #667eea;border-radius:4px;outline:none;" autocomplete="off"/></td>`;
      } else {
        html += `<td style="border:2px solid #000;padding:6px 12px;">${cell}</td>`;
      }
    });
    html += `</tr>`;
  });

  html += `</tbody></table></div>`;

  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  while (tmp.firstChild) optionsElement.appendChild(tmp.firstChild);

  optionsElement.querySelectorAll(".answer-input").forEach((input) => {
    input.addEventListener("input", handleInputAnswerChange);
    input.addEventListener("keyup", (e) => {
      if (e.key === "Enter") checkAnswer();
    });
  });

  const prev = Ansgiven[index];
  if (prev && Array.isArray(prev)) {
    const allInputs = optionsElement.querySelectorAll(".answer-input");
    allInputs.forEach((input, idx) => {
      if (prev[idx] !== undefined) input.value = prev[idx];
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  NEW TYPE: DROP-DOWN
// ═══════════════════════════════════════════════════════════════════════════════
function loadDropDownQuestion(randomQuestion, optionsElement, index) {
  optionsElement.style.display = "flex";
  optionsElement.style.flexDirection = "column";
  optionsElement.style.alignItems = "center";
  optionsElement.classList.add("input-question");

  const wrapper = document.createElement("div");
  wrapper.style.cssText =
    "font-size:1.5em;line-height:2.5em;text-align:center;";

  // Build question HTML with inline inputs and dropdown
  let questionHTML = "";
  const parts = randomQuestion.question;
  if (Array.isArray(parts)) {
    parts.forEach((part) => {
      if (typeof part === "string") {
        questionHTML += part;
      } else if (part.fraction) {
        const { whole, numerator, denominator } = part.fraction;
        questionHTML += `<span class="mixed-fraction"><span class="whole">${whole || "&nbsp;"}</span><span class="fraction"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span></span>`;
      }
    });
  } else {
    questionHTML = randomQuestion.question;
  }

  // Replace <drop>_____</drop> with select, and _____ with input
  questionHTML = questionHTML.replace(/<drop>_____<\/drop>/g, () => {
    const ops = (randomQuestion.operators || [])
      .map((op) => `<option value="${op}">${op}</option>`)
      .join("");
    return `<select class="answer-input" style="width:90px;height:38px;font-size:0.75em;border:2px solid #667eea;border-radius:6px;outline:none;text-align:center;"><option value="">--</option>${ops}</select>`;
  });
  questionHTML = questionHTML.replace(
    /_____/g,
    () =>
      `<input type="text" class="answer-input" style="width:80px;height:38px;border:2px solid #667eea;border-radius:6px;font-size:0.75em;text-align:center;outline:none;vertical-align:middle;margin:2px 4px;" autocomplete="off"/>`,
  );

  wrapper.innerHTML = questionHTML;
  optionsElement.appendChild(wrapper);

  optionsElement.querySelectorAll(".answer-input").forEach((input) => {
    input.addEventListener("input", handleInputAnswerChange);
    input.addEventListener("change", handleInputAnswerChange);
    input.addEventListener("keyup", (e) => {
      if (e.key === "Enter") checkAnswer();
    });
  });

  const prev = Ansgiven[index];
  if (prev && Array.isArray(prev)) {
    const allInputs = optionsElement.querySelectorAll(".answer-input");
    allInputs.forEach((input, idx) => {
      if (prev[idx] !== undefined) input.value = prev[idx];
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  ANSWER HANDLING  (original — unchanged)
// ═══════════════════════════════════════════════════════════════════════════════

function handleInputAnswerChange() {
  saveCurrentAnswer();
  document.getElementById("subbtn").style.display = "inline-block";
  document.getElementById("nextbtn").style.display = "none";
}

function handleAnswerChange() {
  saveCurrentAnswer();
  document.getElementById("subbtn").style.display = "inline-block";
  document.getElementById("nextbtn").style.display = "none";
}

function saveCurrentAnswer() {
  var currentQuestion = questions[i];
  const isInputBased =
    currentQuestion.diagram ||
    (currentQuestion.input && Array.isArray(currentQuestion.input)) ||
    currentQuestion.type === "chain-fraction" ||
    currentQuestion.type === "fraction-to-percent" ||
    currentQuestion.type === "division" ||
    currentQuestion.type === "addition" ||
    currentQuestion.type === "subtraction" ||
    currentQuestion.type === "multiply" ||
    currentQuestion.type === "multiply-input" ||
    currentQuestion.type === "table" ||
    currentQuestion.type === "drop-down";

  if (currentQuestion.type === "chain-fraction") {
    var slots =
      (currentQuestion.chainFraction && currentQuestion.chainFraction.slots) ||
      [];
    var inputAnswers = [];
    var hasAnswer = false;
    slots.forEach(function (slotId) {
      var input = document.getElementById(slotId);
      var value = input ? input.value.trim() : "";
      inputAnswers.push(value);
      if (value !== "") hasAnswer = true;
    });
    Ansgiven[i] = hasAnswer ? inputAnswers : null;
  } else if (isInputBased) {
    var inputs = document.querySelectorAll(".answer-input");
    var inputAnswers = [];
    var hasAnswer = false;
    inputs.forEach(function (input) {
      var value = input.value.trim();
      inputAnswers.push(value);
      if (value !== "") hasAnswer = true;
    });
    Ansgiven[i] = hasAnswer ? inputAnswers : null;
  } else {
    var selectedAnswer = document.querySelector('input[name="answer"]:checked');
    Ansgiven[i] = selectedAnswer ? parseInt(selectedAnswer.value) : null;
  }

  saveToLocalStorage("Ansgiven", Ansgiven);
}

function checkAnswer() {
  submitSound.play();
  saveCurrentAnswer();
  saveToLocalStorage("currentQuestionIndex", i);
  document.getElementById("subbtn").style.display = "none";
  document.getElementById("nextbtn").style.display = "inline-block";
  updateButtonStyles();
}

function newques() {
  // saveCurrentAnswer()
  saveToLocalStorage("currentQuestionIndex", i + 1);

  if (i === count - 1) {
    document.getElementById("questiondiv").style.textAlign = "center";
    displayResults();
    document.getElementById("buttonContainer").style.display = "none";
    saveToLocalStorage("currentQuestionIndex", null);
  } else {
    i++;
    loadQuestion(i);
    document.getElementById("result").innerHTML = "";
    document.getElementById("subbtn").style.display = "inline-block";
    document.getElementById("nextbtn").style.display = "none";
    updateButtonVisibility();
    updateButtonStyles();
  }
}

function abc(x) {
  saveCurrentAnswer();
  i = x - 1;
  saveToLocalStorage("currentQuestionIndex", i);
  loadQuestion(i);
  document.getElementById("result").innerHTML = "";
  document.getElementById("subbtn").style.display = "inline-block";
  document.getElementById("nextbtn").style.display = "none";
  updateButtonStyles();
}

function updateButtonVisibility() {
  var currentQuestion = questions[i];
  var hasAnswer = false;

  const isInputBased =
    currentQuestion.diagram ||
    (currentQuestion.input && Array.isArray(currentQuestion.input)) ||
    currentQuestion.type === "chain-fraction" ||
    currentQuestion.type === "fraction-to-percent" ||
    currentQuestion.type === "division" ||
    currentQuestion.type === "addition" ||
    currentQuestion.type === "subtraction" ||
    currentQuestion.type === "multiply" ||
    currentQuestion.type === "multiply-input" ||
    currentQuestion.type === "table" ||
    currentQuestion.type === "drop-down";

  if (isInputBased) {
    document.querySelectorAll(".answer-input").forEach(function (input) {
      if (input.value.trim() !== "") hasAnswer = true;
    });
  } else {
    hasAnswer = document.querySelector('input[name="answer"]:checked') !== null;
  }

  document.getElementById("subbtn").style.display = hasAnswer
    ? "inline-block"
    : "none";
  document.getElementById("nextbtn").style.display = "none";
}

function updateButtonStyles() {
  var buttonContainer = document.getElementById("buttonContainer");
  if (!buttonContainer) return;
  var buttons = buttonContainer.getElementsByTagName("button");

  for (var j = 0; j < buttons.length; j++) {
    buttons[j].classList.remove(
      "answered-btn",
      "current-btn",
      "unanswered-btn",
    );
  }

  for (var j = 0; j < buttons.length; j++) {
    var answer = Ansgiven[j];
    var hasValidAnswer = Array.isArray(answer)
      ? answer.some((val) => val && val.trim() !== "")
      : answer !== null && answer !== undefined;

    if (j !== i) {
      buttons[j].classList.add(
        hasValidAnswer ? "answered-btn" : "unanswered-btn",
      );
    }
  }
}

function updateButtonText() {
  var nextButton = document.getElementById("nextbtn");
  if (i === count - 1) {
    nextButton.innerHTML = "FINISH TEST";
    nextButton.onclick = function () {
      newques();
    };
  } else {
    nextButton.innerHTML = "Next";
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  RESULTS  (original — with new types added to score calculation)
// ═══════════════════════════════════════════════════════════════════════════════

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function buildRationalSet(answers, question) {
  var rationals = [];
  var index = 0;
  question.question.forEach(function (part) {
    if (part.fraction) {
      var whole =
        part.fraction.whole === "______"
          ? parseInt(answers[index++])
          : parseInt(part.fraction.whole || 0);
      var num =
        part.fraction.numerator === "______"
          ? parseInt(answers[index++])
          : parseInt(part.fraction.numerator);
      var den =
        part.fraction.denominator === "______"
          ? parseInt(answers[index++])
          : parseInt(part.fraction.denominator);
      if (!isNaN(num) && !isNaN(den) && den !== 0) {
        var improper = whole * den + num;
        var g = gcd(improper, den);
        rationals.push(improper / g + "/" + den / g);
      }
    }
  });
  return rationals.sort();
}

function buildDisplayString(answers, question) {
  var slots = [];
  if (Array.isArray(question.question)) {
    question.question.forEach(function (part) {
      if (typeof part === "string") {
        var matches = part.match(/______/g);
        if (matches) matches.forEach(() => slots.push({ type: "whole" }));
      } else if (part.fraction) {
        slots.push({
          type: "mixedFraction",
          wholeBlank: part.fraction.whole === "______",
          numBlank: part.fraction.numerator === "______",
          denBlank: part.fraction.denominator === "______",
          whole: part.fraction.whole,
          num: part.fraction.numerator,
          den: part.fraction.denominator,
        });
      }
    });
  }

  var parts = [];
  var answerIndex = 0;
  slots.forEach(function (slot) {
    if (slot.type === "mixedFraction") {
      var whole = slot.wholeBlank ? answers[answerIndex++] : slot.whole;
      var num = slot.numBlank ? answers[answerIndex++] : slot.num;
      var den = slot.denBlank ? answers[answerIndex++] : slot.den;
      parts.push(`
        <span class="display-fraction">
          ${whole ? `<span class="whole-part">${whole}</span>` : ""}
          <span class="fraction-part">
            <span class="numerator">${num}</span>
            <span class="denominator">${den}</span>
          </span>
        </span>`);
    } else {
      parts.push(`<span>${answers[answerIndex]}</span>`);
      answerIndex++;
    }
  });
  return parts.join(" , ");
}

function formatTextPartsForDisplay(textParts) {
  return textParts
    .map(function (part) {
      if (typeof part === "string") return part;
      if (part.fraction) {
        const { whole, numerator, denominator } = part.fraction;
        return `<span class="display-fraction"><span class="fraction-part"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span></span>`;
      }
      return "";
    })
    .join("");
}

function formatFractionForDisplay(option) {
  if (option && option.fraction) {
    const { whole, numerator, denominator } = option.fraction;
    let html = '<span class="display-fraction">';
    if (whole !== undefined && whole !== "" && whole !== null) {
      html += `<span class="whole-part">${whole}</span><span class="fraction-part"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span>`;
    } else {
      html += `<span class="fraction-part"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span>`;
    }
    html += "</span>";
    return html;
  }
  return option.text || option;
}

function checkDiagramAnswer(givenAnswers, question) {
  const d = question.diagram;
  const slots = d.slots || [];
  const correct = question.answer || [];

  var allCorrect = slots.every((id, idx) => {
    return (
      givenAnswers[idx] &&
      givenAnswers[idx].trim().toLowerCase() ===
        correct[idx].trim().toLowerCase()
    );
  });

  if (
    question.hcf &&
    question.hcfId &&
    !question.hcfFixed &&
    correct[slots.length] !== undefined
  ) {
    var hcfIdx = slots.length;
    allCorrect =
      allCorrect &&
      givenAnswers[hcfIdx] &&
      givenAnswers[hcfIdx].trim().toLowerCase() ===
        correct[hcfIdx].trim().toLowerCase();
  }

  return allCorrect;
}

function buildDiagramDisplayString(answers, question) {
  const d = question.diagram;
  const slots = d.slots || [];
  var parts = slots.map((id, idx) => {
    var val = answers[idx] || "?";
    return `<span>${val}</span>`;
  });
  if (question.hcf && question.hcfId && answers[slots.length] !== undefined) {
    parts.push(`<span>HCF: ${answers[slots.length]}</span>`);
  }
  return parts.join(" , ");
}

function buildDiagramSVGForResult(
  question,
  answers,
  correctAnswers,
  showColors,
) {
  const d = question.diagram;
  const op = d.op || "×";
  const aid = d.arrowId + "_result_" + Math.random().toString(36).slice(2, 7);
  const slots = d.slots || [];
  let slotIdx = 0;

  function resolveSlot(diagramValue) {
    if (diagramValue !== "") return { val: diagramValue, fixed: true };
    const idx = slotIdx++;
    const val = answers && answers[idx] !== undefined ? answers[idx] : "?";
    const correct =
      correctAnswers && correctAnswers[idx] !== undefined
        ? correctAnswers[idx]
        : val;
    const isRight = val.trim().toLowerCase() === correct.trim().toLowerCase();
    return {
      val,
      fixed: false,
      color: showColors ? (isRight ? "#4CAF50" : "#f44336") : "#111",
      bg: showColors ? (isRight ? "#d4edda" : "#f8d7da") : "white",
    };
  }

  function textSlot(diagramValue, tx, ty, anchor, fontSize) {
    const r = resolveSlot(diagramValue);
    const col = r.fixed ? "#111" : r.color;
    return `<text x="${tx}" y="${ty}" text-anchor="${anchor}" font-size="${fontSize}" font-weight="bold" fill="${col}">${r.val}</text>`;
  }

  function labelSlotStatic(diagramValue, ty) {
    if (diagramValue !== "") {
      return `<text x="245" y="${ty}" text-anchor="middle" font-size="20" font-weight="bold" fill="#222">${op} ${diagramValue}</text>`;
    } else {
      const idx = slotIdx++;
      const val = answers && answers[idx] !== undefined ? answers[idx] : "?";
      const correct =
        correctAnswers && correctAnswers[idx] !== undefined
          ? correctAnswers[idx]
          : val;
      const isRight = val.trim().toLowerCase() === correct.trim().toLowerCase();
      const col = showColors ? (isRight ? "#4CAF50" : "#f44336") : "#111";
      return `<text x="202" y="${ty}" text-anchor="end" font-size="22" font-weight="bold" fill="#222">${op}</text>
              <text x="275" y="${ty}" text-anchor="middle" font-size="22" font-weight="bold" fill="${col}">${val}</text>`;
    }
  }

  const fracNumSVG = textSlot(d.fracNum, 58, 85, "middle", 62);
  const fracDenSVG = textSlot(d.fracDen, 58, 170, "middle", 62);
  const topSVG = labelSlotStatic(d.topLabel, 22);
  const botSVG = labelSlotStatic(d.botLabel, 218);
  const resNumSVG = textSlot(d.resNum, 432, 85, "middle", 62);
  const resDenSVG = textSlot(d.resDen, 432, 170, "middle", 62);

  let hcfHTML = "";
  if (question.hcf && question.hcfId) {
    const hcfIdx = slots.length;
    const hcfVal =
      answers && answers[hcfIdx] !== undefined ? answers[hcfIdx] : "?";
    const hcfCorrect =
      correctAnswers && correctAnswers[hcfIdx] !== undefined
        ? correctAnswers[hcfIdx]
        : hcfVal;
    const hcfRight =
      hcfVal.trim().toLowerCase() === hcfCorrect.trim().toLowerCase();
    const hcfCol = showColors ? (hcfRight ? "#4CAF50" : "#f44336") : "#111";
    hcfHTML = `<div style="display:flex;align-items:center;gap:8px;margin-top:10px;font-size:1.1em;font-weight:bold;">
      <span style="font-style:italic;">HCF =</span>
      <span style="color:${hcfCol};font-weight:bold;">${hcfVal}</span>
    </div>`;
  }

  return `
  <div style="display:flex;flex-direction:column;align-items:center;">
    <svg width="520" height="230" viewBox="0 0 520 230" style="overflow:visible;max-width:100%;">
      <defs>
        <marker id="atop-${aid}" markerWidth="10" markerHeight="10" refX="9" refY="3.5" orient="auto">
          <path d="M0,0 L0,7 L10,3.5 z" fill="#333"/>
        </marker>
        <marker id="abot-${aid}" markerWidth="10" markerHeight="10" refX="9" refY="3.5" orient="auto">
          <path d="M0,0 L0,7 L10,3.5 z" fill="#333"/>
        </marker>
      </defs>
      ${fracNumSVG}
      <line x1="12" y1="103" x2="104" y2="103" stroke="#111" stroke-width="5"/>
      ${fracDenSVG}
      <text x="245" y="128" text-anchor="middle" font-size="52" font-weight="bold" fill="#222">=</text>
      ${topSVG}
      <path d="M 108 78 Q 255 28 388 78" stroke="#333" stroke-width="2.8" fill="none" marker-end="url(#atop-${aid})"/>
      <path d="M 108 155 Q 255 205 388 155" stroke="#333" stroke-width="2.8" fill="none" marker-end="url(#abot-${aid})"/>
      ${botSVG}
      ${resNumSVG}
      <line x1="390" y1="108" x2="475" y2="108" stroke="#444" stroke-width="4"/>
      ${resDenSVG}
    </svg>
    ${hcfHTML}
  </div>`;
}

// ─── Helper: check new input-based types against "correct" or "answer" array ──
// New types use "correct" key, old types use "answer" key.
// This helper handles both and also handles array-of-accepted values per slot.
function checkNewTypeAnswer(givenAnswers, question) {
  const correctArr = question.correct || question.answer || [];
  if (!givenAnswers || !Array.isArray(givenAnswers)) return false;
  return correctArr.every((correctVal, idx) => {
    const given = (givenAnswers[idx] || "").trim().toLowerCase();
    if (Array.isArray(correctVal)) {
      return correctVal
        .map((v) => String(v).trim().toLowerCase())
        .includes(given);
    }
    return given === String(correctVal).trim().toLowerCase();
  });
}

function buildNewTypeDisplayString(answers) {
  if (!answers || !Array.isArray(answers))
    return "<span style='color:red'>Not Answered</span>";
  return answers.map((v) => `<span>${v || "?"}</span>`).join(" , ");
}

function displayResults() {
  // window.location.href = './graph.html'

  score = Ansgiven.reduce((total, answer, index) => {
    var q = questions[index];
    var isCorrect = false;

    if (q.diagram) {
      if (answer && Array.isArray(answer)) {
        isCorrect = checkDiagramAnswer(answer, q);
      }
    } else if (q.input && Array.isArray(q.input)) {
      if (answer && Array.isArray(answer) && Array.isArray(q.answer)) {
        if (q.unorderedFractions) {
          var studentSet = buildRationalSet(answer, q);
          var correctSet = buildRationalSet(q.answer, q);
          isCorrect = JSON.stringify(studentSet) === JSON.stringify(correctSet);
        } else {
          isCorrect = q.answer.every(
  (correctAnswer, idx) => answer[idx] && answersMatch(answer[idx], correctAnswer)
);
        }
      }
    } else if (
      q.type === "chain-fraction" ||
      q.type === "fraction-to-percent" ||
      q.type === "division" ||
      q.type === "addition" ||
      q.type === "subtraction" ||
      q.type === "multiply" ||
      q.type === "multiply-input" ||
      q.type === "table" ||
      q.type === "drop-down"
    ) {
      isCorrect = checkNewTypeAnswer(answer, q);
    } else {
      // MCQ
      isCorrect = answer === q.answer;
    }

    return isCorrect ? total + 1 : total;
  }, 0);

  saveToLocalStorage(topicName + "_score", score);
  saveToLocalStorage(topicName + "_completed", "true");

  var home =
    "<a href='./graph.html'><b class='btn btn-success next-btn-progress'>Click here to View Report</b></a><br>";
  saveToLocalStorage(topicName + "_results_content", home);

  var questionsPerPage = 5;
  var numberOfPages = Math.ceil(questions.length / questionsPerPage);
  var questionContent = "";

  for (var page = 0; page < numberOfPages; page++) {
    var start = page * questionsPerPage;
    var end = Math.min(start + questionsPerPage, questions.length);
    var pageDiv =
      "<div class='question-page' style='display:" +
      (page === 0 ? "block" : "none") +
      ";'><h2>Page " +
      (page + 1) +
      "</h2>";

    for (var j = start; j < end; j++) {
      var quesgroup = questions[j];

      var questionDisplay = "";
      if (Array.isArray(quesgroup.question)) {
        questionDisplay = quesgroup.question
          .map((part) => {
            if (typeof part === "string") return part;
            if (part.fraction) return formatFractionForDisplay(part);
            return part;
          })
          .join("");
      } else {
        questionDisplay = quesgroup.question;
      }

      var questionImageContent = "";
      if (quesgroup.image) {
        questionImageContent =
          "<br><img src='" +
          quesgroup.image +
          "' alt='Question Image' style='max-width:300px;max-height:200px;object-fit:contain;border-radius:8px;margin:10px 0;'><br>";
      }

      var ansContent = "";
      var givenContent = "";

      if (quesgroup.diagram) {
        var correctAnswers = quesgroup.answer || [];
        ansContent = buildDiagramSVGForResult(
          quesgroup,
          correctAnswers,
          correctAnswers,
          false,
        );
        var givenAnswers = Ansgiven[j];
        if (givenAnswers && Array.isArray(givenAnswers)) {
          givenContent = buildDiagramSVGForResult(
            quesgroup,
            givenAnswers,
            correctAnswers,
            true,
          );
        } else {
          givenContent = "<span style='color:red'>Not Answered</span>";
        }
      } else if (quesgroup.input && Array.isArray(quesgroup.input)) {
        var correctAnswers = quesgroup.answer || [];
        ansContent = buildDisplayString(correctAnswers, quesgroup);
        var givenAnswers = Ansgiven[j];
        if (givenAnswers && Array.isArray(givenAnswers)) {
          var isCorrect;
          if (quesgroup.unorderedFractions) {
            var studentSet = buildRationalSet(givenAnswers, quesgroup);
            var correctSet = buildRationalSet(correctAnswers, quesgroup);
            isCorrect =
              JSON.stringify(studentSet) === JSON.stringify(correctSet);
            givenContent =
              "<span style='color:" +
              (isCorrect ? "inherit" : "red") +
              ";'>" +
              buildDisplayString(givenAnswers, quesgroup) +
              "</span>";
          } else {
            isCorrect = correctAnswers.every(
  (ca, idx) => givenAnswers[idx] && answersMatch(givenAnswers[idx], ca)
);
            givenContent =
              "<span style='color:" +
              (isCorrect ? "inherit" : "red") +
              ";'>" +
              buildDisplayString(givenAnswers, quesgroup) +
              "</span>";
          }
        } else {
          givenContent = "<span style='color:red'>Not Answered</span>";
        }
      } else if (
        quesgroup.type === "chain-fraction" ||
        quesgroup.type === "fraction-to-percent" ||
        quesgroup.type === "division" ||
        quesgroup.type === "addition" ||
        quesgroup.type === "subtraction" ||
        quesgroup.type === "multiply" ||
        quesgroup.type === "multiply-input" ||
        quesgroup.type === "table" ||
        quesgroup.type === "drop-down"
      ) {
        var correctArr = quesgroup.correct || quesgroup.answer || [];
        var givenAnswers = Ansgiven[j];
        var isCorrect = checkNewTypeAnswer(givenAnswers, quesgroup);

        if (quesgroup.type === "chain-fraction") {
          var correctAnswers = correctArr.map((v) =>
            Array.isArray(v) ? v[0] : v,
          );
          ansContent = buildChainFractionSVGForResult(
            quesgroup,
            correctAnswers,
          );
          if (givenAnswers && Array.isArray(givenAnswers)) {
            givenContent = buildChainFractionSVGForResult(
              quesgroup,
              givenAnswers,
            );
          } else {
            givenContent = "<span style='color:red'>Not Answered</span>";
          }
        } else {
          ansContent = correctArr.join(" , ");
          if (givenAnswers && Array.isArray(givenAnswers)) {
            givenContent =
              "<span style='color:" +
              (isCorrect ? "inherit" : "red") +
              ";'>" +
              givenAnswers.join(" , ") +
              "</span>";
          } else {
            givenContent = "<span style='color:red'>Not Answered</span>";
          }
        }
      } else {
        // MCQ
        var ans = quesgroup.options[quesgroup.answer];
        var givenAnswer =
          Ansgiven[j] !== undefined ? quesgroup.options[Ansgiven[j]] : null;

        if (ans.image) {
          ansContent =
            "<img src='" +
            ans.image +
            "' alt='Answer Image' style='width:400px;height:100px;'>";
        } else if (ans.fraction) {
          ansContent = formatFractionForDisplay(ans);
        } else if (ans.textParts) {
          ansContent = formatTextPartsForDisplay(ans.textParts);
        } else {
          ansContent = getOptionLabel(ans);
        }

        if (givenAnswer) {
          var isCorrect = Ansgiven[j] === quesgroup.answer;
          if (givenAnswer.image) {
            givenContent =
              "<img src='" +
              givenAnswer.image +
              "' alt='Given Answer Image' style='width:400px;height:100px;" +
              (isCorrect ? "" : "border:2px solid red;") +
              "'>";
          } else if (givenAnswer.fraction) {
            givenContent =
              "<span style='color:" +
              (isCorrect ? "inherit" : "red") +
              ";'>" +
              formatFractionForDisplay(givenAnswer) +
              "</span>";
          } else if (givenAnswer.textParts) {
            givenContent =
              "<span style='color:" +
              (isCorrect ? "inherit" : "red") +
              ";'>" +
              formatTextPartsForDisplay(givenAnswer.textParts) +
              "</span>";
          } else {
            givenContent =
              "<span style='color:" +
              (isCorrect ? "inherit" : "red") +
              ";'>" +
              getOptionLabel(givenAnswer) +
              "</span>";
          }
        } else {
          givenContent = "<span style='color:red'>Not Answered</span>";
        }
      }

      var num = j + 1;
      pageDiv +=
        "Q." +
        num +
        " " +
        questionDisplay +
        questionImageContent +
        "<br>Correct Answer: " +
        ansContent +
        "<br>Answer Given: " +
        givenContent +
        "<br><br>";
    }

    pageDiv += "</div>";
    questionContent += pageDiv;
  }

  saveToLocalStorage(topicName + "_question_content", questionContent);

  document.getElementById("picdiv").innerHTML = "";
  document.getElementById("picdiv").style.display = "none";
  document.getElementById("questiondiv").style.display = "none";
  document.getElementById("nextbtn").style.textAlign = "center";

  confetti({ particleCount: 200, spread: 70, origin: { y: 0.6 } });
  var sound = new Audio("./assests/sounds/well-done.mp3");
  sound.play();
  setTimeout(() => {
    window.location.href = "./graph.html";
  }, 1500);
}

function buildChainFractionSVGForResult(question, answers) {
  const d = question.chainFraction;
  const slots = d.slots || [];

  function filledFrac(value, rx, ry, rw, rh, color) {
    return `
    <rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="8" ry="8" 
      fill="${color === "red" ? "#f8d7da" : "#d4edda"}" stroke="${color}" stroke-width="3"/>
    <text x="${rx + rw / 2}" y="${ry + rh / 2 + 8}" text-anchor="middle" 
      font-size="22" font-weight="bold" fill="${color === "red" ? "#721c24" : "#155724"}">${value}</text>`;
  }

  function filledLabel(value, lx, ly, color) {
    return `
    <rect x="${lx}" y="${ly}" width="44" height="32" rx="6" 
      fill="${color === "red" ? "#f8d7da" : "#d4edda"}" stroke="${color}" stroke-width="2.5"/>
    <text x="${lx + 22}" y="${ly + 21}" text-anchor="middle" 
      font-size="18" font-weight="bold" fill="${color === "red" ? "#721c24" : "#155724"}">${value}</text>`;
  }

  const W = 620,
    H = 220;
  const bw = 80,
    bh = 54;
  const lineY = 96;
  const fy_num = 30,
    fy_den = 112;
  const f1x = 20,
    f2x = 220,
    f3x = 470;
  const arr1MidX = (f1x + bw + f2x) / 2;
  const aid = d.arrowId + "_result_" + Math.random().toString(36).slice(2, 7);

  let slotIdx = 0;
  function getVal(idx) {
    return answers && answers[idx] !== undefined ? answers[idx] : "?";
  }
  function getColor(idx, correctArr) {
    const given =
      answers && answers[idx] !== undefined
        ? String(answers[idx]).trim().toLowerCase()
        : "";
    const correct =
      correctArr && correctArr[idx] !== undefined
        ? String(correctArr[idx]).trim().toLowerCase()
        : "";
    if (Array.isArray(correctArr[idx])) {
      return correctArr[idx]
        .map((v) => String(v).trim().toLowerCase())
        .includes(given)
        ? "#4CAF50"
        : "#f44336";
    }
    return given === correct ? "#4CAF50" : "#f44336";
  }

  const correctArr = question.correct || question.answer || [];

  // slot indices: 0=f1num, 1=f1den, 2=f2num, 3=f2den, 4=label, 5=f3num, 6=f3den
  const f1n = filledFrac(
    getVal(0),
    f1x,
    fy_num,
    bw,
    bh,
    getColor(0, correctArr),
  );
  const f1d = filledFrac(
    getVal(1),
    f1x,
    fy_den,
    bw,
    bh,
    getColor(1, correctArr),
  );
  const f2n = filledFrac(
    getVal(2),
    f2x,
    fy_num,
    bw,
    bh,
    getColor(2, correctArr),
  );
  const f2d = filledFrac(
    getVal(3),
    f2x,
    fy_den,
    bw,
    bh,
    getColor(3, correctArr),
  );
  const topLbl =
    d.label1Top !== ""
      ? `<rect x="${arr1MidX - 22}" y="-10" width="44" height="32" rx="6" fill="white" stroke="#444" stroke-width="2.5"/>
       <text x="${arr1MidX}" y="10" text-anchor="middle" font-size="18" font-weight="bold" fill="#111">${d.label1Top}</text>`
      : filledLabel(getVal(4), arr1MidX - 22, -10, getColor(4, correctArr));
  const lbl =
    d.label1Bot !== ""
      ? `<rect x="${arr1MidX - 22}" y="${H - 36}" width="44" height="32" rx="6" fill="white" stroke="#444" stroke-width="2.5"/>
       <text x="${arr1MidX}" y="${H - 15}" text-anchor="middle" font-size="18" font-weight="bold" fill="#111">${d.label1Bot}</text>`
      : filledLabel(getVal(4), arr1MidX - 22, H - 36, getColor(4, correctArr));
  let f3n, f3d, f3line = `<line x1="${f3x}" y1="${lineY}" x2="${f3x + bw}" y2="${lineY}" stroke="#111" stroke-width="5"/>`;
if (d.endBox) {
    const by = lineY - bh/2;
    const col = getColor(5, correctArr);
    f3n = `
    <rect x="${f3x}" y="${by}" width="${bw}" height="${bh}" rx="8" ry="8"
      fill="${col === '#f44336' ? '#f8d7da' : '#d4edda'}" stroke="${col}" stroke-width="3"/>
    <text x="${f3x+bw/2}" y="${by+bh/2+8}" text-anchor="middle"
      font-size="22" font-weight="bold" fill="${col === '#f44336' ? '#721c24' : '#155724'}">${getVal(5)}</text>
    <text x="${f3x+bw+8}" y="${lineY+10}" font-size="26" font-weight="bold" fill="#111">${d.endBox.suffix}</text>`;
    f3d = '';
    f3line = '';
} else {
    f3n = filledFrac(getVal(5), f3x, fy_num, bw, bh, getColor(5, correctArr));
    f3d = filledFrac(getVal(6), f3x, fy_den, bw, bh, getColor(6, correctArr));
}

  return `
  <div style="display:flex;justify-content:center;align-items:center;overflow-x:auto;padding-top:20px;">
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="overflow:visible;max-width:100%;">
      <defs>
        <marker id="arr-top-${aid}" markerWidth="10" markerHeight="10" refX="9" refY="3.5" orient="auto">
          <path d="M0,0 L0,7 L10,3.5 z" fill="#333"/>
        </marker>
        <marker id="arr-bot-${aid}" markerWidth="10" markerHeight="10" refX="9" refY="3.5" orient="auto">
          <path d="M0,0 L0,7 L10,3.5 z" fill="#333"/>
        </marker>
      </defs>
      ${f1n}
      <line x1="${f1x}" y1="${lineY}" x2="${f1x + bw}" y2="${lineY}" stroke="#111" stroke-width="5"/>
      ${f1d}
      <text x="${(f1x + bw + f2x) / 2}" y="${lineY + 12}" text-anchor="middle" font-size="44" font-weight="bold" fill="#222">=</text>
      <text x="${arr1MidX - 28}" y="10" text-anchor="middle" font-size="17" font-weight="bold" fill="#222">${d.op1 || "×"}</text>
      ${topLbl}
      <path d="M ${f1x + bw + 6} ${fy_num + 20} Q ${arr1MidX} 5 ${f2x - 6} ${fy_num + 20}" stroke="#333" stroke-width="2.5" fill="none" marker-end="url(#arr-top-${aid})"/>
      <path d="M ${f1x + bw + 6} ${fy_den + 30} Q ${arr1MidX} ${H - 5} ${f2x - 6} ${fy_den + 30}" stroke="#333" stroke-width="2.5" fill="none" marker-end="url(#arr-bot-${aid})"/>
      <text x="${arr1MidX - 30}" y="${H - 15}" text-anchor="middle" font-size="17" font-weight="bold" fill="#222">${d.op1 || "×"}</text>
      ${lbl}
      ${f2n}
      <line x1="${f2x}" y1="${lineY}" x2="${f2x + bw}" y2="${lineY}" stroke="#111" stroke-width="5"/>
      ${f2d}
      <text x="${(f2x + bw + f3x) / 2}" y="${lineY + 12}" text-anchor="middle" font-size="44" font-weight="bold" fill="#222">=</text>
      ${f3n}
      ${f3line}
      ${f3d}
    </svg>
  </div>`;
}
function showPage(page) {
  document.querySelectorAll(".question-page").forEach((p, index) => {
    p.style.display = index === page ? "block" : "none";
  });
}

function getOptionLabel(option) {
  if (option.endsWith && option.endsWith(".mp3")) {
    var label = option.split("/").pop().replace(".mp3", "");
    return label.charAt(0).toUpperCase() + label.slice(1);
  }
  return option.text || option;
}

function playOptionSound(option) {
  new Audio(option).play();
}
