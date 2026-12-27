const $ = (s) => document.querySelector(s);
const root = $("#root"),
  dialog = $("dialog");
const icon = (name) => `<i data-lucide="${name}"></i>`;
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const titles = {
  save: "Add to shortlist",
  remove: "Remove from shortlist",
  activity: "View activity",
  logout: "Sign out",
  menu: "Toggle menu",
  close: "Close",
  profile: "View profile",
};
const button = (action, label, cls = "", id = "") =>
  `<button title="${titles[action] || ""}" class="${cls}" data-act="${action}" data-id="${id}">${label}</button>`;
const brand = `<div class="brand"><svg viewBox="0 0 48 44" width="43" height="44" fill="none" stroke="currentColor" stroke-width="3.3"><path d="M24 37C14 29 3 23 3 13A10 10 0 0 1 21 7L33 21Q37 26 30 32Z"/><path d="M24 37C34 29 45 23 45 13A10 10 0 0 0 27 7L15 21Q11 26 18 32Z"/></svg><div>Vivah<small>CONNECT</small></div></div>`;
let token = sessionStorage.token,
  demo,
  me,
  people,
  views,
  interests,
  messages,
  viewTotals,
  messageTotals,
  unread,
  stats,
  page = "Dashboard",
  period = 7,
  metric = 0,
  tab = "Received",
  filters = {},
  timer;
const photos = new Map();
async function api(path, body, method = body ? "POST" : "GET") {
  const res = await fetch(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && path.startsWith("/api")) logout(true);
    throw Error(
      data.error || data.message || "Request failed. Please try again.",
    );
  }
  return data;
}
function toast(msg) {
  $("#toast").textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 3500);
}
const person = (id) => [me, ...people].find((p) => p.id === id);
const other = (e) => person(e.sender === me.id ? e.receiver : e.sender);
const relation = (p) => interests.find((i) => other(i) === p);
const saved = (p) => me.saved.includes(p.id);
const incoming = () =>
  interests.filter((i) => i.receiver === me.id && i.status === "pending");
const matched = () => interests.filter((i) => i.status === "matched");
const photo = (p) =>
  `<span class="photo" data-photo="${p.id}">${esc(p.fullName[0])}</span>`;
async function decorate() {
  lucide.createIcons();
  for (const el of document.querySelectorAll("[data-photo]")) {
    const id = el.dataset.photo;
    if (!person(id)?.photo) continue;
    if (person(id).sample) photos.set(id, { photo: person(id).sample });
    if (!photos.has(id))
      photos.set(
        id,
        api(id === me.id ? "/api/me/photo" : "/api/member/" + id + "/photo"),
      );
    const { photo } = await Promise.resolve(photos.get(id)).catch(() => {
      photos.delete(id);
      return {};
    });
    if (!photo) continue;
    el.textContent = "";
    if (/^sample[0-8]$/.test(photo)) {
      const i = +photo.at(-1);
      el.style.backgroundImage = "url(people.webp)";
      el.style.backgroundSize = "300% 300%";
      el.style.backgroundPosition =
        (i % 3) * 50 + "% " + Math.floor(i / 3) * 50 + "%";
    } else if (photo.startsWith("data:image/jpeg;base64,"))
      el.style.backgroundImage = "url(" + photo + ")";
  }
}
function modal(html) {
  dialog.innerHTML = button("close", icon("x"), "close round") + html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  decorate();
}
let stream, challenge;
function stopCamera() {
  stream?.getTracks().forEach((track) => track.stop());
  stream = null;
}
dialog.addEventListener("close", () => {
  if (dialog.open) return;
  stopCamera();
  challenge = null;
  dialog.replaceChildren();
});
window.addEventListener("pagehide", stopCamera);
function beginVerification() {
  if (!me.photo || me.sample)
    return modal(
      `<h2>Upload your own photos</h2><p>Choose one to five recent solo photos. The first is your cover. Return to Verify profile once you’ve saved them.</p><div class="actions">${button("edit", "Edit profile", "primary")}</div>`,
    );
  modal(
    `<h2>Verify your profile</h2><p>Confirm your mobile number, then take a selfie with your front camera.</p>${demo ? "<p>Demo mode uses a test code. It cannot verify phone ownership or issue a real badge.</p>" : ""}<form id="phoneCheck"><label class="wide">Mobile number with country code<input name="phone" autocomplete="tel" type="tel" required placeholder="+91 98765 43210"></label><button class="primary wide">${demo ? "Get test code" : "Send SMS code"}</button></form>`,
  );
}
async function openCamera() {
  if (!$("#agree")?.checked)
    throw Error("Confirm consent before opening the camera.");
  if (!navigator.mediaDevices?.getUserMedia)
    throw Error("Camera access requires HTTPS or localhost.");
  const active = challenge;
  const media = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: "user",
      width: { ideal: 720 },
      height: { ideal: 720 },
    },
    audio: false,
  });
  if (!dialog.open || active !== challenge) {
    media.getTracks().forEach((track) => track.stop());
    return;
  }
  stream = media;
  modal(
    `<h2>Center your face</h2><video id="selfie" playsinline autoplay muted></video>${button("capture", "Capture and compare", "primary")}`,
  );
  $("#selfie").srcObject = stream;
}
async function captureSelfie() {
  const video = $("#selfie");
  const side = Math.min(video.videoWidth, video.videoHeight);
  if (!side) throw Error("Wait for the camera preview.");
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  canvas
    .getContext("2d")
    .drawImage(
      video,
      (video.videoWidth - side) / 2,
      (video.videoHeight - side) / 2,
      side,
      side,
      0,
      0,
      512,
      512,
    );
  stopCamera();
  const active = challenge;
  modal(
    "<h2>Comparing photos…</h2><p>Checking each photo against your selfie.</p>",
  );
  try {
    const result = await api("/api/verify/selfie", {
      challenge,
      consent: true,
      selfie: canvas.toDataURL("image/jpeg", 0.88),
    });
    if (!dialog.open || active !== challenge) return;
    dialog.close();
    await go("My profile");
    toast(
      result.verified
        ? "Phone and photos verified"
        : "Photo match passed · Demo only",
    );
  } catch (error) {
    if (dialog.open && challenge === active)
      modal(
        `<h2>Check incomplete</h2><p>${esc(error.message)}</p><label class="consent"><input id="agree" type="checkbox">I agree to retry the face comparison.</label><div class="actions">${button("camera", "Retake selfie", "primary")}${button("verify", "Start over", "link")}</div>`,
      );
  }
}
function logout(expired = false) {
  thread = null;
  gallery = [];
  history.replaceState(null, "", location.pathname);
  sessionStorage.removeItem("token");
  sessionStorage.signedOut = "1";
  photos.clear();
  token = null;
  dialog.close();
  auth(false, !expired);
}
async function login(action, body) {
  const result = await api("/session/" + action, body);
  if (result.ticket) return auth(true, false, result);
  token = result.token;
  sessionStorage.removeItem("signedOut");
  googleAccount = null;
  sessionStorage.token = token;
  await restorePage();
}
async function refresh() {
  ({
    me,
    people,
    views,
    interests,
    messages,
    viewTotals,
    messageTotals,
    unread,
  } = await api("/api/home"));
  if (page === "Performance") stats = await api("/api/performance");
}
let thread = null;
let candidateId,
  gallery = [],
  slide = 0;
