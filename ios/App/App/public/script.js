
// ==============================
// 9. GAME
// ==============================

let size = Number(localStorage.getItem("nineSize")) || 3;
let elo = Number(localStorage.getItem("nineElo") ?? 9999);
let coins = Number(localStorage.getItem("nineCoins") ?? 99999);
let round = Number(localStorage.getItem("nineRound")) || 1;

let moves = 0;
let seconds = 0;
let timerInterval = null;
let gameWon = false;
let board = [];
let hintTile = null;

const maxSize = 7;

// ==============================
// THEME SETTINGS
// ==============================

let currentTheme = localStorage.getItem("nineTheme") || "purple";

let mode = localStorage.getItem("nineMode") || "dark";

let ownedThemes = JSON.parse(
  localStorage.getItem("nineThemes") || '["purple"]'
);

let hints = Number(localStorage.getItem("nineHints")) || 0;

// ==============================
// ELEMENTS
// ==============================

const boardElement = document.getElementById("board");
const messageElement = document.getElementById("message");
const shopOverlay = document.getElementById("shopOverlay");

// ==============================
// DARK / LIGHT MODE
// ==============================

function applyMode() {
  document.body.classList.toggle("light", mode === "light");

  const button = document.getElementById("modeButton");

  if (mode === "light") {
    button.textContent = "☀️ Light";
  } else {
    button.textContent = "🌙 Dark";
  }

  localStorage.setItem("nineMode", mode);
}

document.getElementById("modeButton").onclick = () => {
  mode = mode === "dark" ? "light" : "dark";
  applyMode();
};

// ==============================
// RANKS
// ==============================

function getRank(value) {
  if (value >= 9000) return "Genius";
  if (value >= 7000) return "Grandmaster";
  if (value >= 5000) return "Master";
  if (value >= 3000) return "Expert";
  if (value >= 1500) return "Skilled";
  if (value >= 700) return "Solver";
  if (value >= 300) return "Rookie";
  return "Beginner";
}

function updateElo() {
  document.getElementById("elo").textContent =
    elo.toLocaleString();

  document.getElementById("rank").textContent =
    getRank(elo);

  localStorage.setItem("nineElo", elo);
}

// ==============================
// COINS
// ==============================

function updateCoins() {
  document.getElementById("coins").textContent =
    coins.toLocaleString();

  document.getElementById("shopCoins").textContent =
    coins.toLocaleString();

  localStorage.setItem("nineCoins", coins);
}

// ==============================
// STATS
// ==============================

function updateStats() {
  document.getElementById("moves").textContent = moves;
  document.getElementById("round").textContent = round;

  document.getElementById("timer").textContent =
    String(Math.floor(seconds / 60)).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0");

  document.getElementById("level").textContent =
    size + " × " + size;
}

function startTimer() {
  clearInterval(timerInterval);

  timerInterval = setInterval(() => {
    if (gameWon) return;

    seconds++;
    updateStats();
  }, 1000);
}

// ==============================
// PUZZLE GENERATION
// ==============================

function solvedBoard() {
  const result = [];

  for (let i = 1; i < size * size; i++) {
    result.push(i);
  }

  result.push(0);
  return result;
}

function getNeighbors(index) {
  const row = Math.floor(index / size);
  const col = index % size;
  const neighbors = [];

  if (row > 0) neighbors.push(index - size);
  if (row < size - 1) neighbors.push(index + size);
  if (col > 0) neighbors.push(index - 1);
  if (col < size - 1) neighbors.push(index + 1);

  return neighbors;
}

function shuffleBoard() {
  board = solvedBoard();

  let previousEmpty = -1;

  for (let i = 0; i < size * size * 35; i++) {
    const emptyIndex = board.indexOf(0);

    let choices = getNeighbors(emptyIndex);

    if (previousEmpty !== -1) {
      choices = choices.filter(
        index => index !== previousEmpty
      );
    }

    const chosen =
      choices[Math.floor(Math.random() * choices.length)];

    board[emptyIndex] = board[chosen];
    board[chosen] = 0;

    previousEmpty = emptyIndex;
  }

  if (isSolved()) shuffleBoard();
}

// ==============================
// DRAW BOARD
// ==============================

function drawBoard() {
  boardElement.innerHTML = "";

  boardElement.style.gridTemplateColumns =
    `repeat(${size}, 1fr)`;

  board.forEach((number, index) => {
    const tile = document.createElement("button");

    tile.className = "tile";

    if (number === 0) {
      tile.classList.add("empty");
      tile.disabled = true;
      tile.textContent = "";
    } else {
      tile.textContent = number;

      if (number === hintTile) {
        tile.classList.add("hint");
      }

      tile.addEventListener("click", () => {
        moveTile(index);
      });
    }

    boardElement.appendChild(tile);
  });
}

// ==============================
// MOVEMENT
// ==============================

function moveTile(index) {
  if (gameWon) return;

  const emptyIndex = board.indexOf(0);

  if (!getNeighbors(emptyIndex).includes(index)) {
    return;
  }

  board[emptyIndex] = board[index];
  board[index] = 0;

  moves++;
  hintTile = null;

  updateStats();
  drawBoard();

  if (isSolved()) {
    winGame();
  }
}

// ==============================
// WIN CHECK
// ==============================

function isSolved() {
  const correct = solvedBoard();

  return board.every(
    (number, index) => number === correct[index]
  );
}

// ==============================
// WIN REWARD
// ==============================

