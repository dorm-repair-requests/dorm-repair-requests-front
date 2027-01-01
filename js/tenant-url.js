import { APP_BASE_PATH } from "./config.js?v=25";

export function createDormLoginUrl(dormSlug) {
  if (typeof dormSlug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(dormSlug)) {
    throw new Error("The dorm sign-in link could not be generated.");
  }
  const appUrl = new URL(APP_BASE_PATH, window.location.origin);
  const loginUrl = new URL("login.html", appUrl);
  loginUrl.searchParams.set("dorm", dormSlug);
  return loginUrl.toString();
}

export function bindCopyUrl(button, input, message) {
  button.addEventListener("click", async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is not available in this browser.");
      }
      await navigator.clipboard.writeText(input.value);
      message.textContent = "Sign-in URL copied.";
    } catch (error) {
      input.focus();
      input.select();
      message.textContent = "The URL is selected. Copy it to share with your dorm.";
      console.error("Could not copy the dorm sign-in URL:", error.message);
    }
  });
}
