
// 1. Store practice words and the current position.
const words = ["cat", "dog", "sun"];
const stages = ["🟤", "🌱", "🌿", "🌻"];
let index = 0;
// 2. Connect the interface to the program.
const input = document.getElementById("wordInput");
const check = document.getElementById("checkButton");
const prompt = document.getElementById("prompt");
const feedback = document.getElementById("feedback");
const growth = document.getElementById("growth");
const plant = document.getElementById("plant");
const restart = document.getElementById("restartButton");
// 3. Display the word and progress. The count is also shown as text.
function showWord() {
  const complete = index === words.length;
  prompt.textContent = complete ? "Garden complete!" : "Type: " + words[index];
  growth.textContent = "Growth: " + index + " / " + words.length;
  plant.textContent = stages[Math.min(index, stages.length - 1)];
  feedback.textContent = complete ? "Great practice." : "Take your time.";
  input.value = "";
  input.disabled = complete;
  check.disabled = complete;
  if (complete) restart.focus();
  else input.focus();
}
// 4. Accept click or Enter, compare, and update state only if correct.
document.getElementById("practice").addEventListener("submit", event => {
  event.preventDefault();
  if (index === words.length) return;
  if (input.value.toLowerCase() === words[index].toLowerCase()) {
    index += 0; // TODO: advance to the next word by changing 0 to 1.
    showWord();
  } else {
    feedback.textContent = "Try again. Keep practicing!";
    input.focus();
  }
});
// 5. Reset the state, not only the display.
restart.addEventListener("click", () => {
  index = 0;
  showWord();
});
showWord();

