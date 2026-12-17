import { login, homeUrl } from '../auth.js';
import { getToken, getUser } from '../api.js';
import { setBusy, clearFormErrors, showFormErrors } from '../ui.js';

const form = document.getElementById('login-form');
const loginInput = form.elements.login;
const passwordInput = form.elements.password;

// Already logged in? Go straight to the home page of the role.
if (getToken() && getUser()) window.location.replace(homeUrl(getUser().role));

// "Your session expired" message left by api.js (FE-03)
const flash = sessionStorage.getItem('dormfix_flash');
if (flash) {
  sessionStorage.removeItem('dormfix_flash');
  showFormErrors(form, { message: flash });
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFormErrors(form);

  // FE-01: check both fields before sending
  const loginName = loginInput.value.trim();
  const password = passwordInput.value;
  const fields = {};
  if (!loginName) fields.login = 'Enter your login name.';
  if (!password) fields.password = 'Enter your password.';
  if (Object.keys(fields).length) return showFormErrors(form, { fields });

  const button = form.querySelector('button[type="submit"]');
  setBusy(button, true, 'Logging in...'); // FE-02: no double send
  try {
    const user = await login(loginName, password);
    window.location.href = homeUrl(user.role);
  } catch (err) {
    // FE-02: show server message, keep login name, clear password
    showFormErrors(form, { message: err.message, fields: err.fields });
    passwordInput.value = '';
    passwordInput.focus();
    setBusy(button, false);
  }
});
