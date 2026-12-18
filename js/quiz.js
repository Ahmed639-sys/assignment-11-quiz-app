/**
 * QUIZ CLASS - manages the whole quiz state
 */
const STORAGE_KEY = "quizHighScores";

class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = numberOfQuestions;
    this.playerName = playerName;
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  buildApiUrl() {
    const params = new URLSearchParams({
      amount: this.numberOfQuestions,
      difficulty: this.difficulty,
    });
    // Random category => don't send the parameter at all
    if (this.category) params.append("category", this.category);
    return `https://opentdb.com/api.php?${params.toString()}`;
  }

  async getQuestions() {
    const response = await fetch(this.buildApiUrl());
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const data = await response.json();
    if (data.response_code !== 0) {
      const messages = {
        1: "Not enough questions for this selection. Try fewer questions or another category.",
        5: "Too many requests. Please wait a few seconds and try again.",
      };
      throw new Error(
        messages[data.response_code] || "Could not load questions."
      );
    }

    this.questions = data.results;
    return this.questions;
  }

  incrementScore() {
    this.score++;
  }

  getCurrentQuestion() {
    return this.questions[this.currentQuestionIndex] || null;
  }

  nextQuestion() {
    this.currentQuestionIndex++;
    return !this.isComplete();
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  getScorePercentage() {
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  getHighScores() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  isHighScore() {
    const scores = this.getHighScores();
    if (scores.length < 10) return true;
    const lowest = scores[scores.length - 1].percentage;
    return this.getScorePercentage() > lowest;
  }

  saveHighScore() {
    try {
      const scores = this.getHighScores();
      scores.push({
        name: this.playerName,
        score: this.score,
        total: this.numberOfQuestions,
        percentage: this.getScorePercentage(),
        difficulty: this.difficulty,
        date: new Date().toISOString(),
      });
      scores.sort((a, b) => b.percentage - a.percentage);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scores.slice(0, 10)));
    } catch (err) {
      console.error("Could not save high score:", err);
    }
  }

  // Player names are user input and go into innerHTML -> escape them
  escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  endQuiz() {
    const percentage = this.getScorePercentage();
    const isNewRecord = this.isHighScore();
    if (isNewRecord) this.saveHighScore(); // save BEFORE reading for display
    const highScores = this.getHighScores();

    const medals = ["gold", "silver", "bronze"];
    const leaderboardItems = highScores
      .map(
        (s, i) => `
          <li class="leaderboard-item ${medals[i] || ""}">
            <span class="leaderboard-rank">#${i + 1}</span>
            <span class="leaderboard-name">${this.escapeHtml(s.name)}</span>
            <span class="leaderboard-score">${s.percentage}%</span>
          </li>`
      )
      .join("");

    return `
      <div class="game-card results-card">
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>

        ${
          isNewRecord
            ? `<div class="new-record-badge">
                 <i class="fa-solid fa-star"></i> New High Score!
               </div>`
            : ""
        }

        <div class="leaderboard">
          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i> Leaderboard
          </h4>
          <ul class="leaderboard-list">${leaderboardItems}</ul>
        </div>

        <div class="action-buttons">
          <button class="btn-restart">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>`;
  }
}
