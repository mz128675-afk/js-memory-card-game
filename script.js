// Memory Card Game — flip cards, match the fruit pairs.
// Plain JavaScript: arrays, objects, DOM events, timers and localStorage.

"use strict";

// The 12 fruits. Easy uses the first 6, Medium the first 8, Hard all 12.
var FRUITS = [
  { symbol: "🍎", name: "Apple" },
  { symbol: "🍌", name: "Banana" },
  { symbol: "🍇", name: "Grapes" },
  { symbol: "🍓", name: "Strawberry" },
  { symbol: "🍊", name: "Orange" },
  { symbol: "🍋", name: "Lemon" },
  { symbol: "🍉", name: "Watermelon" },
  { symbol: "🍒", name: "Cherries" },
  { symbol: "🥝", name: "Kiwi" },
  { symbol: "🍍", name: "Pineapple" },
  { symbol: "🥭", name: "Mango" },
  { symbol: "🍑", name: "Peach" }
];

var DIFFICULTIES = {
  easy:   { label: "Easy",   pairs: 6 },
  medium: { label: "Medium", pairs: 8 },
  hard:   { label: "Hard",   pairs: 12 }
};

var BEST_KEY = "memoryCardGameBest";

// ---------- Pure helpers (also tested in Node) ----------

// Fisher-Yates shuffle. Returns a new array; the original is untouched.
function shuffle(items, randomFn) {
  var rand = randomFn || Math.random;
  var copy = items.slice();
  for (var i = copy.length - 1; i > 0; i--) {
    var j = Math.floor(rand() * (i + 1));
    var temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

// Build a shuffled deck: each chosen fruit appears exactly twice.
function buildDeck(difficulty, randomFn) {
  var pairs = DIFFICULTIES[difficulty].pairs;
  var chosen = FRUITS.slice(0, pairs);
  return shuffle(chosen.concat(chosen), randomFn);
}

// Seconds -> "m:ss" (for example 75 -> "1:15").
function formatTime(totalSeconds) {
  var minutes = Math.floor(totalSeconds / 60);
  var seconds = totalSeconds % 60;
  return minutes + ":" + (seconds < 10 ? "0" : "") + seconds;
}

// Star rating from how many moves the win took compared with the pairs.
// A perfect game needs exactly one move per pair.
function starRating(moves, pairs) {
  if (moves <= Math.ceil(pairs * 1.75)) return 3;
  if (moves <= Math.ceil(pairs * 2.75)) return 2;
  return 1;
}

// A new best wins on fewer moves, or the same moves in less time.
function isBetterScore(candidate, currentBest) {
  if (!currentBest) return true;
  if (candidate.moves !== currentBest.moves) {
    return candidate.moves < currentBest.moves;
  }
  return candidate.seconds < currentBest.seconds;
}

// ---------- Browser game ----------

if (typeof document !== "undefined") {
  var boardEl = document.getElementById("board");
  var movesEl = document.getElementById("movesValue");
  var timeEl = document.getElementById("timeValue");
  var pairsEl = document.getElementById("pairsValue");
  var bestEl = document.getElementById("bestValue");
  var progressEl = document.getElementById("progressBar");
  var statusEl = document.getElementById("statusText");
  var newGameBtn = document.getElementById("newGameBtn");
  var diffButtons = document.querySelectorAll(".diff-btn");
  var winModal = document.getElementById("winModal");
  var playAgainBtn = document.getElementById("playAgainBtn");
  var closeModalBtn = document.getElementById("closeModalBtn");

  var difficulty = "medium";
  var firstCard = null;    // first flipped card of the current move
  var lockBoard = false;   // true while two wrong cards flip back
  var moves = 0;
  var matchedPairs = 0;
  var totalPairs = DIFFICULTIES[difficulty].pairs;
  var startedAt = null;    // timestamp of the first flip
  var timerId = null;
  var elapsedSeconds = 0;

  function loadBestScores() {
    try {
      var raw = localStorage.getItem(BEST_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
      return {}; // damaged saved data should never break the game
    }
  }

  function saveBestScore(score) {
    var best = loadBestScores();
    var isNewBest = isBetterScore(score, best[difficulty]);
    if (isNewBest) {
      best[difficulty] = score;
      try {
        localStorage.setItem(BEST_KEY, JSON.stringify(best));
      } catch (error) {
        // Storage can be unavailable (private mode) — the game still works.
      }
    }
    return isNewBest;
  }

  function showBest() {
    var best = loadBestScores()[difficulty];
    bestEl.textContent = best
      ? best.moves + " moves · " + formatTime(best.seconds)
      : "—";
  }

  function updateStats() {
    movesEl.textContent = moves;
    timeEl.textContent = formatTime(elapsedSeconds);
    pairsEl.textContent = matchedPairs + " / " + totalPairs;
    progressEl.style.width = (totalPairs === 0
      ? 0
      : Math.round((matchedPairs / totalPairs) * 100)) + "%";
  }

  function setStatus(message) {
    statusEl.textContent = message;
  }

  function startTimer() {
    startedAt = Date.now();
    timerId = setInterval(function () {
      elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
      timeEl.textContent = formatTime(elapsedSeconds);
    }, 250);
  }

  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
    if (startedAt !== null) {
      elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
    }
  }

  function createCard(fruit, index) {
    var card = document.createElement("button");
    card.type = "button";
    card.className = "card";
    card.dataset.symbol = fruit.symbol;
    card.dataset.name = fruit.name;
    card.setAttribute("aria-label", "Card " + (index + 1) + ", face down");

    var inner = document.createElement("span");
    inner.className = "card-inner";

    var back = document.createElement("span");
    back.className = "card-face card-back";
    back.textContent = "?";
    back.setAttribute("aria-hidden", "true");

    var front = document.createElement("span");
    front.className = "card-face card-front";
    front.textContent = fruit.symbol;
    front.setAttribute("aria-hidden", "true");

    inner.appendChild(back);
    inner.appendChild(front);
    card.appendChild(inner);
    card.addEventListener("click", function () { flipCard(card); });
    return card;
  }

  function newGame() {
    stopTimer();
    firstCard = null;
    lockBoard = false;
    moves = 0;
    matchedPairs = 0;
    startedAt = null;
    elapsedSeconds = 0;
    totalPairs = DIFFICULTIES[difficulty].pairs;

    boardEl.className = "board board-" + difficulty;
    boardEl.innerHTML = "";
    buildDeck(difficulty).forEach(function (fruit, index) {
      boardEl.appendChild(createCard(fruit, index));
    });

    winModal.hidden = true;
    showBest();
    updateStats();
    setStatus("Pick a card to start. The timer starts on your first flip.");
  }

  function flipCard(card) {
    if (lockBoard) return;
    if (card.classList.contains("flipped")) return; // already face up
    if (card.classList.contains("matched")) return;

    if (startedAt === null) startTimer();

    card.classList.add("flipped");
    card.setAttribute("aria-label", card.dataset.name + ", face up");

    if (firstCard === null) {
      firstCard = card;
      setStatus("Now find the matching " + card.dataset.name + ".");
      return;
    }

    // Second card of the move.
    moves++;
    var secondCard = card;
    var isMatch = firstCard.dataset.symbol === secondCard.dataset.symbol;
    var first = firstCard;
    firstCard = null;
    updateStats();

    if (isMatch) {
      first.classList.add("matched");
      secondCard.classList.add("matched");
      first.setAttribute("aria-label", first.dataset.name + ", matched");
      secondCard.setAttribute("aria-label", secondCard.dataset.name + ", matched");
      matchedPairs++;
      updateStats();

      if (matchedPairs === totalPairs) {
        finishGame();
      } else {
        setStatus("Matched the " + secondCard.dataset.name + " pair. " +
          (totalPairs - matchedPairs) + " pair(s) to go.");
      }
    } else {
      lockBoard = true;
      first.classList.add("shake");
      secondCard.classList.add("shake");
      setStatus("Not a match — remember where those two are.");
      setTimeout(function () {
        first.classList.remove("flipped", "shake");
        secondCard.classList.remove("flipped", "shake");
        first.setAttribute("aria-label", "Card, face down");
        secondCard.setAttribute("aria-label", "Card, face down");
        lockBoard = false;
      }, 850);
    }
  }

  function finishGame() {
    stopTimer();
    updateStats();
    var score = { moves: moves, seconds: elapsedSeconds };
    var isNewBest = saveBestScore(score);
    showBest();

    var stars = starRating(moves, totalPairs);
    document.getElementById("winStars").textContent =
      "★★★".slice(0, stars) + "☆☆☆".slice(0, 3 - stars);
    document.getElementById("winMoves").textContent = moves;
    document.getElementById("winTime").textContent = formatTime(elapsedSeconds);
    document.getElementById("winDifficulty").textContent =
      DIFFICULTIES[difficulty].label;
    document.getElementById("winNote").textContent = isNewBest
      ? "New best score for " + DIFFICULTIES[difficulty].label + "!"
      : "Best on " + DIFFICULTIES[difficulty].label + " is " +
        loadBestScores()[difficulty].moves + " moves.";
    setStatus("All " + totalPairs + " pairs matched in " + moves +
      " moves and " + formatTime(elapsedSeconds) + ".");

    setTimeout(function () {
      winModal.hidden = false;
      playAgainBtn.focus();
    }, 600);
  }

  diffButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      difficulty = button.dataset.difficulty;
      diffButtons.forEach(function (btn) {
        btn.classList.toggle("active", btn === button);
      });
      newGame();
    });
  });

  newGameBtn.addEventListener("click", newGame);
  playAgainBtn.addEventListener("click", newGame);
  closeModalBtn.addEventListener("click", function () {
    winModal.hidden = true;
  });
  winModal.addEventListener("click", function (event) {
    if (event.target === winModal) winModal.hidden = true;
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !winModal.hidden) winModal.hidden = true;
  });

  newGame();
}

// Export the pure helpers for the Node test file (ignored in the browser).
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    FRUITS: FRUITS,
    DIFFICULTIES: DIFFICULTIES,
    shuffle: shuffle,
    buildDeck: buildDeck,
    formatTime: formatTime,
    starRating: starRating,
    isBetterScore: isBetterScore
  };
}