const profilePages = ["Profile", "My profile"];
function restorePage() {
  if (location.hash === "#profile/edit")
    return go("Edit profile", undefined, false);
  const profileRoute = location.hash.match(/^#profile\/(me|[a-f0-9]{24})$/);
  if (profileRoute)
    return go(
      profileRoute[1] === "me" ? "My profile" : "Profile",
      profileRoute[1],
      false,
    );
  const route = location.hash.match(/^#messages(?:\/([a-f0-9]{24}))?$/);
  return go(
    route ? "Messages" : history.state?.page || "Dashboard",
    route?.[1],
    false,
  );
}
window.addEventListener("popstate", () => {
  if (token) restorePage().catch(problem);
});
async function go(name, id, push = true) {
  if (push) {
    const url =
      name === "Edit profile"
        ? "#profile/edit"
        : name === "Profile"
          ? "#profile/" + id
          : name === "My profile"
            ? "#profile/me"
            : name === "Messages"
              ? "#messages" + (id ? "/" + id : "")
              : "";
    if (location.hash !== url) {
      history.replaceState(
        { ...history.state, page, filters, scroll: window.scrollY },
        "",
        location.href,
      );
      history.pushState(
        { page: name, previous: page },
        "",
        url || location.pathname,
      );
    } else history.replaceState({ page: name }, "", location.href);
  }
  candidateId = id;
  gallery = [];
  slide = 0;
  thread = null;
  dialog.close();
  page = name;
  metric = 0;
  filters = push ? {} : history.state?.filters || {};
  await refresh();
  if (page !== name || candidateId !== id || !token) return;
  if (profilePages.includes(name) || name === "Edit profile") {
    const p = name === "Profile" ? person(id) : me;
    if (p) {
      if (p !== me) api("/api/member/" + id + "/view", {}).catch(problem);
      if (p.sample) {
        const tile = Number(p.sample.at(-1));
        gallery = [
          { tile, src: "people.webp" },
          { tile, src: "gallery-1.webp" },
          { tile, src: "gallery-pair.webp", rows: 6 },
          { tile: tile + 9, src: "gallery-pair.webp", rows: 6 },
          { tile, src: "gallery-4.webp" },
        ];
      } else if (p.photo) {
        const result = await api("/api/gallery/" + p.id);
        if (page !== name || candidateId !== id || !token) return;
        gallery = result.images
          .filter((src) => src.startsWith("data:image/jpeg;base64,"))
          .map((src) => ({ src }));
      }
    }
  }
  if (name === "Messages" && id && matched().some((i) => other(i)?.id === id))
    return chat(id, null, false);
  render();
  window.scrollTo(0, push ? 0 : history.state?.scroll || 0);
}
const pages = {
  Dashboard: "layout-dashboard",
  Discover: "compass",
  Interests: "heart",
  Matches: "heart-handshake",
  Shortlist: "bookmark",
  Messages: "message-circle",
  Activity: "bell",
  Performance: "chart-no-axes-combined",
};
const nav = (name, count) =>
  button(
    "nav",
    icon(pages[name]) + name + (count ? `<b>${count}</b>` : ""),
    page === name ? "active" : "",
    name,
  );
function render() {
  // In-place updates such as saving a profile should not replay the page entrance.
  const entering = $("main")?.dataset.page !== page;
  const chartKey = [page, period, metric].join("-");
  const chartChanged = $("main")?.dataset.chart !== chartKey;
  const admin = page === "Performance",
    dash = page === "Dashboard" || admin;
  root.innerHTML = `<aside>${brand}<nav>${nav("Dashboard")}${nav("Discover")}${nav("Interests", incoming().length)}${nav("Matches")}${nav("Shortlist")}${nav("Messages", unread)}
    <small>ACCOUNT</small>${nav("Activity")}${me.admin ? nav("Performance") : ""}</nav>
    <div class="fill"></div><section class="progress"><strong>Profile completion</strong><b>${me.complete}%</b><progress max="100" value="${me.complete}"></progress>${button("edit", "Complete profile " + icon("arrow-right"), "link")}</section>
    <footer>${button("profile", photo(me) + `<span>${esc(me.fullName)}<small>${demo ? "Demo account" : "My profile"}</small></span>`, "identity", me.id)}${button("logout", icon("log-out") + "Sign out", "sign-out")}</footer></aside>
    <main data-page="${page}" data-chart="${chartKey}" class="${entering ? "entering" : ""} ${chartChanged ? "reveal" : ""}"><div class="mobile">${brand}${button("menu", icon("menu"), "round")}</div>
    <header><div>${profilePages.includes(page) ? button("return", icon("chevron-right") + "Back", "link return") : `<h1>${page === "Dashboard" ? "Welcome back, " + esc(me.fullName.split(" ")[0]) + "!" : page}</h1>`}
    ${dash ? `<p>${admin ? "Platform engagement and membership trends." : "Here’s what’s happening with your profile today."}</p>` : ""}</div>
    <div class="tools">${dash ? `<label class="range">${icon("calendar-days")}<select aria-label="Time period" id="period">${[7, 14, 30].map((n) => `<option value="${n}" ${period === n ? "selected" : ""}>Last ${n} days</option>`).join("")}</select></label>` : ""}${button("activity", icon("bell"), "round bell")}${button("profile", photo(me), "avatar", me.id)}</div></header>
    ${dash ? dashboard(admin) : content()}</main>`;
  decorate();
  if ($(".gallery")) showSlide(slide);
  if ($("#slots")) renderSlots();
}
const day = 86400000;
const dateKey = (d) => new Date(d).toISOString().slice(0, 10);
function series(rows, field) {
  const counts = {};
  for (const r of rows) {
    if (field && !r[field]) continue;
    const k = field ? dateKey(r[field]) : r._id;
    counts[k] = (counts[k] || 0) + (field ? 1 : r.count);
  }
  return Array.from(
    { length: period * 2 },
    (_, i) => counts[dateKey(Date.now() - (period * 2 - 1 - i) * day)] || 0,
  );
}
const sum = (a) => a.reduce((s, n) => s + n, 0);
function plot(a, color, large) {
  const w = 540,
    h = 160,
    step = Math.max(1, Math.ceil(Math.max(...a) / 4));
  const pts = a.map((v, i) => [
    (w * i) / (a.length - 1),
    h - (v * h) / (4 * step),
  ]);
  let path = "M" + pts[0];
  for (let i = 1; i < a.length; i++) {
    const [x, y] = pts[i - 1],
      [x2, y2] = pts[i],
      mid = (x + x2) / 2;
    path += ` C${mid} ${y} ${mid} ${y2} ${x2} ${y2}`;
  }
  const id = color.slice(1) + (large ? "big" : "small");
  const svg = `<svg class="plot" viewBox="0 0 540 160" preserveAspectRatio="none"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".24"/><stop offset="1" stop-color="${color}" stop-opacity=".01"/></linearGradient></defs>
  <path d="${path} L540 160 H0 Z" fill="url(#${id})"/><path d="${path}" fill="none" stroke="${color}" stroke-width="${large ? 2.6 : 1.8}" vector-effect="non-scaling-stroke"/></svg>`;
  if (!large) return svg;
  return `<div class="chart">${[0, 1, 2, 3, 4].map((i) => `<div class="grid" style="bottom:${i * 25}%"><span>${step * i}</span></div>`).join("")}${svg}
    ${pts
      .map(([x, y], i) => {
        const date = new Date(
          Date.now() - (period - 1 - i) * day,
        ).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          timeZone: "UTC",
        });
        return `<div class="dot" tabindex="0" style="--delay:${Math.round((360 * x) / w)}ms;left:${(x / w) * 100}%;top:${(y / h) * 100}%;border-color:${color}"><b>${date} · ${a[i]}</b>${i % Math.ceil(period / 7) ? "" : `<span style="top:${h - y + 14}px">${date}</span>`}</div>`;
      })
      .join("")}</div>`;
}
function dashboard(admin) {
  const rows = admin
    ? [
        ["Signups", "user-plus", series(stats.signups)],
        ["Profile views", "eye", series(stats.views)],
        ["Interests", "heart", series(stats.interests)],
        ["Matches", "heart-handshake", series(stats.matches)],
        ["Messages", "message-circle", series(stats.messages)],
      ]
    : [
        ["Profile views", "eye", series(viewTotals)],
        [
          "Interests received",
          "heart",
          series(
            interests.filter((i) => i.receiver === me.id),
            "createdAt",
          ),
        ],
        ["New matches", "heart-handshake", series(matched(), "respondedAt")],
        ["Messages", "message-circle", series(messageTotals)],
      ];
  const colors = ["#db165e", "#803be4", "#008b76", "#d86a04", "#2267c7"];
  return `<div class="metrics">${rows
    .map(([name, ic, all], i) => {
      const now = all.slice(period),
        total = sum(now),
        delta = total - sum(all.slice(0, period));
      return button(
        "metric",
        `<div class="row"><span class="tile">${icon(ic)}</span>${name}</div><div class="row value">${total}<small title="Change from previous ${period} days" class="${delta < 0 ? "down" : ""}">${icon(delta < 0 ? "arrow-down-right" : "arrow-up-right")}${Math.abs(delta)}</small>${plot(now, colors[i])}</div>`,
        "panel stat color" + i,
        i,
      );
    })
    .join("")}</div>
  <div class="middle"><section class="panel graph"><div class="between"><h2>${admin ? "Platform trends" : "Profile activity"}</h2><select aria-label="Chart metric" id="metric">${rows.map(([name], i) => `<option value="${i}" ${metric === i ? "selected" : ""}>${name}</option>`).join("")}</select></div>
  ${plot(rows[metric][2].slice(period), colors[metric], true)}</section>
  <section class="panel recent">${admin ? `<h2>Membership</h2>${["members", "verified", "suspended"].map((k) => `<p class="between">${k}<strong>${stats[k]}</strong></p>`).join("")}` : `<div class="between"><h2>Recent activity</h2>${link("Activity")}</div>${activity(4)}`}</section></div>
  ${admin ? `<p>Daily counts use UTC. Arrows show the change from the previous ${period} days.</p>` : `<div class="between section"><h2>Recommended matches</h2>${link("Discover")}</div>${cards(recommend().slice(0, 3))}`}`;
}
const link = (name) =>
  button("nav", "View all " + icon("arrow-right"), "link", name);
function activity(n) {
  const list = [
    ...views.map((v) => [
      person(v.viewer),
      "viewed your profile",
      v.viewedAt,
      "eye",
    ]),
    ...interests
      .filter((i) => i.receiver === me.id && i.status === "pending")
      .map((i) => [other(i), "sent you an interest", i.createdAt, "heart"]),
    ...matched().map((i) => [
      other(i),
      "matched with you",
      i.respondedAt || i.updatedAt,
      "heart-handshake",
    ]),
    ...messages
      .filter((m) => m.sender !== me.id)
      .map((m) => [
        person(m.sender),
        "sent a message",
        m.createdAt,
        "message-circle",
      ]),
  ].sort((a, b) => new Date(b[2]) - new Date(a[2]));
  const seen = new Set();
  return (
    list
      .filter(([p, msg]) => p && !seen.has(p.id + msg) && seen.add(p.id + msg))
      .slice(0, n)
      .map(([p, msg, date, ic]) => {
        const mins = Math.floor((Date.now() - Date.parse(date)) / 60000);
        return button(
          "profile",
          `<div class="mini">${photo(p)}${icon(ic)}</div><span><strong>${esc(p.fullName)}</strong> ${msg}<small>${mins < 60 ? mins + "m" : mins < 1440 ? Math.floor(mins / 60) + "h" : Math.floor(mins / 1440) + "d"} ago</small></span>`,
          "event",
          p.id,
        );
      })
      .join("") || empty("No recent activity")
  );
}
const empty = (msg) => `<p class="panel empty">${msg}</p>`;
const fits = (u, p) =>
  (!u.seeking || u.seeking === "Anyone" || u.seeking === p.gender) &&
  p.age >= (u.preferredMin || 18) &&
  p.age <= (u.preferredMax || 100);
function recommend() {
  return people
    .filter(
      (p) =>
        fits(me, p) &&
        fits(p, me) &&
        (!relation(p) || relation(p).status === "pending"),
    )
    .sort((a, b) => Number(!!relation(a)) - Number(!!relation(b)));
}
function mark(p) {
  if (!p.verified && !p.demoMatched) return "";
  const label = p.verified
    ? "Mobile number and profile photos verified"
    : "Demo photo match only";
  return `<span class="verified-mark" role="img" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="m7 12 3.3 3.3 6.8-7" fill="none" stroke="white" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>${p.verified ? "" : "Demo"}</span>`;
}
const saveButton = (p) =>
  button(
    saved(p) ? "remove" : "save",
    icon("bookmark"),
    "round save " + (saved(p) ? "on" : ""),
    p.id,
  );
function cards(list) {
  return `<div class="cards">${list.map((p) => `<article class="panel">${button("profile", `<span class="portrait">${photo(p)}</span><div class="caption"><strong>${esc(p.fullName)}, ${p.age} ${mark(p)}</strong><span>${icon("map-pin")}${esc(p.city)} · ${esc(p.profession)}</span></div>`, "candidate", p.id)}${saveButton(p)}${page === "Dashboard" ? "" : `<div class="actions">${actions(p)}</div>`}</article>`).join("") || empty("No profiles here yet. Try Discover or adjust your preferences.")}</div>`;
}
function actions(p) {
  const i = relation(p);
  if (!i)
    return button("send", icon("heart") + "Send interest", "primary", p.id);
  if (i.status === "matched")
    return button("chat", icon("message-circle") + "Message", "primary", p.id);
  if (i.status === "declined") return "Declined";
  if (i.sender === me.id) return "Interest sent";
  return (
    button("accept", "Accept", "primary", p.id) +
    button("decline", "Decline", "link", p.id)
  );
}
const labels = {
  fullName: "Full name",
  gender: "Gender",
  dateOfBirth: "Date of birth",
  city: "City",
  state: "State",
  country: "Country",
  maritalStatus: "Marital status",
  height: "Height (cm)",
  education: "Education",
  college: "College",
  profession: "Profession",
  annualIncome: "Annual income",
  religion: "Religion",
  community: "Community",
  language: "Mother tongue",
  diet: "Diet",
  hobbies: "Interests and hobbies",
  familySummary: "Family background",
  aboutMe: "About me",
  expectations: "Ideal partner",
  seeking: "Looking for",
  preferredMin: "Minimum age",
  preferredMax: "Maximum age",
  email: "Email",
  password: "Password (8+ characters)",
  q: "Name, location or profession",
  min: "Min age",
  max: "Max age",
};
const options = {
  gender: ["Female", "Male", "Other"],
  seeking: ["Anyone", "Female", "Male", "Other"],
  maritalStatus: ["never_married", "divorced", "widowed", "separated"],
};
const required = [
  "email",
  "password",
  "fullName",
  "gender",
  "dateOfBirth",
  "city",
  "profession",
];
const numeric = ["height", "preferredMin", "preferredMax", "min", "max"];
function input(k, values = {}, search = false) {
  const val = esc(values[k] ?? "").split(k === "dateOfBirth" ? "T" : "\0")[0];
  const attr = `name="${k}" ${!search && required.includes(k) ? "required" : ""}`;
  const type = numeric.includes(k)
    ? "number"
    : k === "dateOfBirth"
      ? "date"
      : ["email", "password"].includes(k)
        ? k
        : "text";
  const area = ["aboutMe", "expectations", "familySummary"].includes(k);
  const field = options[k]
    ? `<select ${attr}>${search ? '<option value="">Any</option>' : ""}${options[k].map((v) => `<option value="${v}" ${val === v ? "selected" : ""}>${v.replace("_", " ")}</option>`).join("")}</select>`
    : area
      ? `<textarea ${attr} maxlength="400">${val}</textarea>`
      : `<input ${attr} type="${type}" value="${val}" ${type === "number" ? (k === "height" ? 'min="100" max="250"' : 'min="18" max="100"') : ""}>`;
  return `<label class="${area ? "wide" : ""}">${labels[k]}${field}</label>`;
}
function paint(el, image) {
  el.style.backgroundImage = 'url("' + image.src + '")';
  if (image.tile !== undefined) {
    const rows = image.rows || 3;
    el.style.backgroundSize = "300% " + rows * 100 + "%";
    el.style.backgroundPosition =
      (image.tile % 3) * 50 +
      "% " +
      (Math.floor(image.tile / 3) * 100) / (rows - 1) +
      "%";
  }
}

function showSlide(index) {
  if (!gallery.length) return;
  slide = (index + gallery.length) % gallery.length;
  const hero = $(".hero-photo");
  if (!hero.childElementCount) {
    for (const image of gallery) {
      const layer = document.createElement("span");
      paint(layer, image);
      hero.append(layer);
    }
    hero.children[slide].classList.add("current");
  }
  Array.from(hero.children).forEach((layer, i) =>
    layer.classList.toggle("current", i === slide),
  );
  document.querySelectorAll(".thumbs button").forEach((el, i) => {
    if (!el.style.backgroundImage) paint(el, gallery[i]);
    el.setAttribute("aria-pressed", String(i === slide));
  });
  $(".counter").textContent = slide + 1 + " / " + gallery.length;
}
function profilePage(p) {
  if (!p) return empty("This profile is no longer available.");
  function group(title, keys) {
    const items = keys
      .filter((k) => p[k])
      .map(
        (k) =>
          `<div class="${["familySummary", "expectations", "hobbies"].includes(k) ? "wide" : ""}"><dt>${labels[k]}</dt><dd>${esc(p[k]).replace("_", " ")}</dd></div>`,
      )
      .join("");
    return items
      ? `<section class="facts"><h3>${title}</h3><dl>${items}</dl></section>`
      : "";
  }
  const multi = gallery.length > 1;
  return `<div class="profile-page panel">
    <section class="gallery" aria-label="Profile photos">
      ${
        gallery.length
          ? `<div class="hero-photo" role="img" aria-label="${esc(p.fullName)}"></div>
      <span class="counter" aria-live="polite"></span>
      ${
        multi
          ? `<button data-act="prev" class="round prev" aria-label="Previous photo">${icon("chevron-right")}</button>
      <button data-act="next" class="round next" aria-label="Next photo">${icon("chevron-right")}</button>
      <div class="thumbs">${gallery.map((_, i) => `<button data-act="slide" data-id="${i}" aria-label="Photo ${i + 1}"></button>`).join("")}</div>`
          : ""
      }`
          : '<div class="hero-photo missing">No photo yet</div>'
      }
    </section>
    <section class="detail"><h1>${esc(p.fullName)}, ${p.age} ${mark(p)}</h1><p>${esc(p.profession)} · ${esc(p.city)}</p>
    <div class="actions">${p === me ? button("edit", "Edit profile", "primary") + (p.verified ? "" : button("verify", "Verify profile", "verify-link")) : actions(p) + saveButton(p)}</div>
    ${p.aboutMe ? `<p class="bio">${esc(p.aboutMe)}</p>` : ""}
    ${group("About", ["gender", "height", "maritalStatus", "state", "country", "language", "religion", "community"])}
    ${group("Education & career", ["education", "college", "profession", "annualIncome"])}
    </section>
    <div class="profile-extra">
      ${group("Family & lifestyle", ["familySummary", "diet", "hobbies"])}
      ${group("Partner preferences", ["seeking", "preferredMin", "preferredMax", "expectations"])}
    </div>
    ${p !== me ? button("block", "Block profile", "link block-member", p.id) : ""}</div>`;
}
let photosChanged = false;
function renderSlots() {
  const target = $("#slots");
  target.innerHTML = Array.from(
    { length: 5 },
    (_, i) => `<div class="slot">
 <button type="button" class="slot-image" data-act="pick" data-id="${i}" aria-label="${gallery[i] ? "Replace" : "Add"} photo ${i + 1}">${gallery[i] ? "" : "＋ Add"}</button>
 ${gallery[i] ? `<div>${i ? button("cover", "Set cover", "link", i) : "<strong>Cover</strong>"}${button("remove-photo", "Remove", "link", i)}</div>` : ""}</div>`,
  ).join("");
  gallery.forEach((im, i) => paint(target.children[i].firstElementChild, im));
  $("#photoCount").textContent = gallery.length + " / 5";
}
function editTab(i) {
  document
    .querySelectorAll("#edit section")
    .forEach((el, n) => (el.hidden = n !== i));
  document
    .querySelectorAll(".edit-tabs button")
    .forEach((b, n) => b.setAttribute("aria-pressed", n === i));
}
async function jpeg(file) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const side = Math.min(bitmap.width, bitmap.height);
  canvas
    .getContext("2d")
    .drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      512,
      512,
    );
  bitmap.close();
  return { src: canvas.toDataURL("image/jpeg", 0.85) };
}
async function serializePhoto(im) {
  if (im.tile === undefined) return im.src;
  const img = new Image();
  img.src = im.src;
  await img.decode();
  const size = img.width / 3;
  const tile = await createImageBitmap(
    img,
    Math.round((im.tile % 3) * size),
    Math.round((Math.floor(im.tile / 3) * img.height) / (im.rows || 3)),
    Math.floor(size),
    Math.floor(size),
  );
  try {
    return (await jpeg(tile)).src;
  } finally {
    tile.close();
  }
}
function editProfile() {
  photosChanged = false;
  const sections = [
    [
      "Personal details",
      [
        "fullName",
        "gender",
        "dateOfBirth",
        "height",
        "maritalStatus",
        "language",
        "city",
        "state",
        "country",
        "aboutMe",
      ],
    ],
    [
      "Education & career",
      ["education", "college", "profession", "annualIncome"],
    ],
    [
      "Family & lifestyle",
      ["religion", "community", "diet", "hobbies", "familySummary"],
    ],
    [
      "Partner preferences",
      ["seeking", "preferredMin", "preferredMax", "expectations"],
    ],
  ];
  return `<form id="edit">
 <div class="edit-tabs wide">${["Photos", "Personal", "Career", "Family & lifestyle", "Preferences"].map((title, i) => `<button type="button" data-act="edit-tab" data-id="${i}" aria-pressed="${i === 0}">${title}</button>`).join("")}</div>
 <section class="panel wide photos-editor"><h2>Profile photos <small id="photoCount"></small></h2><p>Tap a photo to replace it, or add up to five photos. Changing photos resets verification.</p><input type="file" accept="image/*" multiple id="portrait" hidden><div id="slots"></div></section>
 ${sections.map(([title, keys]) => `<section hidden class="panel wide"><h2 class="wide">${title}</h2>${keys.map((k) => input(k, me)).join("")}</section>`).join("")}
 <div class="wide edit-actions">${button("cancel-edit", "Cancel", "link")}<button type="submit" class="primary">Save changes</button></div></form>`;
}
function content() {
  switch (page) {
    case "Activity":
      return '<section class="panel recent">' + activity(100) + "</section>";
    case "Edit profile":
      return editProfile();
    case "My profile":
      return profilePage(me);
    case "Profile":
      return profilePage(person(candidateId));
    case "Shortlist":
      return cards(people.filter(saved));
    case "Matches":
      return cards(matched().map(other));
    case "Messages":
      return inbox();
    case "Interests":
      return (
        `<div class="actions">${["Received", "Sent", "Declined"].map((t) => button("tab", t, t === tab ? "primary" : "link", t)).join("")}</div>` +
        cards(
          interests
            .filter((i) =>
              tab === "Declined"
                ? i.status === "declined"
                : i.status === "pending" &&
                  (tab === "Received" ? i.receiver : i.sender) === me.id,
            )
            .map(other),
        )
      );
    case "Discover":
      return (
        `<form id="filter" class="panel">${["q", "gender", "min", "max", "maritalStatus", "language", "education", "religion"].map((k) => input(k, filters, true)).join("")}<button class="primary">Search</button>${button("reset", "Clear", "link")}</form>` +
        cards(
          people.filter((p) =>
            Object.entries(filters).every(
              ([k, v]) =>
                !v ||
                (k === "q"
                  ? [p.fullName, p.city, p.profession, p.state, p.country]
                      .join(" ")
                      .toLowerCase()
                      .includes(v.toLowerCase())
                  : k === "min"
                    ? p.age >= +v
                    : k === "max"
                      ? p.age <= +v
                      : ["gender", "maritalStatus"].includes(k)
                        ? p[k] === v
                        : (p[k] || "").toLowerCase().includes(v.toLowerCase())),
            ),
          ),
        )
      );
  }
}
const weddingArt = $(".mandap").outerHTML;
let googleEnabled = false,
  googleAccount = null;
