// Pages, filters, carousel, quantity, reviews and pop-ups are plain HTML + CSS.
// This script only does what a page cannot do alone: save bookings and search by typing.
const $ = s => document.querySelector(s);
const peso = n => "₱" + n.toLocaleString("en-PH");
const esc = s => s.replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";");

// Event details are read from the cards in the HTML, so there is no data list here.
const events = {};
document.querySelectorAll(".card[data-id]").forEach(c => events[c.dataset.id] ??= c);

let tickets = [];
try { tickets = JSON.parse(localStorage.getItem("evently-tickets") || "[]"); } catch (e) {}
const save = () => { try { localStorage.setItem("evently-tickets", JSON.stringify(tickets)); } catch (e) {} };

// Decorative code pattern made from the ticket id
function qr(id) {
  let x = 7, r = "";
  for (let i = 0; i < 64; i++) { x = (x * 31 + id.charCodeAt(i % id.length) + i) % 97; if (x % 2 || i % 9 == 0) r += `<rect x="${i % 8 * 4}" y="${Math.floor(i / 8) * 4}" width="4" height="4"/>`; }
  return `<svg viewBox="0 0 32 32"><g fill="#111">${r}</g></svg>`;
}

function render() {
  const n = tickets.reduce((s, t) => s + t.qty, 0);
  $("#cnt").textContent = n; $("#cnt").style.display = n ? "grid" : "none";
  $("#tickets").innerHTML = tickets.length ? tickets.map(t => {
    const c = events[t.event], d = c.dataset;
    return `<div class="ticket"><div class="img ev${t.event}"></div>
      <div class="in"><span class="tag">${d.c}</span><h3 style="font-size:18px;margin:4px 0">${d.n}</h3>
        <div class="mi">${d.d}, ${d.t.split(" – ")[0]}</div><div class="mi">${d.v}</div>
        <div class="mi" style="margin-top:6px"><b>${t.qty} ticket${t.qty > 1 ? "s" : ""}</b>&nbsp;· ${peso(t.qty * d.p)} · ${esc(t.name)}</div>
        <button class="btn o" style="margin-top:10px;padding:5px 12px" data-cancel="${t.id}">Cancel booking</button></div>
      <div class="qr">${qr(t.id)}<span>${t.id}</span></div></div>`;
  }).join("") : `<div class="empty"><p>You have no tickets yet.</p><a class="btn p" href="#events" style="margin-top:12px">Find an event</a></div>`;
}

// Booking form: create a ticket, close the pop-up, open Attendance
document.querySelectorAll(".book").forEach(f => f.onsubmit = e => {
  e.preventDefault();
  tickets.unshift({ id: "EV-" + Math.random().toString(36).slice(2, 8).toUpperCase(), event: f.dataset.id, qty: +new FormData(f).get("qty"), name: f.elements.who.value });
  save(); f.reset(); f.closest("[popover]").hidePopover(); location.hash = "attendance"; render();
});
$("#tickets").onclick = e => {
  const id = e.target.dataset.cancel;
  if (id && confirm("Cancel this booking?")) { tickets = tickets.filter(t => t.id !== id); save(); render(); }
};

// Search box: hide cards that do not match what was typed
$("#q").oninput = e => document.querySelectorAll("#events .card").forEach(c => c.hidden = !c.textContent.toLowerCase().includes(e.target.value.toLowerCase()));

// Home chips and footer links: choose the category, then the link opens Events
document.querySelectorAll("[data-cat]").forEach(a => a.onclick = () => $("#f-" + a.dataset.cat).checked = true);

render();
