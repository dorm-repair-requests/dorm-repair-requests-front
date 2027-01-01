/* Profile pictures and profile cards for the student and technician on a job. */
import { apiRequest, fetchPrivateImage } from "./api.js?v=25";
import { createTextElement } from "./ui.js?v=25";

const photoCache = new Map();

/* Only managers may list accounts; everyone else sees the details already on the request. */
export async function loadDirectory(role) {
  if (role !== "manager") return new Map();
  try {
    const result = await apiRequest("/users");
    return new Map(result.data.map((account) => [Number(account.id), account]));
  } catch (error) {
    console.error("Could not load profiles:", error.message);
    return new Map();
  }
}

export function createAvatar(person, size = "") {
  const avatar = createTextElement("span", `person-avatar ${size}`, (person.name || "?").trim().charAt(0).toUpperCase());
  avatar.setAttribute("aria-hidden", "true");
  const url = person.profilePhotoUrl;
  if (url) {
    if (!photoCache.has(url)) photoCache.set(url, fetchPrivateImage(url));
    photoCache.get(url).then((source) => {
      const image = document.createElement("img");
      image.src = source;
      image.alt = "";
      avatar.replaceChildren(image);
    }).catch(() => photoCache.delete(url));
  }
  return avatar;
}

export function createProfileCard(person, roleLabel, roomNumber) {
  const card = document.createElement("article");
  card.className = "person-card";
  const name = createTextElement("strong", "person-name", person.name);
  name.dataset.userContent = "true";
  card.append(createAvatar(person, "is-large"), createTextElement("span", "person-role", roleLabel), name);
  const room = roomNumber || person.roomNumber;
  if (room) {
    const line = createTextElement("span", "person-line", "");
    line.append(createTextElement("span", "", "Room"), document.createTextNode(" "), createTextElement("b", "", room));
    card.append(line);
  }
  if (person.phoneNumber) {
    const call = createTextElement("a", "button person-call", "");
    call.href = `tel:${person.phoneNumber.replace(/[^\d+]/g, "")}`;
    call.append(createTextElement("span", "", "Call"), createTextElement("span", "", person.phoneNumber));
    card.append(call);
  }
  return card;
}

export function createEmptyProfile(roleLabel) {
  const card = document.createElement("article");
  card.className = "person-card is-empty";
  card.append(
    createTextElement("span", "person-avatar is-large", "?"),
    createTextElement("span", "person-role", roleLabel),
    createTextElement("strong", "person-name", "Not assigned yet")
  );
  return card;
}

export function renderPeople(container, student, technician, roomNumber) {
  const link = createTextElement("span", `people-link${technician ? " is-joined" : ""}`, "🔧");
  link.setAttribute("aria-hidden", "true");
  container.replaceChildren(
    createProfileCard(student, "Student", roomNumber),
    link,
    technician ? createProfileCard(technician, "Technician") : createEmptyProfile("Technician")
  );
}
