"use strict";

const timeline = document.querySelector("#timeline-demo");
const timelineControls = timeline.querySelector(".timeline-controls");
const timelineButtons = [...timelineControls.querySelectorAll("button")];
const timelineGraphic = timeline.querySelector(".timeline-visual");
const timelineLesson = timeline.querySelector(".timeline-lesson");
const examplesByTime = {
  past: { simple: 3, ongoing: 7, finished: 6, duration: 10 },
  present: { simple: 1, ongoing: 2, finished: 4, duration: 12 },
  future: { simple: 5, ongoing: 8, finished: 11, duration: 13 },
};

for (const button of timelineButtons) {
  button.addEventListener("click", () => {
    const time = button.dataset.timeChoice ?? timelineGraphic.dataset.time;
    const view = button.dataset.view ?? timelineGraphic.dataset.current;
    const lessonId = "bai-" + examplesByTime[time][view];
    const lesson = document.getElementById(lessonId);
    const example = lesson.querySelector(".tense-scene");

    timelineGraphic.dataset.time = time;
    timelineGraphic.dataset.current = view;
    timelineGraphic.querySelector(".timeline-label").textContent = example.dataset.moment;
    timeline.querySelector(".timeline-name").textContent = lesson.querySelector(".lesson-title strong").textContent;
    for (const part of ["en", "vi", "why"]) {
      const source = example.querySelector(".scene-" + part);
      timeline.querySelector(".timeline-" + part).replaceChildren(...[...source.childNodes].map(node => node.cloneNode(true)));
    }
    timelineLesson.href = "#" + lessonId;
    for (const control of timelineButtons) {
      const selected = control.dataset.timeChoice === time || control.dataset.view === view;
      control.setAttribute("aria-pressed", String(selected));
    }
  });
}
timelineControls.hidden = false;

const studyMode = document.querySelector("#study-mode");
const studyModeButtons = [...studyMode.querySelectorAll("[data-mode]")];
const studyCourse = document.querySelector("#bai-hoc");
const studyModeKey = "so-tay-cac-thi:v1:study-mode";

function setStudyMode(mode) {
  studyCourse.dataset.studyMode = mode;
  for (const button of studyModeButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  }
}

let savedStudyMode = "summary";
try {
  if (localStorage.getItem(studyModeKey) === "detail") {
    savedStudyMode = "detail";
  }
} catch {
  // The reader can still switch modes during this visit.
}
setStudyMode(savedStudyMode);
studyMode.hidden = false;

for (const button of studyModeButtons) {
  button.addEventListener("click", () => {
    setStudyMode(button.dataset.mode);
    try {
      localStorage.setItem(studyModeKey, button.dataset.mode);
    } catch {
      // The selected mode remains active during this visit.
    }
  });
}


const lessonLinks = [...document.querySelectorAll(".lesson-links a")];
const completionInputs = [...document.querySelectorAll("[data-completion]")];
const progress = document.querySelector("#study-progress");
const progressCount = document.querySelector("#lesson-count");
const progressText = document.querySelector(".progress-text");
const storagePrefix = "so-tay-cac-thi:v1:bai-";

function showLesson(hash, focusSummary = false) {
  if (!/^#bai-\d+$/.test(hash)) {
    return;
  }
  const lesson = document.getElementById(hash.slice(1));
  if (!lesson) {
    return;
  }

  lesson.open = true;
  for (const link of lessonLinks) {
    if (link.hash === hash) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }
  if (focusSummary) {
    lesson.querySelector("summary").focus({ preventScroll: true });
  }
}

for (const link of document.querySelectorAll('a[href^="#bai-"]')) {
  link.addEventListener("click", event => {
    if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) {
      showLesson(link.hash, true);
    }
  });
}
window.addEventListener("hashchange", () => {
  for (const link of lessonLinks) {
    link.removeAttribute("aria-current");
  }
  showLesson(window.location.hash);
});
showLesson(window.location.hash);

function updateProgress() {
  let count = 0;
  for (const input of completionInputs) {
    const link = lessonLinks.find(item => item.hash === "#bai-" + input.dataset.completion);
    link.toggleAttribute("data-done", input.checked);
    if (input.checked && !input.hasAttribute("data-optional")) {
      count += 1;
    }
  }
  progress.value = count;
  progressCount.textContent = String(count);
}

