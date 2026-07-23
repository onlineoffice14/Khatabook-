(function () {
  "use strict";

  var STORAGE_KEY = "khatabook-data";

  function fmt(n) {
    return "₹" + Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  }
  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }
  function dateLabel(iso) {
    var d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function esc(s) {
    var d = document.createElement("div");
    d.innerText = s == null ? "" : s;
    return d.innerHTML;
  }
  function cleanPhone(phone) {
    var digits = (phone || "").replace(/\D/g, "");
    if (!digits) return "";
    if (digits.length === 10) return "91" + digits;
    return digits;
  }
  function buildWhatsAppLink(phone, message) {
    var num = cleanPhone(phone);
    var text = encodeURIComponent(message);
    return num ? "https://wa.me/" + num + "?text=" + text : "https://wa.me/?text=" + text;
  }
  function entryMessage(partyName, entry, newBalance) {
    var action = entry.type === "gave" ? "Aapne diya" : "Aapne paaya";
    var balLine =
      newBalance === 0
        ? "Hisaab barabar hai."
        : newBalance > 0
        ? "Aapka baaki balance: " + fmt(newBalance) + " (aapko milega)"
        : "Aapka baaki balance: " + fmt(newBalance) + " (aapko dena hai)";
    return (
      "Namaste " + partyName + ",\n" +
      action + ": " + fmt(entry.amount) + (entry.note ? " (" + entry.note + ")" : "") + "\n" +
      "Tareekh: " + dateLabel(entry.date) + "\n" +
      balLine + "\n\n- KhataBook se bheja gaya"
    );
  }
  function balanceOf(party) {
    return party.entries.reduce(function (sum, e) {
      return sum + (e.type === "gave" ? e.amount : -e.amount);
    }, 0);
  }

  // ---- state ----
  var data = loadData();
  var view = "home"; // home | party
  var selectedId = null;
  var modal = null; // {type, payload}

  function loadData() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { parties: [] };
  }
  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function findParty(id) {
    return data.parties.find(function (p) { return p.id === id; });
  }

  // ---- actions ----
  function addParty(name, phone) {
    var party = { id: uid(), name: name.trim(), phone: (phone || "").trim(), entries: [] };
    data.parties.unshift(party);
    persist();
    selectedId = party.id;
    view = "party";
    modal = null;
    render();
  }
  function deletePartyAction(id) {
    data.parties = data.parties.filter(function (p) { return p.id !== id; });
    persist();
    modal = null;
    view = "home";
    render();
  }
  function addEntry(partyId, entry) {
    var party = findParty(partyId);
    if (!party) return;
    entry.id = uid();
    party.entries.unshift(entry);
    persist();
    modal = { type: "whatsapp", payload: { partyId: partyId, entry: entry, newBalance: balanceOf(party) } };
    render();
  }
  function deleteEntryAction(partyId, entryId) {
    var party = findParty(partyId);
    if (!party) return;
    party.entries = party.entries.filter(function (e) { return e.id !== entryId; });
    persist();
    modal = null;
    render();
  }
  function updatePartyPhone(partyId, phone) {
    var party = findParty(partyId);
    if (!party) return;
    party.phone = phone;
    persist();
  }

  // ---- render helpers ----
  function totals() {
    var receive = 0, pay = 0;
    data.parties.forEach(function (p) {
      var b = balanceOf(p);
      if (b > 0) receive += b; else pay += -b;
    });
    return { receive: receive, pay: pay };
  }

  var LOGO_SVG =
    '<svg width="46" height="46" viewBox="0 0 48 48" aria-hidden="true">' +
    '<path d="M24 10c-4.5-2.6-9.6-3.4-14-2.4v27c4.4-1 9.5-.2 14 2.4V10z" fill="#F0DFAE" stroke="#5C1620" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<path d="M24 10c4.5-2.6 9.6-3.4 14-2.4v27c-4.4-1-9.5-.2-14 2.4V10z" fill="#F7EAC0" stroke="#5C1620" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<path d="M24 10v27" stroke="#5C1620" stroke-width="1.4"/>' +
    '<text x="24" y="27" text-anchor="middle" font-size="13" font-weight="700" font-family="Poppins, sans-serif" fill="#7A1F2B">₹</text>' +
    "</svg>";

  var WA_ICON =
    '<svg width="17" height="17" viewBox="0 0 32 32" fill="#fff" aria-hidden="true"><path d="M16.02 3C9.4 3 4 8.4 4 15.02c0 2.36.65 4.56 1.78 6.46L4 29l7.7-1.74a11.98 11.98 0 0 0 4.32.8h.01c6.62 0 12.02-5.4 12.02-12.02C28.05 8.4 22.65 3 16.02 3zm0 21.7h-.01a9.7 9.7 0 0 1-4.94-1.35l-.35-.21-4.57 1.03 1.06-4.45-.23-.36a9.63 9.63 0 0 1-1.48-5.16c0-5.34 4.35-9.7 9.7-9.7 2.6 0 5.04 1.02 6.87 2.85a9.63 9.63 0 0 1 2.84 6.86c0 5.35-4.35 9.7-9.7 9.7zm5.32-7.27c-.29-.15-1.72-.85-1.99-.95-.27-.1-.46-.15-.66.15-.19.29-.75.95-.92 1.15-.17.19-.34.22-.63.07-.29-.15-1.22-.45-2.32-1.43-.86-.77-1.44-1.71-1.6-2-.17-.29-.02-.45.13-.6.13-.13.29-.34.44-.5.15-.17.19-.29.29-.48.1-.19.05-.36-.02-.5-.07-.15-.66-1.59-.9-2.18-.24-.57-.48-.5-.66-.5h-.56c-.19 0-.5.07-.76.36-.26.29-1 .98-1 2.38 0 1.4 1.02 2.76 1.16 2.95.15.19 2 3.06 4.86 4.29.68.29 1.21.47 1.62.6.68.22 1.3.19 1.79.11.55-.08 1.72-.7 1.96-1.38.24-.68.24-1.26.17-1.38-.07-.12-.26-.19-.55-.34z"/></svg>';

  function renderHome() {
    var t = totals();
    var rows = data.parties.map(function (p) {
      var b = balanceOf(p);
      var positive = b >= 0;
      var color = b === 0 ? "var(--muted)" : positive ? "var(--green)" : "var(--rust)";
      return (
        '<button class="row" data-action="open-party" data-id="' + p.id + '">' +
          '<div class="row-left">' +
            '<div class="avatar">' + esc((p.name.trim()[0] || "?").toUpperCase()) + "</div>" +
            "<div>" +
              '<div class="row-name">' + esc(p.name) + "</div>" +
              (p.phone ? '<div class="row-phone">' + esc(p.phone) + "</div>" : "") +
            "</div>" +
          "</div>" +
          '<div style="text-align:right">' +
            '<div class="row-balance" style="color:' + color + '">' + (b === 0 ? "Settled" : fmt(b)) + "</div>" +
            (b !== 0 ? '<div class="row-balance-label">' + (positive ? "aapko milega" : "aapko dena hai") + "</div>" : "") +
          "</div>" +
        "</button>"
      );
    }).join("");

    return (
      '<header class="header">' + LOGO_SVG +
        "<div><h1 class=\"title\">KhataBook</h1><p class=\"subtitle\">जमा-खर्च का हिसाब</p></div>" +
      "</header>" +
      '<div class="summary-row">' +
        '<div class="summary-card" style="border-color:var(--green)">' +
          '<span class="summary-label" style="color:var(--green)">Aapko Milega</span>' +
          '<span class="summary-amount" style="color:var(--green)">' + fmt(t.receive) + "</span>" +
        "</div>" +
        '<div class="summary-card" style="border-color:var(--rust)">' +
          '<span class="summary-label" style="color:var(--rust)">Aapko Dena Hai</span>' +
          '<span class="summary-amount" style="color:var(--rust)">' + fmt(t.pay) + "</span>" +
        "</div>" +
      "</div>" +
      '<div class="section-label">Khatedaar</div>' +
      (data.parties.length === 0
        ? '<div class="empty">Abhi koi khata nahi hai. Neeche <b>+</b> dabakar pehla khata banaayein.</div>'
        : '<div class="list">' + rows + "</div>") +
      '<button class="fab" data-action="add-party" aria-label="Naya khata jodein">+</button>'
    );
  }

  function renderParty() {
    var party = findParty(selectedId);
    if (!party) { view = "home"; return renderHome(); }
    var b = balanceOf(party);
    var positive = b >= 0;
    var color = b === 0 ? "var(--ink)" : positive ? "var(--green)" : "var(--rust)";

    var entries = party.entries.slice().sort(function (a, c) { return a.date < c.date ? 1 : -1; });
    var entriesHtml = entries.length === 0
      ? '<div class="empty">Koi entry nahi hai. Upar se ek jodein.</div>'
      : '<div class="ledger">' + entries.map(function (e) {
          return (
            '<div class="entry-line">' +
              '<div class="entry-date">' + dateLabel(e.date) + "</div>" +
              '<div style="flex:1;min-width:0">' +
                '<div class="entry-type">' + (e.type === "gave" ? "Aapne diya" : "Aapne paaya") + "</div>" +
                (e.note ? '<div class="entry-note">' + esc(e.note) + "</div>" : "") +
              "</div>" +
              '<div style="font-weight:700;color:' + (e.type === "gave" ? "var(--rust)" : "var(--green)") + ';font-variant-numeric:tabular-nums;white-space:nowrap">' +
                (e.type === "gave" ? "+" : "−") + fmt(e.amount) +
              "</div>" +
              '<button class="entry-delete" data-action="confirm-delete-entry" data-id="' + party.id + '" data-entry="' + e.id + '" aria-label="Entry mitayein">✕</button>' +
            "</div>"
          );
        }).join("") + "</div>";

    return (
      '<header class="party-header">' +
        '<button class="icon-btn" data-action="go-home" aria-label="Peeche jaayein">←</button>' +
        '<div style="flex:1">' +
          '<div class="party-name">' + esc(party.name) + "</div>" +
          (party.phone ? '<div class="row-phone">' + esc(party.phone) + "</div>" : "") +
        "</div>" +
        '<button class="icon-btn" data-action="confirm-delete-party" data-id="' + party.id + '" aria-label="Khata mitayein" style="color:var(--rust)">🗑</button>' +
      "</header>" +
      '<div class="balance-card">' +
        '<div class="balance-sub">' + (b === 0 ? "Hisaab barabar hai" : positive ? "Aapko milega" : "Aapko dena hai") + "</div>" +
        '<div class="balance-amount" style="color:' + color + '">' + fmt(b) + "</div>" +
      "</div>" +
      '<div class="action-row">' +
        '<button class="action-btn" style="background:var(--rust)" data-action="open-entry" data-type="gave">Aapne Diya</button>' +
        '<button class="action-btn" style="background:var(--green)" data-action="open-entry" data-type="got">Aapne Paaya</button>' +
      "</div>" +
      '<div class="section-label">Entries</div>' +
      entriesHtml
    );
  }

  function modalShell(title, accentVar, bodyHtml) {
    return (
      '<div class="overlay" data-action="close-modal">' +
        '<div class="modal" onclick="event.stopPropagation()">' +
          '<div class="modal-header">' +
            '<div class="modal-title" style="color:var(' + accentVar + ')">' + title + "</div>" +
            '<button class="icon-btn" data-action="close-modal" aria-label="Band karein">✕</button>' +
          "</div>" +
          bodyHtml +
        "</div>" +
      "</div>"
    );
  }

  function renderModal() {
    if (!modal) return "";
    if (modal.type === "addParty") {
      return modalShell(
        "Naya Khata",
        "--maroon",
        '<label class="label">Naam</label>' +
        '<input class="input" id="input-name" placeholder="Jaise: Ramesh Kirana Store" autofocus />' +
        '<label class="label">Phone (optional)</label>' +
        '<input class="input" id="input-phone" placeholder="98765 43210" />' +
        '<button class="modal-save" id="btn-save-party">Khata Banayein</button>'
      );
    }
    if (modal.type === "entry") {
      var isGave = modal.payload.type === "gave";
      var party = findParty(selectedId);
      return modalShell(
        isGave ? "Aapne Diya" : "Aapne Paaya",
        isGave ? "--rust" : "--green",
        '<div style="font-size:13px;color:var(--muted);margin-bottom:10px">' + esc(party ? party.name : "") + "</div>" +
        '<label class="label">Amount</label>' +
        '<input class="input" id="input-amount" type="number" inputmode="decimal" placeholder="₹0" autofocus />' +
        '<label class="label">Tareekh</label>' +
        '<input class="input" id="input-date" type="date" value="' + todayStr() + '" max="' + todayStr() + '" />' +
        '<label class="label">Note (optional)</label>' +
        '<input class="input" id="input-note" placeholder="Jaise: Cash, UPI, Saman ke liye…" />' +
        '<button class="modal-save" id="btn-save-entry" style="background:' + (isGave ? "var(--rust)" : "var(--green)") + '" data-type="' + modal.payload.type + '">Entry Jodein</button>'
      );
    }
    if (modal.type === "confirmDelete") {
      var msg = modal.payload.kind === "party"
        ? "Yeh khata poori tarah mit jayega. Pakka delete karein?"
        : "Yeh entry mit jayegi. Pakka delete karein?";
      return (
        '<div class="overlay" data-action="close-modal">' +
          '<div class="modal" style="max-width:320px" onclick="event.stopPropagation()">' +
            '<p style="font-size:15px;color:var(--ink);line-height:1.5;margin:4px 0 18px">' + msg + "</p>" +
            '<div style="display:flex;gap:10px">' +
              '<button class="cancel-btn" style="margin-top:0" data-action="close-modal">Cancel</button>' +
              '<button class="modal-save" style="margin-top:0;background:var(--rust)" data-action="do-delete">🗑 Delete</button>' +
            "</div>" +
          "</div>" +
        "</div>"
      );
    }
    if (modal.type === "whatsapp") {
      var payload = modal.payload;
      var p = findParty(payload.partyId);
      var message = entryMessage(p ? p.name : "", payload.entry, payload.newBalance);
      return modalShell(
        "Entry Ho Gayi",
        "--green",
        '<div style="font-size:13px;color:var(--muted);margin-bottom:10px">' + esc(p ? p.name : "") + " ko WhatsApp par bhejein?</div>" +
        (!p || !p.phone
          ? '<label class="label">Phone Number</label><input class="input" id="input-wa-phone" placeholder="98765 43210" autofocus />'
          : '<input type="hidden" id="input-wa-phone" value="' + esc(p.phone) + '" />') +
        '<div class="preview-box">' + esc(message) + "</div>" +
        '<button class="modal-save" id="btn-send-wa" style="background:#25D366">' + WA_ICON + " WhatsApp Par Bhejein</button>" +
        '<button class="cancel-btn" data-action="close-modal">Skip Karein</button>'
      );
    }
    return "";
  }

  function render() {
    var app = document.getElementById("app");
    var body = view === "home" ? renderHome() : renderParty();
    app.innerHTML =
      '<div class="page"><div class="spine"></div><div class="content">' + body + "</div></div>" +
      renderModal();
    wireModalInputs();
  }

  function wireModalInputs() {
    var saveParty = document.getElementById("btn-save-party");
    if (saveParty) {
      saveParty.addEventListener("click", function () {
        var name = document.getElementById("input-name").value;
        var phone = document.getElementById("input-phone").value;
        if (name.trim()) addParty(name, phone);
      });
    }
    var saveEntry = document.getElementById("btn-save-entry");
    if (saveEntry) {
      saveEntry.addEventListener("click", function () {
        var amount = parseFloat(document.getElementById("input-amount").value);
        var date = document.getElementById("input-date").value || todayStr();
        var note = document.getElementById("input-note").value.trim();
        var type = saveEntry.getAttribute("data-type");
        if (amount > 0) addEntry(selectedId, { type: type, amount: amount, date: date, note: note });
      });
    }
    var sendWa = document.getElementById("btn-send-wa");
    if (sendWa) {
      sendWa.addEventListener("click", function () {
        var payload = modal.payload;
        var phoneInput = document.getElementById("input-wa-phone");
        var phone = phoneInput ? phoneInput.value.trim() : "";
        var party = findParty(payload.partyId);
        if (!phone) return;
        if (party && phone !== party.phone) updatePartyPhone(payload.partyId, phone);
        var message = entryMessage(party ? party.name : "", payload.entry, payload.newBalance);
        window.open(buildWhatsAppLink(phone, message), "_blank");
        modal = null;
        render();
      });
    }
  }

  document.getElementById("app").addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-action]");
    if (!el) return;
    var action = el.getAttribute("data-action");
    if (action === "open-party") {
      selectedId = el.getAttribute("data-id");
      view = "party";
      render();
    } else if (action === "go-home") {
      view = "home";
      render();
    } else if (action === "add-party") {
      modal = { type: "addParty" };
      render();
    } else if (action === "open-entry") {
      modal = { type: "entry", payload: { type: el.getAttribute("data-type") } };
      render();
    } else if (action === "confirm-delete-party") {
      modal = { type: "confirmDelete", payload: { kind: "party", id: el.getAttribute("data-id") } };
      render();
    } else if (action === "confirm-delete-entry") {
      modal = { type: "confirmDelete", payload: { kind: "entry", id: el.getAttribute("data-id"), entryId: el.getAttribute("data-entry") } };
      render();
    } else if (action === "do-delete") {
      if (modal.payload.kind === "party") deletePartyAction(modal.payload.id);
      else deleteEntryAction(modal.payload.id, modal.payload.entryId);
    } else if (action === "close-modal") {
      modal = null;
      render();
    }
  });

  render();
})();
