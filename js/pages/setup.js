import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { guardPage } from "../auth.js?v=25";
import { initBrandingEditor } from "../branding-editor.js?v=25";
import { setUserDetails } from "../ui.js?v=25";

async function initialize() {
  const finishLoad = registerLoadTask("staff-setup", 6500);
  let editor = null;
  try {
    const user = await guardPage(["manager"]);
    if (!user) return;
    setUserDetails(user);
    editor = initBrandingEditor({
      form: document.querySelector("#branding-form"),
      messageEl: document.querySelector("#setup-message"),
      dormSlug: user.dormSlug || "demo-dorm",
      fallbackLoginHref: "../login.html"
    });
    const result = await apiRequest("/branding");
    editor?.populate(result.data);
  } catch (error) {
    editor?.showMessage(error.message || "Dorm branding could not be loaded.", true);
  } finally {
    finishLoad();
  }
}

initialize();