function winGame() {
  gameWon = true;
  clearInterval(timerInterval);

  const coinReward = 25;
  const eloReward = 10 + (size - 3) * 5;

  coins += coinReward;
  elo += eloReward;

  updateCoins();
  updateElo();

  messageElement.innerHTML =
    `🏆 PUZZLE COMPLETED! +${coinReward} coins and +${eloReward} ELO!`;

  round++;
  size = Math.min(size + 1, maxSize);

  localStorage.setItem("nineRound", round);
  localStorage.setItem("nineSize", size);

  setTimeout(() => {
    newGame();
  }, 2500);
}

// ==============================
// NEW GAME
// ==============================

function newGame() {
  gameWon = false;
  moves = 0;
  seconds = 0;
  hintTile = null;

  shuffleBoard();
  drawBoard();
  updateStats();

  messageElement.textContent =
    "New puzzle. Can you solve it? :>";

  startTimer();
}

document.getElementById("newGame").onclick = newGame;

// ==============================
// HINT SYSTEM
// ==============================

function getManhattanDistance(currentBoard) {
  let total = 0;

  currentBoard.forEach((number, index) => {
    if (number === 0) return;

    const correctIndex = number - 1;

    const currentRow = Math.floor(index / size);
    const currentCol = index % size;

    const correctRow = Math.floor(correctIndex / size);
    const correctCol = correctIndex % size;

    total +=
      Math.abs(currentRow - correctRow) +
      Math.abs(currentCol - correctCol);
  });

  return total;
}

function useHint() {
  if (gameWon) return;

  if (hints <= 0) {
    messageElement.textContent =
      "You don't have any hints! Buy some in the shop. 💡";
    return;
  }

  const emptyIndex = board.indexOf(0);
  const choices = getNeighbors(emptyIndex);

  let bestTile = null;
  let bestDistance = Infinity;

  choices.forEach(index => {
    const testBoard = [...board];

    testBoard[emptyIndex] = testBoard[index];
    testBoard[index] = 0;

    const distance = getManhattanDistance(testBoard);

    if (distance < bestDistance) {
      bestDistance = distance;
      bestTile = index;
    }
  });

  if (bestTile !== null) {
    hints--;
    localStorage.setItem("nineHints", hints);

    hintTile = board[bestTile];

    drawBoard();
    updateShop();

    messageElement.textContent =
      `💡 Try moving tile ${hintTile}!`;
  }
}

document.getElementById("hintButton").onclick = useHint;

// ==============================
// SHOP SYSTEM
// ==============================

const themePrices = {
  purple: 0,
  blue: 100,
  pink: 150,
  green: 200,
  sunset: 250,
  midnight: 350,
  gold: 500
};

const themeColors = {
  purple: ["#8064e9", "#987df5", "#a18aff"],
  blue: ["#268cff", "#50a5ff", "#65c3ff"],
  pink: ["#ff5ca8", "#ff86bd", "#ff9bc9"],
  green: ["#20c997", "#46dfb0", "#63edc0"],
  sunset: ["#ff914d", "#ffad70", "#ffb878"],
  midnight: ["#6873a8", "#8794cc", "#aab5f0"],
  gold: ["#d9a928", "#f2c94c", "#ffdf80"]
};

function updateShop() {
  document.getElementById("shopCoins").textContent =
    coins.toLocaleString();

  document.getElementById("hintCount").textContent = hints;

  document.querySelectorAll(".theme-action").forEach(button => {
    const theme = button.dataset.theme;
    const owned = ownedThemes.includes(theme);

    button.textContent =
      currentTheme === theme
        ? "Equipped ✓"
        : owned
          ? "Equip"
          : `Buy · ${themePrices[theme]} 🪙`;
  });
}

function applyTheme(theme) {
  const colors = themeColors[theme];

  if (!colors) return;

  currentTheme = theme;

  localStorage.setItem("nineTheme", theme);

  document.documentElement.style.setProperty(
    "--tile", colors[0]
  );

  document.documentElement.style.setProperty(
    "--tile-hover", colors[1]
  );

  document.documentElement.style.setProperty(
    "--accent", colors[2]
  );

  updateShop();
}

document.getElementById("shopButton").onclick = () => {
  shopOverlay.classList.remove("hidden");
  updateShop();
};

document.getElementById("closeShop").onclick = () => {
  shopOverlay.classList.add("hidden");
};

shopOverlay.addEventListener("click", event => {
  if (event.target === shopOverlay) {
    shopOverlay.classList.add("hidden");
  }
});

document.querySelectorAll(".theme-action").forEach(button => {
  button.onclick = () => {
    const theme = button.dataset.theme;

    if (ownedThemes.includes(theme)) {
      applyTheme(theme);
      return;
    }

    const price = themePrices[theme];

    if (coins < price) {
      alert("Not enough coins! 🪙");
      return;
    }

    coins -= price;
    ownedThemes.push(theme);

    localStorage.setItem(
      "nineThemes",
      JSON.stringify(ownedThemes)
    );

    updateCoins();
    applyTheme(theme);
    updateShop();
  };
});

// ==============================
// BUY HINTS
// ==============================

document.getElementById("buyHint").onclick = () => {
  if (coins < 30) {
    alert("Not enough coins! 🪙");
    return;
  }

  coins -= 30;
  hints++;

  localStorage.setItem("nineHints", hints);

  updateCoins();
  updateShop();

  messageElement.textContent =
    "💡 You bought a hint! Go use it.";
};

// ==============================
// START EVERYTHING
// ==============================

if (!ownedThemes.includes("purple")) {
  ownedThemes.push("purple");
}

applyMode();
updateCoins();
updateElo();
applyTheme(currentTheme);
updateShop();
newGame();
