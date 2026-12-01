"use strict";

const timeline = document.querySelector("#timeline-demo");
const timelineControls = timeline.querySelector(".timeline-switches");
const timelineButtons = [...timelineControls.querySelectorAll("button")];
const timelineGraphic = timeline.querySelector(".timeline-visual");
const timelineEnglish = timeline.querySelector(".timeline-en");
const timelineVietnamese = timeline.querySelector(".timeline-vi");

const timelineExamples = {
  ongoing: ["I was cooking at eight.", "Lúc tám giờ, mình đang nấu ăn."],
  finished: ["I had finished cooking by eight.", "Đến tám giờ, mình đã nấu xong."],
  duration: ["I had been cooking for an hour by eight.", "Đến tám giờ, mình đã nấu được một tiếng."],
};

for (const button of timelineButtons) {
  button.addEventListener("click", () => {
    const view = button.dataset.view;
    const [english, vietnamese] = timelineExamples[view];
    timelineGraphic.dataset.current = view;
    timelineEnglish.textContent = english;
    timelineVietnamese.textContent = vietnamese;
    for (const control of timelineButtons) {
      control.setAttribute("aria-pressed", String(control === button));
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
