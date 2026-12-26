// Booking form on book-inho.html.
(() => {
  // Google Apps Script web app. Its code is not part of this repository.
  const API_URL = "https://script.google.com/macros/s/AKfycbxQJ6q6O52hAAKiPZU2_tSCoau7uYrnbWRVvjCMCb4faA-EmF9kifXPNLMKLcRv_fMvDg/exec";

  const $ = id => document.getElementById(id);
  const fmt = (iso, opts) => new Intl.DateTimeFormat("en-GB", opts).format(new Date(iso));
  const say = (id, text) => { $(id).textContent = text; };
  let slots = [], chosen = null, chosenDay = null;

  function chip(label, pressed, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "bk-chip";
    b.textContent = label;
    b.setAttribute("aria-pressed", String(pressed));
    b.onclick = onClick;
    return b;
  }

  // Draws days, times and the chosen slot from state.
  function draw() {
    const days = new Map();
    slots.forEach(s => {
      const key = new Date(s).toDateString();
      days.set(key, [...(days.get(key) || []), s]);
    });
    $("days").replaceChildren(...[...days].map(([key, list]) =>
      chip(fmt(list[0], { weekday: "short", day: "numeric", month: "short" }), key === chosenDay, () => {
        chosenDay = key;
        chosen = null;
        say("status", "");
        draw();
      })));
    $("times").replaceChildren(...(days.get(chosenDay) || []).map(s =>
      chip(fmt(s, { hour: "2-digit", minute: "2-digit" }), s === chosen, () => {
        chosen = s;
        draw();
      })));
    $("hint").hidden = days.has(chosenDay);
    say("hint", slots.length ? "Select a day first." : "No free times right now.");
    $("details").hidden = !chosen;
    say("chosen", chosen ? fmt(chosen, { dateStyle: "full", timeStyle: "short" }) : "");
  }

  async function load() {
    try {
      slots = (await (await fetch(API_URL)).json()).slots;
      chosen = chosenDay = null;
      draw();
    } catch {
      $("hint").hidden = true;
      say("status", "Could not load free times. Please try again later.");
    }
  }

  $("form").onsubmit = async e => {
    e.preventDefault();
    if (!chosen) return;
    const button = e.target.querySelector("button");
    button.disabled = true;
    say("status", "Booking…");
    try {
      // text/plain avoids a CORS preflight, which Apps Script cannot answer.
      const body = JSON.stringify({ ...Object.fromEntries(new FormData(e.target)), start: chosen });
      const result = await (await fetch(API_URL, { method: "POST", headers: { "Content-Type": "text/plain" }, body })).json();
      if (!result.ok) {
        await load();
        say("status", result.error);
        return;
      }
      slots = slots.filter(s => s !== chosen);
      e.target.reset();
      chosen = chosenDay = null;
      draw();
      say("status", "Booked. A calendar invite is on its way to your email.");
    } catch {
      say("status", "Something went wrong. Please check your email before trying again.");
    } finally {
      button.disabled = false;
    }
  };

  say("tz", Intl.DateTimeFormat().resolvedOptions().timeZone);
  load();
})();