function auth(register = false, signedOut = false, account = null) {
  googleAccount = account;
  const title = signedOut
    ? "You’re signed out"
    : account
      ? "Complete your profile"
      : register
        ? "Create your account"
        : "Welcome back";
  const googleButton = button(
    "google",
    '<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.94a5.08 5.08 0 0 1-2.2 3.33v2.76h3.57c2.09-1.92 3.29-4.75 3.29-8.1Z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.31-2.65l-3.57-2.76c-.99.66-2.25 1.05-3.74 1.05-2.87 0-5.3-1.94-6.16-4.55H2.15v2.84A11 11 0 0 0 12 23Z"/><path fill="#FBBC05" d="M5.84 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.15a11 11 0 0 0 0 9.86Z"/><path fill="#EA4335" d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.12-3.12A10.5 10.5 0 0 0 12 1a11 11 0 0 0-9.85 6.07l3.69 2.84A6.56 6.56 0 0 1 12 5.36Z"/></svg>Continue with Google',
    "google-btn",
  );
  const fields = account
    ? required.slice(2)
    : register
      ? required
      : ["email", "password"];
  root.innerHTML = `<div class="auth-screen"><div class="auth-card"><div class="auth-art">${weddingArt}</div><section class="login">${brand}
 <h1>${title}</h1><p>${signedOut ? "You’ve signed out of Vivah Connect on this tab." : account ? esc(account.email) : register ? "Tell us a little about yourself." : "Sign in to see your matches and messages."}</p>
 ${
   signedOut
     ? button("login", "Sign in again", "primary wide")
     : `
 ${account ? "" : googleButton + '<div class="divider">or</div>'}
 <form id="${account ? "google-register" : register ? "register" : "login"}">
 ${fields.map((k) => (k === "password" ? `<label>${register ? "Password (8+ characters)" : "Password"}<span class="password"><input name="password" autocomplete="${register ? "new-password" : "current-password"}" type="password" required minlength="8">${button("show-password", "Show", "link")}</span></label>` : !register && k === "email" ? '<label>Email or username<input type="text" autocomplete="username" name="email" required></label>' : input(k, { fullName: account?.name || "" }))).join("")}
 <button class="primary wide">${register ? "Create profile" : "Sign in"}</button></form>`
 }
 <div class="access-links">${button(register ? "login" : "register", register ? "Back to sign in" : "Create an account", "link")}${demo ? button("demo", "Explore demo", "link") : ""}</div>
 </section></div></div>`;
}
function inbox() {
  const contacts = matched().map(other);
  if (!contacts.length)
    return empty("Match with a member to start a conversation.");
  const active = contacts.find((p) => p.id === thread?.id);
  const list = contacts
    .map((p) =>
      button(
        "chat",
        photo(p) +
          `<span><strong>${esc(p.fullName)}</strong><small>${esc(p.city)} · ${esc(p.profession)}</small></span>` +
          icon("chevron-right"),
        "event" + (p === active ? " selected" : ""),
        p.id,
      ),
    )
    .join("");
  return `<section class="panel inbox ${active ? "reading" : ""}">
    <div class="contacts"><h2>Conversations</h2>${list}</div>
    ${
      active
        ? `<div class="thread">
      <div class="thread-head row">${button("nav", icon("chevron-right") + "Back", "link back", "Messages")}${photo(active)}<h2>${esc(active.fullName)}</h2></div>
      <div class="chat" role="log" aria-label="Conversation">${thread.list === null ? "Loading messages…" : thread.list.map((m) => `<p class="${m.sender === me.id ? "mine" : ""}">${esc(m.text)}<small>${new Date(m.createdAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</small></p>`).join("") || "Start your conversation"}</div>
      ${thread.list ? `<form id="write" data-id="${active.id}"><input aria-label="Message" name="text" required maxlength="1000" placeholder="Write a message"><button class="primary">Send</button></form>` : ""}
    </div>`
        : `<div class="choose">${icon("message-circle")}Select a conversation to start chatting.</div>`
    }
  </section>`;
}
async function chat(id, body, push = true) {
  if (!body) {
    dialog.close();
    if (page !== "Messages") return go("Messages", id);
    if (push && location.hash !== "#messages/" + id)
      history.pushState({ page: "Messages" }, "", "#messages/" + id);
    thread = { id, list: null };
    render();
    window.scrollTo(0, 0);
  }
  const current = thread;
  const list = await api(
    "/api/member/" + id + "/" + (body ? "write" : "chat"),
    body || {},
  );
  if (current !== thread || !token) return;
  current.list = list;
  if (!body) await refresh();
  if (current !== thread || !token) return;
  render();
  const log = $(".chat");
  if (log) log.scrollTop = log.scrollHeight;
  if (body || matchMedia("(min-width:781px)").matches)
    $("#write input")?.focus({ preventScroll: true });
}
async function act(action, id) {
  const p = me ? person(id) : null;
  switch (action) {
    case "nav":
      return go(id);
    case "show-password": {
      const field = $(".password input");
      field.type = field.type === "password" ? "text" : "password";
      $(".password button").textContent =
        field.type === "password" ? "Show" : "Hide";
      return;
    }
    case "google": {
      if (!googleEnabled)
        throw Error(
          "Google sign-in needs a Google OAuth client configured on this server. You can still use email.",
        );
      const flow = await api("/session/google-start", {});
      sessionStorage.oauthState = flow.state;
      location.assign(flow.url);
      return;
    }
    case "logout":
      return logout();
    case "demo":
      return login("demo", {});
    case "login":
    case "register":
      return auth(action === "register");
    case "menu":
      return $("aside").classList.toggle("open");
    case "close":
      return dialog.close();
    case "reset":
      return go("Discover");
    case "activity":
      return go("Activity");
    case "metric":
      metric = +id;
      return render();
    case "tab":
      tab = id;
      return render();
    case "verify":
      return beginVerification();
    case "camera":
      return openCamera();
    case "capture":
      return captureSelfie();
    case "edit":
      return go("Edit profile");
    case "edit-tab":
      return editTab(+id);
    case "pick": {
      const picker = $("#portrait");
      picker.dataset.index = id;
      picker.multiple = !gallery[+id];
      picker.click();
      return;
    }
    case "cover":
      gallery.unshift(...gallery.splice(+id, 1));
      photosChanged = true;
      return renderSlots();
    case "remove-photo":
      if (gallery.length === 1)
        throw Error("Select the last photo to replace it instead.");
      gallery.splice(+id, 1);
      photosChanged = true;
      return renderSlots();
    case "cancel-edit":
      if (history.state?.previous) return history.back();
      return go("My profile");
    case "profile":
      if (p === me) return go("My profile");
      return go("Profile", id);
    case "return":
      if (history.state?.previous) return history.back();
      return go("Discover");
    case "prev":
      return showSlide(slide - 1);
    case "next":
      return showSlide(slide + 1);
    case "slide":
      return showSlide(+id);
    case "chat":
      return chat(id);
    case "block":
      if (
        !confirm(
          "Block this member? Both profiles will be hidden from each other.",
        )
      )
        return;
  }
  await api("/api/member/" + id + "/" + action, {});
  await refresh();
  render();
  if (action === "block") await go("Discover");
  toast(
    {
      save: "Added to shortlist",
      remove: "Removed from shortlist",
      accept: "You matched!",
      send: "Interest sent",
      block: "Member blocked",
      decline: "Interest declined",
    }[action],
  );
}
async function submit(form) {
  const body = Object.fromEntries(new FormData(form));
  for (const k of numeric)
    if (k in body) {
      if (body[k]) body[k] = Number(body[k]);
      else delete body[k];
    }
  if (form.id === "edit") {
    body.height ??= null;
    body.preferredMin ??= 18;
    body.preferredMax ??= 100;
  }
  if (form.id === "filter") {
    filters = body;
    return render();
  }
  if (form.id === "phoneCheck") {
    const { demoCode } = await api("/api/verify/send", body);
    return modal(
      `<h2>Confirm mobile number</h2><p>${demoCode ? "Test code: " + esc(demoCode) + " · No SMS sent." : "Enter the code we sent to your phone."}</p><form id="codeCheck"><label class="wide">Verification code<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{4,10}" required></label><button class="primary wide">Continue</button></form>${button("verify", "Start over", "link")}`,
    );
  }
  if (form.id === "codeCheck") {
    const result = await api("/api/verify/code", body);
    challenge = result.challenge;
    return modal(
      `<h2>Take a selfie</h2><p>Face the camera in even light. Keep your whole face visible and make sure nobody else is in view.</p><p>Vivah will compare your selfie with every profile photo on the server. The selfie and face measurements are discarded after the check.</p><label class="consent"><input id="agree" type="checkbox">I agree to this face comparison.</label>${button("camera", "Open front camera", "primary")}`,
    );
  }
  if (form.id === "write") return chat(form.dataset.id, body);
  if (form.id === "google-register") body.ticket = googleAccount.ticket;
  if (form.id !== "edit") return login(form.id, body);
  if (photosChanged) {
    body.gallery = await Promise.all(gallery.map(serializePhoto));
    photos.delete(me.id);
  }
  await api("/api/me", body, "PUT");
  await go("My profile");
  toast("Profile saved");
}
function problem(e) {
  const el = dialog.open ? dialog : $(".login") || $("main") || root;
  el.querySelector(".error")?.remove();
  const msg = document.createElement("p");
  msg.className = "error";
  msg.textContent = e.message;
  el.prepend(msg);
  if (dialog.open) dialog.scrollTop = 0;
  else msg.scrollIntoView();
}
let touchStart;
document.addEventListener(
  "touchstart",
  (e) => {
    touchStart = e.target.closest(".hero-photo") ? e.touches[0] : null;
  },
  { passive: true },
);
document.addEventListener("touchend", (e) => {
  if (!touchStart || !$(".gallery")) return;
  const end = e.changedTouches[0];
  const dx = end.clientX - touchStart.clientX;
  if (Math.abs(dx) > Math.max(40, Math.abs(end.clientY - touchStart.clientY)))
    showSlide(slide - Math.sign(dx));
  touchStart = null;
});
document.addEventListener("keydown", (e) => {
  if (dialog.open || !$(".gallery")) return;
  if (e.key === "ArrowLeft") showSlide(slide - 1);
  if (e.key === "ArrowRight") showSlide(slide + 1);
});
document.onclick = (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) {
    if (e.target.closest("main") && !e.target.closest(".mobile"))
      $("aside")?.classList.remove("open");
    return;
  }
  e.preventDefault();
  b.disabled = true;
  act(b.dataset.act, b.dataset.id)
    .catch(problem)
    .finally(() => (b.disabled = false));
};
document.onsubmit = (e) => {
  e.preventDefault();
  const b = e.submitter;
  if (b) b.disabled = true;
  submit(e.target)
    .catch(problem)
    .finally(() => {
      if (b) b.disabled = false;
    });
};
document.addEventListener(
  "invalid",
  (e) => {
    const section = e.target.closest("#edit section");
    if (section?.hidden)
      editTab([...document.querySelectorAll("#edit section")].indexOf(section));
  },
  true,
);
document.onchange = async (e) => {
  if (e.target.id === "portrait") {
    const picker = e.target,
      files = Array.from(picker.files),
      index = +picker.dataset.index;
    picker.value = "";
    if (!files.length) return;
    const save = $("#edit [type=submit]");
    save.disabled = true;
    try {
      if (!gallery[index] && gallery.length + files.length > 5)
        throw Error("Choose fewer photos. The gallery holds five.");
      const images = [];
      for (const file of files) images.push(await jpeg(file));
      if (!picker.isConnected) return;
      if (gallery[index]) gallery[index] = images[0];
      else gallery.push(...images);
      photosChanged = true;
      $("main .error")?.remove();
      renderSlots();
    } catch (error) {
      problem(error);
    } finally {
      save.disabled = false;
    }
    return;
  }

  if (e.target.id === "period") {
    period = +e.target.value;
    render();
  }
  if (e.target.id === "metric") {
    metric = +e.target.value;
    render();
  }
};
async function start() {
  const params = new URLSearchParams(location.search);
  const callback = params.has("code") || params.has("error");
  if (callback) history.replaceState(null, "", location.pathname);
  ({ demo, google: googleEnabled } = await api("/mode"));
  if (callback) {
    const state = sessionStorage.oauthState;
    sessionStorage.removeItem("oauthState");
    if (!state || state !== params.get("state") || !params.get("code"))
      throw Error("Google sign-in was cancelled or expired. Please try again.");
    return login("google", { state, code: params.get("code") });
  }
  if (token) return restorePage();
  if (sessionStorage.signedOut) return auth(false, true);
  auth();
}
start().catch((e) => {
  auth();
  problem(e);
});
