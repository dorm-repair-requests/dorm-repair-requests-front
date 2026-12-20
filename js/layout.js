// layout.js: draws the sidebar and the top bar around the content of a page.
import { startBadge } from './notifications.js';   // keeps the red number in the menu up to date

// The menu items. To add a page to the menu, add one line here.
// "icon" is the inside of a small SVG picture.
const MENU = [
  { id: 'home', label: 'Home', file: 'home.html', icon: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>' },
  { id: 'my', label: 'My Requests', file: 'my-requests.html', icon: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 12h6M9 16h4"/>' },
  { id: 'new', label: 'New Request', file: 'new-request.html', icon: '<path d="M12 5v14M5 12h14"/>' },
  { id: 'notifications', label: 'Notifications', file: 'notifications.html', icon: '<path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 004 0"/>' },
  { id: 'profile', label: 'Profile', file: 'profile.html', icon: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>' },
];

// Turns "Sophea Chan" into "SC" for the round avatar.
function initials(name) {
  return name
    .split(' ')                // split the name into words
    .map((word) => word[0])    // take the first letter of each word
    .join('')                  // glue the letters together
    .slice(0, 2)               // keep at most 2 letters
    .toUpperCase();            // make them capital letters
}

// Call this on every page, for example: renderLayout(user, 'my')
// "user" is the logged-in person. "activeId" is the menu item to highlight.
export function renderLayout(user, activeId) {
  const page = document.getElementById('page');   // the <main id="page"> that is already in the HTML file

  // Make one link for every menu item. Only the active one gets the class "active".
  const links = MENU.map((item) => `
    <a href="${item.file}" class="${item.id === activeId ? 'active' : ''}" ${item.id === activeId ? 'aria-current="page"' : ''}>
      <svg viewBox="0 0 24 24">${item.icon}</svg>
      <span>${item.label}</span>
      ${item.id === 'notifications' ? '<span class="count" id="notif-count" hidden></span>' : ''}
    </a>`).join('');

  const shell = document.createElement('div');    // a new <div> that holds everything
  shell.className = 'shell';                      // the CSS class from app.css
  shell.innerHTML = `
    <a class="skip-link" href="#page">Skip to content</a>
    <aside class="sidebar">
      <div class="logo">
        <svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/></svg>
        <div class="logo-name">DormFix</div>
        <div class="logo-tag">Fix it. Live better.</div>
      </div>
      <nav class="menu" aria-label="Main">${links}</nav>
      <div class="sidebar-footer">© 2026 DormFix. All rights reserved.</div>
    </aside>
    <div class="content">
      <header class="topbar">
        <div class="search">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/></svg>
          <input type="search" placeholder="Search your requests...  (e.g. Room B-204)" aria-label="Search your requests">
        </div>
        <a class="bell" href="notifications.html" aria-label="Notifications">
          <svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 004 0"/></svg>
        </a>
        <div class="user">
          <div class="avatar" id="avatar"></div>
          <div class="user-text">
            <div class="user-name" id="user-name"></div>
            <div class="user-role" id="user-role"></div>
          </div>
        </div>
      </header>
    </div>`;

  shell.querySelector('.content').append(page);   // move the page content under the top bar
  document.body.prepend(shell);                   // put the whole frame at the start of <body>

  // Fill in the user's details. textContent is safe: it never runs HTML.
  document.getElementById('avatar').textContent = initials(user.name);
  document.getElementById('user-name').textContent = user.name;
  document.getElementById('user-role').textContent = user.role[0].toUpperCase() + user.role.slice(1);
  startBadge();
}

