const boardEl = document.querySelector('#board');
const difficultyEl = document.querySelector('#difficulty');
const messageEl = document.querySelector('#message');
const timerEl = document.querySelector('#timer');
const mistakesEl = document.querySelector('#mistakes');

const removeCounts = { easy: 36, medium: 45, hard: 52, expert: 58 };
let solution = [];
let puzzle = [];
let startingPuzzle = [];
let selectedIndex = null;
let mistakes = 0;
let seconds = 0;
let timerId = null;

function range(n) {
  return Array.from({ length: n }, (_, index) => index);
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function canPlace(grid, row, col, number) {
  for (let i = 0; i < 9; i++) {
    if (grid[row][i] === number || grid[i][col] === number) return false;
  }

  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (grid[r][c] === number) return false;
    }
  }

  return true;
}

function fillGrid(grid) {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col] === 0) {
        for (const number of shuffle(range(9).map(i => i + 1))) {
          if (canPlace(grid, row, col, number)) {
            grid[row][col] = number;
            if (fillGrid(grid)) return true;
            grid[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

function makePuzzle() {
  const grid = Array.from({ length: 9 }, () => Array(9).fill(0));
  fillGrid(grid);
  solution = grid.map(row => [...row]);
  puzzle = grid.map(row => [...row]);

  const cells = shuffle(range(81));
  const toRemove = removeCounts[difficultyEl.value];
  for (let i = 0; i < toRemove; i++) {
    const index = cells[i];
    puzzle[Math.floor(index / 9)][index % 9] = 0;
  }

  startingPuzzle = puzzle.map(row => [...row]);
}

function renderBoard() {
  boardEl.innerHTML = '';
  for (let index = 0; index < 81; index++) {
    const row = Math.floor(index / 9);
    const col = index % 9;
    const value = puzzle[row][col];
    const button = document.createElement('button');
    button.className = 'cell';
    button.type = 'button';
    button.setAttribute('role', 'gridcell');
    button.setAttribute('aria-label', `Row ${row + 1}, column ${col + 1}${value ? `, ${value}` : ', empty'}`);
    button.textContent = value || '';
    button.dataset.index = index;

    if (startingPuzzle[row][col] !== 0) button.classList.add('given');
    if (selectedIndex === index) button.classList.add('selected');
    if (selectedIndex !== null && isRelated(index, selectedIndex)) button.classList.add('related');
    if (value && value === solution[row][col] && startingPuzzle[row][col] === 0) button.classList.add('correct');
    if (value && value !== solution[row][col]) button.classList.add('conflict');

    button.addEventListener('click', () => selectCell(index));
    boardEl.appendChild(button);
  }
}

function isRelated(a, b) {
  const ar = Math.floor(a / 9), ac = a % 9;
  const br = Math.floor(b / 9), bc = b % 9;
  return a !== b && (ar === br || ac === bc || (Math.floor(ar / 3) === Math.floor(br / 3) && Math.floor(ac / 3) === Math.floor(bc / 3)));
}

function selectCell(index) {
  selectedIndex = index;
  renderBoard();
}

function setNumber(number) {
  if (selectedIndex === null) {
    setMessage('Pick a cell first.');
    return;
  }

  const row = Math.floor(selectedIndex / 9);
  const col = selectedIndex % 9;
  if (startingPuzzle[row][col] !== 0) {
    setMessage('That number is part of the puzzle and cannot be changed.');
    return;
  }

  puzzle[row][col] = number;
  if (number !== 0 && number !== solution[row][col]) {
    mistakes += 1;
    mistakesEl.textContent = `Mistakes: ${mistakes}`;
    setMessage('Not quite. Try another number.');
  } else if (isComplete()) {
    setMessage(`Solved in ${formatTime(seconds)} with ${mistakes} mistake${mistakes === 1 ? '' : 's'}!`);
    clearInterval(timerId);
  } else {
    setMessage(number === 0 ? 'Cell cleared.' : 'Nice move.');
  }

  renderBoard();
}

function isComplete() {
  return puzzle.every((row, r) => row.every((value, c) => value === solution[r][c]));
}

function checkBoard() {
  if (isComplete()) {
    setMessage('Perfect. You solved it!');
    clearInterval(timerId);
    return;
  }

  const wrong = puzzle.flatMap((row, r) => row.map((value, c) => value !== 0 && value !== solution[r][c])).filter(Boolean).length;
  setMessage(wrong ? `${wrong} filled cell${wrong === 1 ? ' is' : 's are'} incorrect.` : 'No mistakes so far. Keep going.');
  renderBoard();
}

function giveHint() {
  const empty = [];
  puzzle.forEach((row, r) => row.forEach((value, c) => {
    if (value === 0) empty.push([r, c]);
  }));

  if (!empty.length) {
    checkBoard();
    return;
  }

  const [row, col] = empty[Math.floor(Math.random() * empty.length)];
  puzzle[row][col] = solution[row][col];
  selectedIndex = row * 9 + col;
  setMessage('Hint added.');
  renderBoard();
  if (isComplete()) clearInterval(timerId);
}

function resetGame() {
  puzzle = startingPuzzle.map(row => [...row]);
  selectedIndex = null;
  mistakes = 0;
  seconds = 0;
  mistakesEl.textContent = 'Mistakes: 0';
  timerEl.textContent = '00:00';
  setMessage('Board reset.');
  startTimer();
  renderBoard();
}

function newGame() {
  makePuzzle();
  selectedIndex = null;
  mistakes = 0;
  seconds = 0;
  mistakesEl.textContent = 'Mistakes: 0';
  timerEl.textContent = '00:00';
  setMessage('New puzzle ready. Select a cell to start.');
  startTimer();
  renderBoard();
}

function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    seconds += 1;
    timerEl.textContent = formatTime(seconds);
  }, 1000);
}

function formatTime(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const secs = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${secs}`;
}

function setMessage(text) {
  messageEl.textContent = text;
}

document.querySelectorAll('[data-number]').forEach(button => {
  button.addEventListener('click', () => setNumber(Number(button.dataset.number)));
});

document.addEventListener('keydown', event => {
  if (/^[1-9]$/.test(event.key)) setNumber(Number(event.key));
  if (event.key === 'Backspace' || event.key === 'Delete' || event.key === '0') setNumber(0);
});

document.querySelector('#new-game').addEventListener('click', newGame);
document.querySelector('#check').addEventListener('click', checkBoard);
document.querySelector('#hint').addEventListener('click', giveHint);
document.querySelector('#reset').addEventListener('click', resetGame);

newGame();
