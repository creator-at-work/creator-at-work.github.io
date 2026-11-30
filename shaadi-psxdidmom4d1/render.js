/* Renders the family tracker from the private family API. */

(function () {
  "use strict";

  const STATUS = {
    "not-called": {
      label: "Not called",
      icon: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.25"/></svg>'
    },
    "called": {
      label: "Called",
      icon: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.25"/><circle cx="8" cy="8" r="1.6" fill="currentColor" stroke="none"/></svg>'
    },
    "quote-received": {
      label: "Quote received",
      icon: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/></svg>'
    },
    "shortlisted": {
      label: "Shortlisted",
      icon: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.25" y="3.25" width="9.5" height="9.5" rx="0.5"/></svg>'
    },
    "dropped": {
      label: "Dropped",
      icon: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.25"/><path d="M4.2 8h7.6"/></svg>'
    }
  };

  const TITLE_RULE =
    '<svg class="title-rule" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M2 8 C 22 3.5, 38 10, 58 7 S 92 3, 112 7.5 S 152 11, 198 5"/></svg>';

  const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
  const PHONE = /(?:\+91[\s-]*)?[6-9](?:[\s-]*\d){9}/g;

  function scrub(value) {
    if (value == null) return "";
    return String(value)
      .replace(EMAIL, "")
      .replace(PHONE, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function isHttpUrl(value) {
    if (!value) return false;
    try {
      const url = new URL(String(value), window.location.href);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch (err) {
      return false;
    }
  }

  function telHref(phone) {
    if (phone == null) return null;
    const compact = String(phone).replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
    if (/^\+91[6-9]\d{9}$/.test(compact)) return compact;
    if (/^91[6-9]\d{9}$/.test(compact)) return "+" + compact;
    if (/^[6-9]\d{9}$/.test(compact)) return "+91" + compact;
    return null;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null && text !== "") node.textContent = text;
    return node;
  }

  function textOrHide(value) {
    const clean = scrub(value);
    return clean || null;
  }

  function factRow(label, value) {
    const clean = textOrHide(value);
    if (!clean) return null;
    const row = el("div", "fact");
    row.appendChild(el("dt", null, label));
    row.appendChild(el("dd", null, clean));
    return row;
  }

  function noteList(items) {
    const list = el("ul", "note-list");
    let count = 0;
    (items || []).forEach(function (item) {
      const clean = textOrHide(item);
      if (!clean) return;
      list.appendChild(el("li", null, clean));
      count += 1;
    });
    return count ? list : null;
  }

  function chip(status) {
    const meta = STATUS[status];
    if (!meta) return null;
    const node = el("span", "chip chip-" + status);
    node.innerHTML = meta.icon;
    node.appendChild(document.createTextNode(meta.label));
    return node;
  }

  function renderBasics(basics) {
    if (!Array.isArray(basics) || !basics.length) return null;
    const wrap = el("dl", "basics");
    let count = 0;
    basics.forEach(function (item) {
      const row = factRow(scrub(item && item.label) || "", item && item.value);
      if (!row) return;
      wrap.appendChild(row);
      count += 1;
    });
    return count ? wrap : null;
  }

  function renderStrip(data) {
    const decided = noteList(data.decided);
    const need = noteList(data.needFromFamily);
    if (!decided && !need) return null;
    const strip = el("section", "strip");
    if (decided && need) strip.classList.add("is-split");
    if (decided) {
      const col = el("div");
      col.appendChild(el("h2", "strip-title", "What’s decided"));
      col.appendChild(decided);
      strip.appendChild(col);
    }
    if (need) {
      const col = el("div");
      col.appendChild(el("h2", "strip-title", "What we need from family"));
      col.appendChild(need);
      strip.appendChild(col);
    }
    return strip;
  }

  function renderTop3(top3) {
    if (!top3 || !Array.isArray(top3.items) || !top3.items.length) return null;
    const section = el("section", "top3");
    section.setAttribute("aria-labelledby", "top3-title");
    section.appendChild(Object.assign(el("h2", "section-title", "Top 3"), { id: "top3-title" }));

    const rec = top3.recommendation || {};
    const recName = textOrHide(rec.name);
    const recWhy = textOrHide(rec.why);
    if (recName || recWhy) {
      const why = el("p", "top3-why");
      if (recName) {
        why.appendChild(el("strong", null, "Recommendation: " + recName + "."));
        if (recWhy) why.appendChild(document.createTextNode(" " + recWhy));
      } else {
        why.textContent = recWhy;
      }
      section.appendChild(why);
    }

    const grid = el("div", "top3-items");
    top3.items.forEach(function (item) {
      const name = textOrHide(item && item.name);
      if (!name) return;
      const card = el("article", "top3-item");
      const isPick = recName && name === recName;
      if (isPick) {
        card.classList.add("is-pick");
        card.appendChild(el("span", "pick-label", "Recommendation"));
      }
      card.appendChild(el("h3", "top3-name", name));
      const dl = el("dl");
      const rooms = factRow("Rooms", item.rooms);
      const quote = factRow("Quote", item.quote);
      const note = factRow("Note", item.note);
      if (rooms) dl.appendChild(rooms);
      if (quote) dl.appendChild(quote);
      if (note) dl.appendChild(note);
      if (dl.children.length) card.appendChild(dl);
      grid.appendChild(card);
    });
    if (!grid.children.length) return null;
    section.appendChild(grid);
    return section;
  }

  function renderNav(groups) {
    const nav = el("nav", "groups-nav");
    nav.setAttribute("aria-label", "Resort groups");
    let count = 0;
    groups.forEach(function (group) {
      if (!group || !group.id || !group.label) return;
      if (!Array.isArray(group.resorts) || !group.resorts.length) return;
      const link = el("a", null, scrub(group.label));
      link.href = "#" + group.id;
      nav.appendChild(link);
      count += 1;
    });
    return count ? nav : null;
  }

  function renderResort(resort) {
    const name = textOrHide(resort && resort.name);
    if (!name) return null;
    const status = resort.status;
    const item = el("li", "resort");
    if (status === "dropped") item.classList.add("is-dropped");

    const head = el("div", "resort-head");
    head.appendChild(el("h3", "resort-name", name));
    const statusChip = chip(status);
    if (statusChip) head.appendChild(statusChip);
    item.appendChild(head);

    const area = textOrHide(resort.area);
    if (area) item.appendChild(el("p", "area", area));

    const address = textOrHide(resort.address);
    if (address && address !== area) {
      item.appendChild(el("p", "address", address));
    }

    const actions = el("div", "place-actions");
    const href = telHref(resort.phone);
    if (href) {
      const call = el("a", "call-link", String(resort.phone).trim());
      call.href = "tel:" + href;
      actions.appendChild(call);
    }
    if (isHttpUrl(resort.mapUrl)) {
      const map = el("a", "map-link", "Map");
      map.href = resort.mapUrl;
      map.target = "_blank";
      map.rel = "noopener noreferrer";
      actions.appendChild(map);
    }
    if (isHttpUrl(resort.menuUrl)) {
      const link = el("a", "menu-link", scrub(resort.menuLabel) || "Wedding page");
      link.href = resort.menuUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      actions.appendChild(link);
    }
    if (actions.children.length) item.appendChild(actions);

    const meta = el("dl", "meta");
    [
      factRow("Rooms", resort.rooms),
      factRow("Lawn", resort.lawn),
      factRow("Quote", resort.quote),
      factRow("Best part", resort.bestPart),
      factRow("Catch", resort.catch)
    ].forEach(function (row) {
      if (row) meta.appendChild(row);
    });
    if (meta.children.length) item.appendChild(meta);

    return item;
  }

  function renderGroups(groups) {
    const frag = document.createDocumentFragment();
    (groups || []).forEach(function (group) {
      if (!group || !group.id) return;
      const resorts = Array.isArray(group.resorts) ? group.resorts : [];
      const list = el("ul", "resorts");
      resorts.forEach(function (resort) {
        const item = renderResort(resort);
        if (item) list.appendChild(item);
      });
      if (!list.children.length) return;
      const section = el("section", "group");
      section.id = group.id;
      const label = textOrHide(group.label) || "Resorts";
      section.setAttribute("aria-labelledby", group.id + "-title");
      const title = el("h2", "section-title", label);
      title.id = group.id + "-title";
      section.appendChild(title);
      const blurb = textOrHide(group.blurb);
      if (blurb) section.appendChild(el("p", "group-blurb", blurb));
      section.appendChild(list);
      frag.appendChild(section);
    });
    return frag;
  }

  function render(data) {
    const app = document.getElementById("app");
    app.replaceChildren();

    if (data.example) {
      app.appendChild(el("p", "example-note", "Example layout, not the live list."));
    }

    const mast = el("header", "masthead");
    const title = el("h1", "title", textOrHide(data.title) || "Rohit’s wedding");
    mast.appendChild(title);
    mast.insertAdjacentHTML("beforeend", TITLE_RULE);
    const updated = textOrHide(data.updated);
    if (updated) {
      const p = el("p", "updated", "Last updated " + updated);
      mast.appendChild(p);
    }
    app.appendChild(mast);

    const basics = renderBasics(data.basics);
    if (basics) app.appendChild(basics);

    const strip = renderStrip(data);
    if (strip) app.appendChild(strip);

    const groups = Array.isArray(data.groups) ? data.groups : [];
    const nav = renderNav(groups);
    if (nav) app.appendChild(nav);

    const top3 = renderTop3(data.top3);
    if (top3) app.appendChild(top3);

    app.appendChild(renderGroups(groups));

    app.appendChild(el(
      "p",
      "footer-note",
      "Official resort numbers only. Staff names are kept off this page."
    ));
  }

  function fail(message) {
    const loading = document.getElementById("loading");
    loading.hidden = false;
    loading.textContent = message;
    document.getElementById("app").hidden = true;
  }

  var API_URL = "/shaadi-psxdidmom4d1/api/data";
  var TOKEN_KEY = "shaadi-family-token";
  var ASK = "Ask Jatin for the family link";

  function readAndStoreToken() {
    var hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    var queryParams = new URLSearchParams(window.location.search);
    var fromUrl = queryParams.get("k") || hashParams.get("t") || "";
    if (fromUrl) {
      try { localStorage.setItem(TOKEN_KEY, fromUrl); } catch (err) {}
    }
    var stripQuery = queryParams.has("k");
    var stripHash = hashParams.has("t");
    if (stripQuery || stripHash) {
      if (stripQuery) queryParams.delete("k");
      if (stripHash) hashParams.delete("t");
      var search = queryParams.toString();
      var hash = hashParams.toString();
      var url = window.location.pathname + (search ? "?" + search : "") + (hash ? "#" + hash : "");
      history.replaceState(null, "", url);
    }
    if (fromUrl) return fromUrl;
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (err) { return ""; }
  }

  function init() {
    var token = readAndStoreToken();
    if (!token) {
      fail(ASK);
      return;
    }
    fetch(API_URL, {
      cache: "no-store",
      headers: { "X-Family-Token": token }
    })
      .then(function (res) {
        if (res.status === 401) {
          var err = new Error(ASK);
          err.ask = true;
          throw err;
        }
        if (!res.ok) throw new Error("Could not load the list.");
        return res.json();
      })
      .then(function (data) {
        render(data);
        document.getElementById("loading").hidden = true;
        document.getElementById("app").hidden = false;
      })
      .catch(function (err) {
        fail(err && err.ask ? ASK : "The list could not be loaded. Please try again.");
      });
  }

  init();
})();
