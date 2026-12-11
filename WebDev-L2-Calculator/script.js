
//  SELECT HTML ELEMENTS //


const currentDisplay = document.getElementById("current");
const expressionDisplay = document.getElementById("expression");

const buttons = document.querySelector(".buttons");


//  CALCULATOR VARIABLES //


let currentInput = "0";
let tokens = [];

const symbols = { "+": "+", "-": "−", "*": "×", "/": "÷" };
function showTokens() {
    return tokens.map(t => symbols[t] || t).join(" ");
}
let waitingForSecondOperand = false;
let expression = "";



// UPDATE THE DISPLAY //


function updateDisplay() {
    currentDisplay.textContent = currentInput;
    expressionDisplay.textContent = expression;
}


//  HANDLE NUMBER INPUT //

function inputNumber(number) {

    if (waitingForSecondOperand) {
        currentInput = number;
        waitingForSecondOperand = false;
    } else if (currentInput === "0") {
        currentInput = number;
    } else {
        currentInput += number;
    }

    updateDisplay();
}


//  HANDLE DECIMAL INPUT //

function inputDecimal() {

    if (waitingForSecondOperand) {
        currentInput = "0.";
        waitingForSecondOperand = false;
    } else if (!currentInput.includes(".")) {
        currentInput += ".";
    }

    updateDisplay();
}


//  PERFORM ARITHMETIC //

function calculate(first, second, op) {

    switch (op) {

        case "+":
            return first + second;

        case "-":
            return first - second;

        case "*":
            return first * second;

        case "/":
            if (second === 0) {
                return "Error";
            }
            return first / second;

        default:
            return second;
    }
}

function evaluate(list) {
    let items = [...list];

    for (const group of [["*", "/"], ["+", "-"]]) {
        let i = 1;
        while (i < items.length) {
            if (group.includes(items[i])) {
                const result = calculate(items[i - 1], items[i + 1], items[i]);
                if (result === "Error") return "Error";
                items.splice(i - 1, 3, result);
            } else {
                i += 2;
            }
        }
    }
    return items[0];
}



//  HANDLE OPERATORS //


function handleOperator(nextOperator) {

    if (currentInput === "Error") return;

    const last = tokens[tokens.length - 1];
    const lastIsOperator = typeof last === "string";

    if (waitingForSecondOperand && lastIsOperator) {
        tokens[tokens.length - 1] = nextOperator;
    } else {
        tokens.push(parseFloat(currentInput), nextOperator);
    }

    waitingForSecondOperand = true;
    expression = showTokens();
    updateDisplay();
}

// 8. HANDLE EQUALS


function handleEquals() {

    if (tokens.length === 0 || waitingForSecondOperand) return;

    tokens.push(parseFloat(currentInput));
    const result = evaluate(tokens);
    expression = showTokens() + " =";
    tokens = [];

    if (result === "Error") {
        showError();
        return;
    }

    currentInput = String(Number(result.toPrecision(12)));
    waitingForSecondOperand = true;
    updateDisplay();
}


//  CLEAR CALCULATOR //

function clearCalculator() {

    currentInput = "0";
    tokens = [];
    waitingForSecondOperand = false;
    expression = "";

    updateDisplay();
}


//  BACKSPACE //

function handleBackspace() {

    if (waitingForSecondOperand) {
        return;
    }

    if (currentInput.length > 1) {

        currentInput = currentInput.slice(0, -1);

    } else {

        currentInput = "0";
    }

    if (currentInput === "-") {
        currentInput = "0";
    }

    updateDisplay();
}


//  HANDLE ERRORS


function showError() {

    currentInput = "Error";
    expression = "Cannot divide by zero";

    tokens = [];
    waitingForSecondOperand = true;

    updateDisplay();
}


//  BUTTON EVENT LISTENERS


buttons.addEventListener("click", function(event) {

    const button = event.target.closest("button");

    // Ignore clicks outside the buttons
    if (!button) {
        return;
    }

    // Handle numbers
    if (button.dataset.num !== undefined) {

        inputNumber(button.dataset.num);
        return;
    }

    // Handle operators
    if (button.dataset.op !== undefined) {

        handleOperator(button.dataset.op);
        return;
    }

    // Handle other actions
    switch (button.dataset.action) {

        case "clear":
            clearCalculator();
            break;

        case "backspace":
            handleBackspace();
            break;

        case "decimal":
            inputDecimal();
            break;

        case "equals":
            handleEquals();
            break;
    }

});


updateDisplay();
