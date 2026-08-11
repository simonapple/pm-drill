(function () {
  const TIMER_DURATION = 5 * 60;
  const DANGER_THRESHOLD = 60;

  const questionEl = document.getElementById("question");
  const difficultyBadgeEl = document.getElementById("difficultyBadge");
  const difficultyFilterEl = document.getElementById("difficultyFilter");
  const timerEl = document.getElementById("timer");
  const nextBtn = document.getElementById("nextBtn");
  const startBtn = document.getElementById("startBtn");
  const resetBtn = document.getElementById("resetBtn");

  const SEEN_STORAGE_KEY = "pmDrillSeenIndices";
  const COUNT_STORAGE_KEY = "pmDrillQuestionCount";

  let lastIndex = -1;
  let remainingSeconds = TIMER_DURATION;
  let intervalId = null;
  let seenIndices = loadSeenIndices();

  function loadSeenIndices() {
    try {
      const storedCount = window.localStorage.getItem(COUNT_STORAGE_KEY);
      const storedSeen = window.localStorage.getItem(SEEN_STORAGE_KEY);
      if (storedCount !== String(QUESTIONS.length) || !storedSeen) {
        return new Set();
      }
      return new Set(JSON.parse(storedSeen));
    } catch (e) {
      return new Set();
    }
  }

  function saveSeenIndices() {
    try {
      window.localStorage.setItem(COUNT_STORAGE_KEY, String(QUESTIONS.length));
      window.localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify([...seenIndices]));
    } catch (e) {
      // localStorage unavailable (e.g. blocked) — seen tracking just won't persist across reloads
    }
  }

  function getFilteredIndices() {
    const filter = difficultyFilterEl.value;
    const indices = [];
    for (let i = 0; i < QUESTIONS.length; i++) {
      if (filter === "all" || QUESTIONS[i].difficulty === filter) {
        indices.push(i);
      }
    }
    return indices;
  }

  function pickQuestion() {
    const pool = getFilteredIndices();
    if (pool.length === 0) {
      return -1;
    }

    let available = pool.filter(function (i) {
      return !seenIndices.has(i);
    });

    if (available.length === 0) {
      // Deck exhausted for this filter — reshuffle by forgetting what's been seen within it.
      pool.forEach(function (i) {
        seenIndices.delete(i);
      });
      available = pool;
    }

    if (available.length === 1) {
      return available[0];
    }

    let index;
    do {
      index = available[Math.floor(Math.random() * available.length)];
    } while (index === lastIndex);
    return index;
  }

  function showNextQuestion() {
    const index = pickQuestion();
    if (index === -1) {
      questionEl.textContent = "No questions match this difficulty.";
      difficultyBadgeEl.textContent = "";
      difficultyBadgeEl.className = "badge";
      resetTimer();
      return;
    }
    lastIndex = index;
    seenIndices.add(index);
    saveSeenIndices();
    questionEl.textContent = QUESTIONS[index].text;
    difficultyBadgeEl.textContent = QUESTIONS[index].difficulty;
    difficultyBadgeEl.className = "badge badge-" + QUESTIONS[index].difficulty;
    resetTimer();
  }

  function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return minutes + ":" + String(seconds).padStart(2, "0");
  }

  function renderTimer() {
    timerEl.textContent = formatTime(remainingSeconds);
    timerEl.classList.toggle("danger", remainingSeconds < DANGER_THRESHOLD);
  }

  function tick() {
    remainingSeconds -= 1;
    if (remainingSeconds <= 0) {
      remainingSeconds = 0;
      renderTimer();
      clearInterval(intervalId);
      intervalId = null;
      return;
    }
    renderTimer();
  }

  function startTimer() {
    if (intervalId !== null) {
      clearInterval(intervalId);
    }
    remainingSeconds = TIMER_DURATION;
    renderTimer();
    intervalId = setInterval(tick, 1000);
  }

  function resetTimer() {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
    remainingSeconds = TIMER_DURATION;
    renderTimer();
  }

  nextBtn.addEventListener("click", showNextQuestion);
  startBtn.addEventListener("click", startTimer);
  resetBtn.addEventListener("click", resetTimer);
  difficultyFilterEl.addEventListener("change", showNextQuestion);

  document.addEventListener("keydown", function (e) {
    if (e.repeat) {
      return;
    }
    if (e.code === "Space") {
      e.preventDefault();
      showNextQuestion();
    } else if (e.code === "KeyT") {
      e.preventDefault();
      startTimer();
    }
  });

  showNextQuestion();
})();
