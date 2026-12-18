// new-request.js: the New Request page (form + "Request Submitted!" screen).
import { guard } from '../auth.js';        // only logged-in students may enter
import { api } from '../api.js';           // sends requests to the server
import { renderLayout } from '../layout.js';  // draws the sidebar and top bar
import { setBusy, clearFormErrors, showFormErrors, statusBadge, toast } from '../ui.js';  // small helpers

const MAX_PHOTO = 5 * 1024 * 1024;         // 5 MB in bytes

const user = await guard(['student']);     // get the logged-in student (or go to the login page)
renderLayout(user, 'new');                 // draw the frame, highlight "New Request"

// Find the elements we need.
const form = document.getElementById('request-form');
const room = form.elements.roomNumber;
const description = form.elements.description;
const photo = form.elements.photo;
const preview = document.getElementById('photo-preview');
const previewImg = document.getElementById('photo-img');
const counter = document.getElementById('desc-count');
let previewUrl = null;                     // the temporary address of the preview picture

room.value = user.roomNumber || '';        // pre-fill the room number from the account

// Update "(12/1000)" while the student types.
description.addEventListener('input', () => {
  counter.textContent = `(${description.value.length}/1000)`;
});

// Remove the chosen photo and its preview.
function clearPhoto() {
  photo.value = '';                        // forget the chosen file
  if (previewUrl) URL.revokeObjectURL(previewUrl);  // free the memory
  previewUrl = null;
  preview.hidden = true;                   // hide the preview
}

// When a photo is chosen: check it, then show a preview.
photo.addEventListener('change', () => {
  clearFormErrors(form);                   // clear old messages
  const file = photo.files[0];             // the chosen file (if any)
  if (!file) return clearPhoto();
  let problem = '';
  if (!['image/jpeg', 'image/png'].includes(file.type)) problem = 'Choose a JPG or PNG photo.';
  else if (file.size > MAX_PHOTO) problem = 'The photo is too big. The maximum is 5 MB.';
  if (problem) {
    clearPhoto();
    return showFormErrors(form, { fields: { photo: problem } });
  }
  previewUrl = URL.createObjectURL(file);  // a temporary address for the picture
  previewImg.src = previewUrl;             // show it
  preview.hidden = false;
});
document.getElementById('photo-remove').addEventListener('click', clearPhoto);

// Check the form before sending. Returns an object of messages, one per bad field.
function validate() {
  const problems = {};
  if (!room.value.trim()) problems.roomNumber = 'Enter your room number.';
  if (!form.elements.problemType.value) problems.problemType = 'Choose Plumbing or Electrical.';
  if (description.value.trim().length < 5) problems.description = 'Please enter at least 5 characters.';
  return problems;
}

// When the student clicks "Submit Request".
form.addEventListener('submit', async (event) => {
  event.preventDefault();                  // stop the browser from reloading the page
  clearFormErrors(form);                   // remove old messages
  const problems = validate();
  if (Object.keys(problems).length) {      // at least one problem: show it and stop
    showFormErrors(form, { fields: problems });
    return;
  }

  const data = new FormData();             // a package that can carry text AND a photo
  data.append('roomNumber', room.value.trim());
  data.append('problemType', form.elements.problemType.value);
  data.append('description', description.value.trim());
  if (photo.files[0]) data.append('photo', photo.files[0]);  // add the photo only if there is one

  const button = form.querySelector('button[type="submit"]');
  setBusy(button, true, 'Sending...');     // disable the button so it can't be sent twice
  try {
    const result = await api('/requests', { method: 'POST', body: data });  // send to the server
    showDone(result.request || result);    // success: show the confirmation screen
  } catch (error) {
    showFormErrors(form, { message: error.message, fields: error.fields });  // show what went wrong
    if (error.status !== 400) toast(error.message, 'error');                  // other errors also pop up
    setBusy(button, false);                // let the student try again
  }
});

// Show the "Request Submitted!" screen.
function showDone(request) {
  document.getElementById('form-view').hidden = true;   // hide the form
  document.getElementById('done-code').textContent = `#${request.code}`;  // e.g. #REQ-0248
  document.getElementById('done-status').replaceChildren(statusBadge(request.status || 'Submitted'));  // purple badge
  document.getElementById('done-view-link').href = `request.html?id=${encodeURIComponent(request.id)}`;  // link to the request page
  document.getElementById('done-view').hidden = false;  // show the confirmation
  window.scrollTo(0, 0);                   // go to the top of the page
}