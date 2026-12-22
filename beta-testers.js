(() => {
  "use strict";

  document.querySelectorAll(".reveal").forEach((element) => element.classList.add("visible"));

  const form = document.querySelector("#beta-application-form");
  const errorMessage = document.querySelector("#beta-form-error");
  const successMessage = document.querySelector("#beta-form-success");
  const submitButton = form?.querySelector('button[type="submit"]');

  const firstFeature = form?.querySelector('input[name="features"]');
  const editsMessage = document.querySelector("#beta-form-edits");
  const failureMessage = document.querySelector("#beta-form-failure");

  if (!form || !errorMessage || !successMessage || !submitButton || !firstFeature) return;
  if (!editsMessage || !failureMessage) return;

  const submitLabel = submitButton.textContent;
  const failureText = "We could not confirm your registration. Your entries are still here. You can try again. If you need help, contact hello@programmetrics.io without including any data files or sensitive information.";

  function clearStatus() {
    successMessage.hidden = true;
    editsMessage.hidden = true;
    failureMessage.hidden = true;
  }

  function clearValidation() {
    errorMessage.hidden = true;
    firstFeature.removeAttribute("aria-describedby");
  }

  form.addEventListener("input", (event) => {
    clearStatus();
    if (event.target.name === "features") clearValidation();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitButton.disabled) return;

    clearStatus();
    clearValidation();
    if (!form.reportValidity()) return;

    const selectedFeatures = form.querySelectorAll('input[name="features"]:checked');
    if (selectedFeatures.length === 0) {
      errorMessage.textContent = "Please select at least one feature.";
      errorMessage.hidden = false;
      firstFeature.setAttribute("aria-describedby", errorMessage.id);
      firstFeature.focus();
      return;
    }

    // Compare the submitted fields with the current draft, including repeated checkboxes.
    const body = new FormData(form);
    const matchesSubmission = () =>
      JSON.stringify([...body]) === JSON.stringify([...new FormData(form)]);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    submitButton.disabled = true;
    submitButton.textContent = "Submitting…";
    form.setAttribute("aria-busy", "true");

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body,
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });

      if (response.status === 429) {
        failureMessage.textContent = "Please wait a few minutes before trying again. Your entries are still here.";
        failureMessage.hidden = false;
        if (matchesSubmission()) failureMessage.focus();
        return;
      }
      if (!response.ok) throw new Error("Submission failed");

      // A generic HTML page or an explicit rejection cannot confirm receipt.
      const result = await response.json();
      if (!result || result.ok === false || result.error || result.errors?.length) {
        throw new Error("Submission unconfirmed");
      }

      if (!matchesSubmission()) {
        editsMessage.hidden = false;
        return;
      }

      form.reset();
      successMessage.hidden = false;
      successMessage.focus();
    } catch {
      failureMessage.textContent = failureText;
      failureMessage.hidden = false;
      if (matchesSubmission()) failureMessage.focus();
    } finally {
      clearTimeout(timeout);
      form.removeAttribute("aria-busy");
      submitButton.disabled = false;
      submitButton.textContent = submitLabel;
    }
  });
})();
