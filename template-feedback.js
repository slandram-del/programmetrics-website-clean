(() => {
  "use strict";

  document.querySelectorAll(".reveal").forEach((element) => element.classList.add("visible"));

  const form = document.querySelector("#template-feedback-form");
  const errorMessage = document.querySelector("#template-feedback-error");
  const successMessage = document.querySelector("#template-feedback-success");
  const submitButton = form?.querySelector('button[type="submit"]');
  const emailInput = form?.querySelector('input[name="email"]');
  const followUpConsent = form?.querySelector('input[name="followUpConsent"]');

  const editsMessage = document.querySelector("#template-feedback-edits");
  const failureMessage = document.querySelector("#template-feedback-failure");

  if (!form || !errorMessage || !successMessage || !submitButton || !emailInput || !followUpConsent) return;
  if (!editsMessage || !failureMessage) return;

  const submitLabel = submitButton.textContent;
  const failureText = "We could not confirm your feedback submission. Your entries are still here. You can try again. If you need help, contact hello@programmetrics.io without attaching files or including sensitive information.";

  function clearStatus() {
    successMessage.hidden = true;
    editsMessage.hidden = true;
    failureMessage.hidden = true;
  }

  function clearValidation() {
    errorMessage.hidden = true;
    followUpConsent.removeAttribute("aria-describedby");
  }

  form.addEventListener("input", (event) => {
    clearStatus();
    if (event.target === emailInput || event.target === followUpConsent) clearValidation();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitButton.disabled) return;

    clearStatus();
    clearValidation();
    if (!form.reportValidity()) return;

    if (emailInput.value.trim() && !followUpConsent.checked) {
      errorMessage.textContent = "Allow a reply below or remove your optional email address.";
      errorMessage.hidden = false;
      followUpConsent.setAttribute("aria-describedby", errorMessage.id);
      followUpConsent.focus();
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
