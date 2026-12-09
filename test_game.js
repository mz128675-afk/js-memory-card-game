// Checks for the Memory Card Game logic. Run: node test_game.js
"use strict";

var game = require("./script.js");

var passed = 0;
var failed = 0;

function check(name, condition) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.log("FAIL: " + name);
  }
}

// Deterministic random source so shuffles are repeatable in tests.
function seededRandom(seed) {
  var state = seed;
  return function () {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

// Deck sizes per difficulty.
check("easy deck has 12 cards", game.buildDeck("easy", seededRandom(1)).length === 12);
check("medium deck has 16 cards", game.buildDeck("medium", seededRandom(2)).length === 16);
check("hard deck has 24 cards", game.buildDeck("hard", seededRandom(3)).length === 24);

// Every fruit in a deck appears exactly twice.
["easy", "medium", "hard"].forEach(function (difficulty) {
  var counts = {};
  game.buildDeck(difficulty, seededRandom(42)).forEach(function (fruit) {
    counts[fruit.symbol] = (counts[fruit.symbol] || 0) + 1;
  });
  var symbols = Object.keys(counts);
  check(difficulty + " deck has " + game.DIFFICULTIES[difficulty].pairs + " different fruits",
    symbols.length === game.DIFFICULTIES[difficulty].pairs);
  check(difficulty + " deck: each fruit appears exactly twice",
    symbols.every(function (symbol) { return counts[symbol] === 2; }));
});

// Shuffle keeps every item and does not change the original array.
var original = [1, 2, 3, 4, 5, 6, 7, 8];
var shuffled = game.shuffle(original, seededRandom(7));
check("shuffle keeps all items",
  shuffled.slice().sort(function (a, b) { return a - b; }).join(",") === "1,2,3,4,5,6,7,8");
check("shuffle does not mutate the original", original.join(",") === "1,2,3,4,5,6,7,8");
check("shuffle actually reorders", shuffled.join(",") !== original.join(","));

// Time formatting.
check("0 seconds is 0:00", game.formatTime(0) === "0:00");
check("9 seconds is 0:09", game.formatTime(9) === "0:09");
check("75 seconds is 1:15", game.formatTime(75) === "1:15");
check("600 seconds is 10:00", game.formatTime(600) === "10:00");

// Star rating boundaries (medium = 8 pairs: 3 stars up to 14 moves, 2 up to 22).
check("perfect medium game is 3 stars", game.starRating(8, 8) === 3);
check("14 moves on medium is 3 stars", game.starRating(14, 8) === 3);
check("15 moves on medium is 2 stars", game.starRating(15, 8) === 2);
check("22 moves on medium is 2 stars", game.starRating(22, 8) === 2);
check("23 moves on medium is 1 star", game.starRating(23, 8) === 1);
check("perfect hard game is 3 stars", game.starRating(12, 12) === 3);

// Best-score comparison.
check("any score beats no best", game.isBetterScore({ moves: 20, seconds: 90 }, null) === true);
check("fewer moves wins", game.isBetterScore({ moves: 12, seconds: 90 }, { moves: 14, seconds: 40 }) === true);
check("more moves loses even if faster", game.isBetterScore({ moves: 15, seconds: 30 }, { moves: 14, seconds: 40 }) === false);
check("same moves, faster wins", game.isBetterScore({ moves: 14, seconds: 35 }, { moves: 14, seconds: 40 }) === true);
check("same moves, slower loses", game.isBetterScore({ moves: 14, seconds: 45 }, { moves: 14, seconds: 40 }) === false);
check("identical score is not better", game.isBetterScore({ moves: 14, seconds: 40 }, { moves: 14, seconds: 40 }) === false);

// Fruit list sanity.
check("there are 12 fruits", game.FRUITS.length === 12);
check("fruit symbols are all different",
  new Set(game.FRUITS.map(function (f) { return f.symbol; })).size === 12);

console.log(passed + "/" + (passed + failed) + " checks passed");
process.exit(failed === 0 ? 0 : 1);
