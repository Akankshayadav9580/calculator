
const display = document.getElementById("display");
const expressionDisplay = document.getElementById("expression");
const statusDisplay = document.getElementById("status");
const keypad = document.getElementById("keypad");

let current = "0";
let tokens = [];
let freshInput = true;
let justCalculated = false;
let errorState = false;

const operators = ["+", "−", "×", "÷"];

const pretty = value =>
  value.replaceAll("*", "×").replaceAll("/", "÷").replaceAll("-", "−");

function updateDisplay() {
  display.textContent = current;

  expressionDisplay.textContent = tokens.length
    ? pretty(tokens.join(" "))
    : "\u00a0";

  statusDisplay.textContent = errorState
    ? "Check your calculation"
    : justCalculated
      ? "Result"
      : "Ready";

  keypad.querySelectorAll("[data-operator]").forEach(button => {
    button.classList.toggle(
      "is-selected",
      tokens.at(-1) === button.dataset.operator && !freshInput
    );
  });
}

function resetError() {
  if (errorState) {
    current = "0";
    tokens = [];
    freshInput = true;
    justCalculated = false;
    errorState = false;
  }
}

function enterDigit(digit) {
  resetError();

  if (justCalculated) {
    current = digit;
    tokens = [];
    justCalculated = false;
    freshInput = false;
  } else if (freshInput) {
    current = digit;
    freshInput = false;
  } else if (current === "0") {
    current = digit;
  } else if (current === "-0") {
    current = "-" + digit;
  } else if (current.replace("-", "").length < 14) {
    current += digit;
  }

  updateDisplay();
}

function enterDecimal() {
  resetError();

  if (justCalculated) {
    current = "0.";
    tokens = [];
    justCalculated = false;
    freshInput = false;
  } else if (freshInput) {
    current = "0.";
    freshInput = false;
  } else if (!current.includes(".")) {
    current += ".";
  }

  updateDisplay();
}

function chooseOperator(operator) {
  resetError();

  if (justCalculated) {
    tokens = [current];
    justCalculated = false;
  } else if (!freshInput) {
    tokens.push(current);
  } else if (
    tokens.length &&
    operators.includes(tokens.at(-1))
  ) {
    tokens[tokens.length - 1] = operator;
    updateDisplay();
    return;
  } else if (!tokens.length) {
    tokens.push(current);
  }

  tokens.push(operator);
  freshInput = true;
  updateDisplay();
}

// Calculate using operator precedence.
// Multiplication and division happen before addition and subtraction.
function evaluate(inputTokens) {
  const values = [];
  const lowOps = [];
  let i = 0;

  if (
    !inputTokens.length ||
    operators.includes(inputTokens.at(-1))
  ) {
    throw new Error("Incomplete expression");
  }

  while (i < inputTokens.length) {
    const token = inputTokens[i++];

    if (operators.includes(token)) {
      throw new Error("Invalid expression");
    }

    let value = Number(token);

    if (!Number.isFinite(value)) {
      throw new Error("Invalid number");
    }

    while (
      i < inputTokens.length &&
      (inputTokens[i] === "×" || inputTokens[i] === "÷")
    ) {
      const op = inputTokens[i++];
      const next = Number(inputTokens[i++]);

      if (!Number.isFinite(next)) {
        throw new Error("Invalid expression");
      }

      if (op === "×") {
        value *= next;
      } else {
        if (next === 0) {
          throw new Error("Cannot divide by zero");
        }

        value /= next;
      }
    }

    values.push(value);

    if (i < inputTokens.length) {
      const op = inputTokens[i++];

      if (op !== "+" && op !== "−") {
        throw new Error("Invalid expression");
      }

      lowOps.push(op);
    }
  }

  let result = values[0];

  for (let j = 0; j < lowOps.length; j++) {
    result = lowOps[j] === "+"
      ? result + values[j + 1]
      : result - values[j + 1];
  }

  if (!Number.isFinite(result)) {
    throw new Error("Result is out of range");
  }

  return Number.parseFloat(
    result.toPrecision(12)
  ).toString();
}

