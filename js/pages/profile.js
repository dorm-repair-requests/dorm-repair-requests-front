// profile.js: the Profile page.
import { guard, logout } from '../auth.js';       // guard = "only logged-in students may enter"; logout = log the user out
import { renderLayout } from '../layout.js';      // draws the sidebar and top bar

const user = await guard(['student']);            // stop here if not logged in, otherwise get the user's details
renderLayout(user, 'profile');                    // draw the frame and highlight "Profile" in the menu

document.getElementById('p-name').textContent = user.name;               // show the name
document.getElementById('p-role').textContent = user.role[0].toUpperCase() + user.role.slice(1);  // "student" becomes "Student"
document.getElementById('p-room').textContent = user.roomNumber || '-';  // show the room, or "-" if there is none
document.getElementById('p-login').textContent = user.login || '-';      // show the login name, or "-" if there is none

document.getElementById('logout').addEventListener('click', logout);     // when the button is clicked, log out