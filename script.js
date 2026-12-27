// Frontend (MindScore website)
const FRONTEND_URL = "https://mental-health-prediction-score-1-9chc.onrender.com";

// Backend (FastAPI prediction API)
const API_URL = "https://mental-health-prediction-score-yvp6.onrender.com/predict";

const TIMEOUT_MS = 15000;

const $ = (id) => document.getElementById(id);
const form = $("form");
const panel = $("panel");
const submit = $("submit");

document.querySelectorAll("select").forEach((select) => {
  select.add(new Option("Select…", ""));
  select.dataset.options.split(",").forEach((value) => select.add(new Option(value)));
});

document.querySelectorAll(".chips").forEach((group) => {
  group.innerHTML = group.dataset.options
    .split(",")
    .map((value) => `<label><input type="radio" name="${group.dataset.name}" value="${value}"><span>${value}</span></label>`)
    .join("");
});

const fieldOf = (name) => form.querySelector(`[name="${name}"]`)?.closest(".field");

function setFieldError(name, text) {
  const field = fieldOf(name);
  if (!field) return;
  clearFieldError(field);
  field.classList.add("invalid");
  field.insertAdjacentHTML("beforeend", '<span class="message"></span>');
  field.lastElementChild.textContent = text;
}

function clearFieldError(field) {
  field.classList.remove("invalid");
  field.querySelector(".message")?.remove();
}

function validate() {
  let valid = true;
  const fail = (name, text) => {
    setFieldError(name, text);
    valid = false;
  };

  form.querySelectorAll(".field").forEach(clearFieldError);

  form.querySelectorAll("input[type=number]").forEach((input) => {
    const { name, value, min, max, step } = input;
    const number = Number(value);
    if (input.validity.badInput) fail(name, "Enter a valid number");
    else if (value === "") fail(name, "This field is required");
    else if (number < Number(min) || (max && number > Number(max)))
      fail(name, max ? `Enter a value from ${min} to ${max}` : `Must be ${min} or more`);
    else if (step === "1" && !Number.isInteger(number)) fail(name, "Enter a whole number");
  });

  form.querySelectorAll("select").forEach((select) => {
    if (!select.value) fail(select.name, "Please choose an option");
  });

  form.querySelectorAll(".chips").forEach(({ dataset }) => {
    if (!form.elements[dataset.name].value) fail(dataset.name, "Please choose an option");
  });

  return valid;
}

function getPayload() {
  const data = Object.fromEntries(new FormData(form));
  form.querySelectorAll("input[type=number]").forEach(({ name }) => (data[name] = Number(data[name])));
  return data;
}

function showError(title, messages) {
  $("errorTitle").textContent = title;
  $("errorList").replaceChildren(
    ...messages.map((text) => Object.assign(document.createElement("li"), { textContent: text }))
  );
  panel.dataset.state = "error";
}

function handleApiError(status, body) {
  if (status === 422 && Array.isArray(body?.detail)) {
    const messages = body.detail.map(({ loc, msg }) => {
      const name = loc.at(-1);
      setFieldError(name, msg);
      return `${String(name).replaceAll("_", " ")}: ${msg}`;
    });
    showError("Please check your inputs", messages);
  } else {
    showError(`Server error (${status})`, [
      typeof body?.detail === "string" ? body.detail : "Check the FastAPI terminal for details.",
    ]);
  }
}

function showResult(score) {
  $("score").textContent = score.toFixed(2);
  panel.dataset.state = "result";
  $("arc").style.strokeDashoffset = 100;
  $("arc").getBoundingClientRect();
  $("arc").style.strokeDashoffset = 100 - Math.min(Math.max(score * 10, 0), 100);
}

function setLoading(loading) {
  submit.disabled = loading;
  form.querySelector(".ghost").disabled = loading;
  submit.textContent = loading ? "Predicting…" : "Predict my score";
  if (loading) panel.dataset.state = "loading";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!validate()) {
    panel.dataset.state = "idle";
    const first = form.querySelector(".invalid");
    first.scrollIntoView({ behavior: "smooth", block: "center" });
    first.querySelector("input, select").focus({ preventScroll: true });
    return;
  }

  setLoading(true);
  panel.scrollIntoView({ behavior: "smooth", block: "nearest" });

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(getPayload()),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = await response.json().catch(() => null);

    if (!response.ok) handleApiError(response.status, body);
    else if (typeof body?.predicted_mental_health_score === "number") showResult(body.predicted_mental_health_score);
    else showError("Unexpected response", ["The API did not return a score."]);
  } catch (error) {
    if (error.name === "TimeoutError") showError("Request timed out", ["The API took too long to respond."]);
    else showError("Could not get a response", [
      "Make sure the API is running at http://127.0.0.1:2200, then check the FastAPI terminal for errors.",
    ]);
  } finally {
    setLoading(false);
  }
});

const onEdit = (event) => {
  const field = event.target.closest(".field");
  if (field) clearFieldError(field);
};
form.addEventListener("input", onEdit);
form.addEventListener("change", onEdit);

form.addEventListener("reset", () => {
  form.querySelectorAll(".field").forEach(clearFieldError);
  panel.dataset.state = "idle";
});



// Component	URL
// Frontend (MindScore website)	  https://mental-health-prediction-score-1-9chc.onrender.com
// Backend (FastAPI)            	https://mental-health-prediction-score-yvp6.onrender.com