for (const input of completionInputs) {
  const key = storagePrefix + input.dataset.completion;
  try {
    input.checked = localStorage.getItem(key) === "true";
  } catch {
    // Progress remains available in this tab when storage is disabled.
  }
  input.parentElement.hidden = false;
  input.addEventListener("change", () => {
    try {
      if (input.checked) {
        localStorage.setItem(key, "true");
      } else {
        localStorage.removeItem(key);
      }
    } catch {
      // Input state still works for this page visit.
    }
    updateProgress();
  });
}
window.addEventListener("storage", event => {
  for (const input of completionInputs) {
    if (event.key === storagePrefix + input.dataset.completion) {
      input.checked = event.newValue === "true";
    }
  }
  updateProgress();
});
progress.hidden = false;
progressText.hidden = false;
updateProgress();

const quiz = document.querySelector("#quiz");
const questions = [...quiz.querySelectorAll("select")];
const quizResult = document.querySelector("#quiz-result");
const explanations = [...document.querySelectorAll("#answer-explanations li span")];
let hasGraded = false;
quiz.querySelector(".quiz-actions").hidden = false;

function clearFeedback(select) {
  delete select.closest("li").dataset.state;
  const feedback = document.getElementById(select.getAttribute("aria-describedby"));
  feedback.hidden = true;
  feedback.textContent = "";
}

quiz.addEventListener("submit", event => {
  event.preventDefault();
  let correct = 0;
  let unanswered = 0;

  for (const [index, select] of questions.entries()) {
    const row = select.closest("li");
    const feedback = document.getElementById(select.getAttribute("aria-describedby"));
    if (select.value === "") {
      unanswered += 1;
      row.dataset.state = "unanswered";
      feedback.textContent = "Bạn chưa chọn đáp án.";
    } else if (select.value === select.dataset.correct) {
      correct += 1;
      row.dataset.state = "correct";
      feedback.textContent = "Đúng. " + explanations[index].textContent;
    } else {
      row.dataset.state = "incorrect";
      const answer = document.createElement("strong");
      answer.lang = "en";
      answer.textContent = select.dataset.correct;
      feedback.replaceChildren("Đáp án đúng là ", answer, ". " + explanations[index].textContent);
    }
    feedback.hidden = false;
  }

  hasGraded = true;
  const remaining = unanswered ? " Còn " + unanswered + " câu chưa trả lời." : "";
  quizResult.textContent = "Đúng " + correct + "/" + questions.length + " câu." + remaining;
});

quiz.addEventListener("change", event => {
  if (hasGraded && event.target instanceof HTMLSelectElement) {
    clearFeedback(event.target);
    quizResult.textContent = "Đã đổi đáp án. Chấm lại để cập nhật điểm.";
  }
});

quiz.addEventListener("reset", () => {
  for (const select of questions) {
    clearFeedback(select);
  }
  hasGraded = false;
  quizResult.textContent = "";
});

const verbControls = document.querySelector("#verb-controls");
const verbSearch = document.querySelector("#verb-search");
const verbTable = document.querySelector("#verb-table");
const verbResult = document.querySelector("#verb-result");
const verbEmpty = document.querySelector("#verb-empty");

function normalizeVerbSearch(text) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
}

const verbSections = [...verbTable.tBodies].map(body => ({
  body,
  rows: [...body.querySelectorAll("[data-verb]")].map(row => ({
    row,
    text: normalizeVerbSearch([...row.cells].map(cell => cell.textContent).join(" ")),
  })),
}));

verbSearch.addEventListener("input", () => {
  const terms = normalizeVerbSearch(verbSearch.value).trim().split(/\s+/).filter(Boolean);
  let count = 0;
  for (const { body, rows } of verbSections) {
    let sectionCount = 0;
    for (const { row, text } of rows) {
      const matches = terms.every(term => text.includes(term));
      row.hidden = !matches;
      if (matches) sectionCount += 1;
    }
    body.hidden = sectionCount === 0;
    count += sectionCount;
  }
  verbResult.textContent = count + " động từ";
  verbTable.hidden = count === 0;
  verbEmpty.hidden = count > 0;
  verbTable.parentElement.scrollTop = 0;
});
verbControls.hidden = false;
