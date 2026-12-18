/**
 * QUESTION CLASS - displays and handles a single question
 */

const TIME_LIMIT = 15; // seconds per question
const WARNING_AT = 5; // add "warning" class at/below this
const TRANSITION_DELAY = 1500; // ms to show the result before moving on

class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;

    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.wrongAnswers = this.questionData.incorrect_answers.map((a) =>
      this.decodeHtml(a)
    );
    this.allAnswers = this.shuffleAnswers();

    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = TIME_LIMIT;

    // keep a reference so the same function can be removed later
    this.handleKeydown = this.handleKeydown.bind(this);
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return doc.documentElement.textContent;
  }

  // Escape for use inside HTML text / attributes
  escape(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML.replace(/"/g, "&quot;");
  }

  shuffleAnswers() {
    const arr = [...this.wrongAnswers, this.correctAnswer];
    // True/False keeps a fixed order: True, False
    if (this.questionData.type === "boolean") {
      return ["True", "False"];
    }
    // Fisher-Yates
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  displayQuestion() {
    const total = this.quiz.numberOfQuestions;
    const difficulty = this.quiz.difficulty;
    const diffIcons = {
      easy: "fa-face-smile",
      medium: "fa-face-meh",
      hard: "fa-skull",
    };

    const answersHtml = this.allAnswers
      .map(
        (answer, i) => `
        <button class="answer-btn" data-answer="${this.escape(answer)}">
          <span class="answer-key">${i + 1}</span>
          <span class="answer-text">${this.escape(answer)}</span>
        </button>`
      )
      .join("");

    this.container.innerHTML = `
      <div class="game-card question-card">
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${this.index + 1}/${total}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width: ${this.getProgress()}%"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${this.escape(this.category)}</span>
          </div>
          <div class="stat-badge difficulty ${difficulty}">
            <i class="fa-solid ${diffIcons[difficulty]}"></i>
            <span>${difficulty}</span>
          </div>
          <div class="stat-badge timer">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value">${this.timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${this.index + 1}/${total}</span>
          </div>
        </div>

        <h2 class="question-text">${this.escape(this.question)}</h2>

        <div class="answers-grid">${answersHtml}</div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-${this.allAnswers.length} to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value">${this.quiz.score}</div>
          </div>
        </div>
      </div>`;

    this.addEventListeners();
    this.startTimer();
  }

  /* ---------- Events ---------- */

  handleKeydown(e) {
    const keys = this.allAnswers.map((_, i) => String(i + 1));
    if (!keys.includes(e.key)) return;
    const buttons = this.container.querySelectorAll(".answer-btn");
    this.checkAnswer(buttons[Number(e.key) - 1]);
  }

  addEventListeners() {
    this.container.querySelectorAll(".answer-btn").forEach((btn) => {
      btn.addEventListener("click", () => this.checkAnswer(btn));
    });
    document.addEventListener("keydown", this.handleKeydown);
  }

  removeEventListeners() {
    document.removeEventListener("keydown", this.handleKeydown);
  }

  /* ---------- Timer ---------- */

  startTimer() {
    const badge = this.container.querySelector(".stat-badge.timer");
    const display = this.container.querySelector(".timer-value");

    this.timerInterval = setInterval(() => {
      this.timeRemaining--;
      display.textContent = this.timeRemaining;

      if (this.timeRemaining <= WARNING_AT) badge.classList.add("warning");

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    clearInterval(this.timerInterval);
    this.timerInterval = null;
  }

  handleTimeUp() {
    if (this.answered) return;
    this.answered = true;
    this.removeEventListeners();
    playTimeUp();

    this.container.querySelectorAll(".answer-btn").forEach((btn) => {
      if (this.isCorrect(btn)) btn.classList.add("correct");
      else btn.classList.add("disabled");
    });

    const msg = document.createElement("div");
    msg.className = "time-up-message";
    msg.innerHTML = `<i class="fa-solid fa-clock"></i> TIME'S UP!`;
    this.container
      .querySelector(".answers-grid")
      .insertAdjacentElement("afterend", msg);

    this.animateQuestion(400);
  }

  /* ---------- Answering ---------- */

  isCorrect(btn) {
    return (
      btn.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()
    );
  }

  checkAnswer(choiceElement) {
    if (this.answered || !choiceElement) return;
    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    if (this.isCorrect(choiceElement)) {
      choiceElement.classList.add("correct");
      this.quiz.incrementScore();
      playCorrect();
      const scoreEl = this.container.querySelector(".score-item-value");
      if (scoreEl) scoreEl.textContent = this.quiz.score;
    } else {
      choiceElement.classList.add("wrong");
      playWrong();
      this.highlightCorrectAnswer();
    }

    this.container.querySelectorAll(".answer-btn").forEach((btn) => {
      if (
        btn !== choiceElement &&
        !btn.classList.contains("correct-reveal")
      ) {
        btn.classList.add("disabled");
      }
    });

    this.animateQuestion(400);
  }

  highlightCorrectAnswer() {
    this.container.querySelectorAll(".answer-btn").forEach((btn) => {
      if (this.isCorrect(btn)) btn.classList.add("correct-reveal");
    });
  }

  /* ---------- Navigation ---------- */

  getNextQuestion() {
    if (this.quiz.nextQuestion()) {
      const next = new Question(this.quiz, this.container, this.onQuizEnd);
      next.displayQuestion();
    } else {
      this.container.innerHTML = this.quiz.endQuiz();
      const playAgain = this.container.querySelector(".btn-restart");
      if (playAgain) {
        playAgain.addEventListener("click", () => this.onQuizEnd());
      }
    }
  }

  animateQuestion(duration) {
    setTimeout(() => {
      const card = this.container.querySelector(".question-card");
      if (card) card.classList.add("exit");
      setTimeout(() => this.getNextQuestion(), duration);
    }, TRANSITION_DELAY);
  }
}
