"use strict";

function setupTimeline(timeline) {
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
}

const timeline = document.querySelector("#timeline-demo");
if (timeline) setupTimeline(timeline);

function setupLessonReader(course) {
  const picker = course.querySelector("#reader-picker");
  const select = course.querySelector("#lesson-select");
  const lessons = [...course.querySelectorAll(".lesson")];
  const groups = [...course.querySelectorAll(".lesson-group")];
  const pagination = course.querySelector(".reader-pagination");
  const previous = pagination.querySelector('[data-lesson-direction="previous"]');
  const next = pagination.querySelector('[data-lesson-direction="next"]');
  const modeControls = course.querySelector("#study-mode");
  const modeButtons = [...modeControls.querySelectorAll("[data-mode]")];
  const modeKey = "so-tay-cac-thi:v1:study-mode";
  const progress = course.querySelector("#study-progress");
  const progressCount = course.querySelector("#lesson-count");
  const completionInputs = [...course.querySelectorAll("[data-completion]")];
  const storagePrefix = "so-tay-cac-thi:v1:bai-";

  function renderLesson(id) {
    const active = lessons.find(lesson => lesson.id === id);
    if (!active) return false;
    for (const lesson of lessons) {
      lesson.hidden = lesson !== active;
      lesson.open = lesson === active;
    }
    for (const group of groups) group.hidden = !group.contains(active);
    select.value = active.id;

    const index = lessons.indexOf(active);
    previous.hidden = index === 0;
    next.hidden = index === lessons.length - 1;
    if (!previous.hidden) previous.href = "#" + lessons[index - 1].id;
    if (!next.hidden) next.href = "#" + lessons[index + 1].id;
    return true;
  }

  function openLesson(id) {
    if (!renderLesson(id)) return;
    if (location.hash !== "#" + id) history.pushState(null, "", "#" + id);
    course.scrollIntoView();
    select.focus({ preventScroll: true });
  }

  const hasLessonHash = renderLesson(location.hash.slice(1));
  if (!hasLessonHash) renderLesson(lessons[0].id);
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#bai-"]');
    if (!link || !/^#bai-\d+$/.test(link.hash) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openLesson(link.hash.slice(1));
  });
  select.addEventListener("change", () => openLesson(select.value));
  window.addEventListener("hashchange", () => {
    if (renderLesson(location.hash.slice(1))) course.scrollIntoView();
  });
  picker.hidden = false;
  pagination.hidden = false;
  if (hasLessonHash) requestAnimationFrame(() => course.scrollIntoView());

  function setStudyMode(mode) {
    course.dataset.studyMode = mode;
    for (const button of modeButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
    }
  }

  setStudyMode(readPreference(modeKey) === "detail" ? "detail" : "summary");
  modeControls.hidden = false;
  for (const button of modeButtons) {
    button.addEventListener("click", () => {
      setStudyMode(button.dataset.mode);
      writePreference(modeKey, button.dataset.mode);
    });
  }

  function updateProgress() {
    const checked = completionInputs.filter(input => input.checked && !input.hasAttribute("data-optional"));
    progress.value = checked.length;
    progressCount.textContent = String(checked.length);
  }

  for (const input of completionInputs) {
    const key = storagePrefix + input.dataset.completion;
    input.checked = readPreference(key) === "true";
    input.parentElement.hidden = false;
    input.addEventListener("change", () => {
      writePreference(key, input.checked ? "true" : null);
      updateProgress();
    });
  }
  window.addEventListener("storage", event => {
    if (event.key !== null && !event.key.startsWith(storagePrefix)) return;
    for (const input of completionInputs) {
      input.checked = readPreference(storagePrefix + input.dataset.completion) === "true";
    }
    updateProgress();
  });
  updateProgress();
}

function readPreference(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writePreference(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Changes remain active while the page is open.
  }
}

const course = document.querySelector("#bai-hoc");
if (course) setupLessonReader(course);

function setupQuiz(quiz) {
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
}

const quiz = document.querySelector("#quiz");
if (quiz) setupQuiz(quiz);

function setupVerbSearch() {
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
}

const verbsPage = document.querySelector("#verb-table");
if (verbsPage) setupVerbSearch();

function setupWordViews(nav) {
  const links = [...nav.querySelectorAll("a")];
  const panels = [...document.querySelectorAll("[data-word-panel]")];

  function show(hash) {
    const active = panels.find(panel => "#" + panel.id === hash) ?? panels[0];
    for (const panel of panels) panel.hidden = panel !== active;
    for (const link of links) {
      if (link.hash === "#" + active.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }

  for (const link of links) {
    link.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
      show(link.hash);
    });
  }
  window.addEventListener("hashchange", () => show(location.hash));
  show(location.hash);
}

const wordNav = document.querySelector(".word-views");
if (wordNav) setupWordViews(wordNav);

if (document.body.dataset.page === "index") {
  const hash = location.hash;
  const movedPages = {
    "#bai-hoc": "12-thi.html#bai-hoc",
    "#bang-on": "12-thi.html#bang-on",
    "#timeline-demo": "12-thi.html#timeline-demo",
    "#tra-cuu": "tu-loai.html",
    "#tu-loai": "tu-loai.html#vai-tro",
    "#dong-tu-bat-quy-tac": "dong-tu.html#dong-tu-bat-quy-tac",
    "#luyen-tap": "luyen-tap.html#luyen-tap",
  };
  const target = /^#bai-(?:[1-9]|1[0-3])$/.test(hash) ? "12-thi.html" + hash : movedPages[hash];
  if (target) location.replace(target);
}
