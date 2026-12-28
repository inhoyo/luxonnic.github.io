// The arrow tile needs the label's width to trade places with it.
(() => {
  const size = () => document.querySelectorAll(".btn").forEach(a => a.style.setProperty("--w", a.firstElementChild.offsetWidth + "px"));
  size();
  document.fonts.ready.then(size);
})();