function equals() {
  if (errorState) return;

  const calculation = [...tokens];

  if (!freshInput) {
    calculation.push(current);
  } else if (
    calculation.length &&
    operators.includes(calculation.at(-1))
  ) {
    calculation.pop();
  }

  if (!calculation.length) return;

  try {
    const result = evaluate(calculation);

    expressionDisplay.textContent =
      pretty(calculation.join(" ")) + " =";

    current = result;
    tokens = [];
    freshInput = true;
    justCalculated = true;
    errorState = false;

    display.textContent = current;
    statusDisplay.textContent = "Result";

  } catch (error) {
    current = error.message === "Cannot divide by zero"
      ? "Cannot divide by 0"
      : "Error";

    tokens = [];
    freshInput = true;
    justCalculated = false;
    errorState = true;

    updateDisplay();
  }
}

function clear() {
  current = "0";
  tokens = [];
  freshInput = true;
  justCalculated = false;
  errorState = false;

  updateDisplay();
}

function removeLast() {
  if (errorState) {
    clear();
    return;
  }

  if (justCalculated) {
    current = "0";
    justCalculated = false;
    freshInput = true;
  } else if (!freshInput) {
    current =
      current.length <= 1 ||
      (current.length === 2 && current.startsWith("-"))
        ? "0"
        : current.slice(0, -1);
  } else if (tokens.length) {
    tokens.pop();

    if (tokens.length && !operators.includes(tokens.at(-1))) {
      current = tokens.pop();
      freshInput = false;
    } else {
      current = "0";
      freshInput = true;
    }
  }

  updateDisplay();
}

function toggleSign() {
  resetError();

  if (justCalculated) {
    justCalculated = false;
  }

  if (current !== "0") {
    current = current.startsWith("-")
      ? current.slice(1)
      : "-" + current;
  }

  updateDisplay();
}

function percent() {
  resetError();

  const value = Number(current);

  if (!Number.isFinite(value)) return;

  const previousOperator = tokens.at(-1);
  const base = Number(
    tokens.length >= 2 ? tokens[tokens.length - 2] : NaN
  );

  // Example: 200 + 10% = 220
  const converted =
    (previousOperator === "+" || previousOperator === "−") &&
    Number.isFinite(base)
      ? base * value / 100
      : value / 100;

  current = Number.parseFloat(
    converted.toPrecision(12)
  ).toString();

  freshInput = false;
  justCalculated = false;

  updateDisplay();
}

function handleAction(action) {
  switch (action) {
    case "clear":
      clear();
      break;

    case "delete":
      removeLast();
      break;

    case "decimal":
      enterDecimal();
      break;

    case "sign":
      toggleSign();
      break;

    case "percent":
      percent();
      break;

    case "equals":
      equals();
      break;
  }
}

// Button clicks
keypad.addEventListener("click", event => {
  const button = event.target.closest("button");

  if (!button) return;

  if (button.dataset.number !== undefined) {
    enterDigit(button.dataset.number);
  } else if (button.dataset.operator) {
    chooseOperator(button.dataset.operator);
  } else if (button.dataset.action) {
    handleAction(button.dataset.action);
  }
});

// Keyboard support
document.addEventListener("keydown", event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  const key = event.key;

  if (/^\d$/.test(key)) {
    event.preventDefault();
    enterDigit(key);
  } else if (key === "." || key === ",") {
    event.preventDefault();
    enterDecimal();
  } else if (key === "+") {
    event.preventDefault();
    chooseOperator("+");
  } else if (key === "-") {
    event.preventDefault();
    chooseOperator("−");
  } else if (key === "*") {
    event.preventDefault();
    chooseOperator("×");
  } else if (key === "/") {
    event.preventDefault();
    chooseOperator("÷");
  } else if (key === "%") {
    event.preventDefault();
    percent();
  } else if (key === "Enter" || key === "=") {
    event.preventDefault();
    equals();
  } else if (key === "Backspace") {
    event.preventDefault();
    removeLast();
  } else if (key === "Escape" || key === "Delete") {
    event.preventDefault();
    clear();
  }
});

// Initialize calculator
updateDisplay();
