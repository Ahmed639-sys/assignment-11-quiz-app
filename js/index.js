/**
 * MAIN ENTRY POINT
 */

// ---------- DOM elements ----------
const quizOptionsForm = document.getElementById("quizOptions");
const playerNameInput = document.getElementById("playerName");
const categoryInput = document.getElementById("categoryMenu");
const difficultyOptions = document.getElementById("difficultyOptions");
const questionsNumber = document.getElementById("questionsNumber");
const startQuizBtn = document.getElementById("startQuiz");
const questionsContainer = document.querySelector(".questions-container");

let currentQuiz = null;

// ---------- Loading / error ----------
function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>`;
}

function hideLoading() {
  const overlay = document.querySelector(".loading-overlay");
  if (overlay) overlay.remove();
}

function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message"></p>
      <button class="btn-play retry-btn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>`;
  // textContent => safe even if the message contains special chars
  questionsContainer.querySelector(".error-message").textContent = message;
  questionsContainer
    .querySelector(".retry-btn")
    .addEventListener("click", resetToStart);
}

// ---------- Validation ----------
function validateForm() {
  const raw = questionsNumber.value.trim();
  if (raw === "") {
    return { isValid: false, error: "Please enter the number of questions." };
  }
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) {
    return { isValid: false, error: "Minimum is 1 question." };
  }
  if (value > 50) {
    return { isValid: false, error: "Maximum is 50 questions." };
  }
  return { isValid: true, error: null };
}

function showFormError(message) {
  const old = quizOptionsForm.querySelector(".form-error");
  if (old) old.remove();

  const div = document.createElement("div");
  div.className = "form-error";
  div.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> <span></span>`;
  div.querySelector("span").textContent = message;
  quizOptionsForm.insertBefore(div, startQuizBtn);

  setTimeout(() => {
    div.style.transition = "opacity 0.4s ease";
    div.style.opacity = "0";
    setTimeout(() => div.remove(), 400);
  }, 3000);
}

// ---------- Reset ----------
function resetToStart() {
  questionsContainer.innerHTML = "";
  playerNameInput.value = "";
  questionsNumber.value = 10;

  // Click the default options so the custom selects update visually too
  document
    .querySelector('#categorySelect .custom-select-option[data-value=""]')
    .click();
  document
    .querySelector('#difficultySelect .custom-select-option[data-value="easy"]')
    .click();

  quizOptionsForm.classList.remove("hidden");
  currentQuiz = null;
}

// ---------- Start ----------
async function startQuiz() {
  const { isValid, error } = validateForm();
  if (!isValid) {
    showFormError(error);
    return;
  }

  const playerName = playerNameInput.value.trim() || "Player";
  const category = categoryInput.value;
  const difficulty = difficultyOptions.value;
  const numberOfQuestions = Number(questionsNumber.value);

  currentQuiz = new Quiz(category, difficulty, numberOfQuestions, playerName);

  quizOptionsForm.classList.add("hidden");
  showLoading();

  try {
    await currentQuiz.getQuestions();
    hideLoading();

    if (!currentQuiz.questions.length) {
      throw new Error("No questions found. Try different options.");
    }

    const firstQuestion = new Question(
      currentQuiz,
      questionsContainer,
      resetToStart
    );
    firstQuestion.displayQuestion();
  } catch (err) {
    hideLoading();
    showError(err.message || "Failed to load questions. Please try again.");
  }
}

// ---------- Events ----------
startQuizBtn.addEventListener("click", startQuiz);
questionsNumber.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    startQuiz();
  }
});
