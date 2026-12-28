// Play the transceiver film once the intro has gone, then point out the chip.
(() => {
  const film = document.getElementById("film");
  const stage = film.closest(".h-stage");
  const show = () => stage.classList.add("found");
  film.addEventListener("ended", show);

  const start = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      film.removeAttribute("poster");
      film.addEventListener("loadedmetadata", () => { film.currentTime = film.duration - 0.1; show(); }, { once: true });
      film.load();
    } else {
      film.play().catch(show);
    }
  };

  if (!document.getElementById("intro")) return start();
  new MutationObserver((_, watch) => {
    if (!document.getElementById("intro")) { watch.disconnect(); start(); }
  }).observe(document.body, { childList: true });
})();
