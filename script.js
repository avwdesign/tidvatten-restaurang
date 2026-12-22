/* Tidvatten – kök & vinbar. Inga ramverk, bara det som behövs. */
(() => {
  const root = document.documentElement;
  const bar = document.querySelector("header.site");
  const btn = bar && bar.querySelector(".menu-btn");
  const nav = document.getElementById("meny");
  const label = btn && btn.querySelector(".menu-txt");

  /* 1. Menyraden: genomskinlig överst, mörk när man scrollat,
        göms vid scroll nedåt och kommer fram vid scroll uppåt. */
  if (bar) {
    let last = window.scrollY;
    const pad = () => { root.style.scrollPaddingTop = (bar.offsetHeight + 12) + "px"; };
    const update = () => {
      const y = window.scrollY;
      const open = bar.classList.contains("nav-open");
      bar.classList.toggle("solid", y > 24);
      if (!open) {
        if (y > last + 4 && y > bar.offsetHeight + 80) bar.classList.add("is-hidden");
        else if (y < last - 4 || y < bar.offsetHeight) bar.classList.remove("is-hidden");
      }
      if (Math.abs(y - last) > 4) last = y;
    };
    pad();
    update();
    window.addEventListener("resize", pad);
    window.addEventListener("scroll", update, { passive: true });
    bar.addEventListener("focusin", () => bar.classList.remove("is-hidden"));
  }

  /* 2. Mobilmenyn: öppna och stäng, Esc stänger, fokus till första länken. */
  if (bar && btn && nav) {
    const setOpen = (open, focusBtn) => {
      bar.classList.toggle("nav-open", open);
      btn.setAttribute("aria-expanded", String(open));
      if (label) label.textContent = open ? "Stäng" : "Meny";
      root.classList.toggle("nav-lock", open);
      if (open) {
        bar.classList.remove("is-hidden");
        const first = nav.querySelector("a");
        if (first) first.focus();
      } else if (focusBtn) {
        btn.focus();
      }
    };
    btn.addEventListener("click", () => setOpen(btn.getAttribute("aria-expanded") !== "true"));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && bar.classList.contains("nav-open")) setOpen(false, true);
    });
    // Om fönstret blir brett medan menyn är öppen: stäng den, annars låses scrollen.
    window.matchMedia("(min-width: 1000px)").addEventListener("change", (m) => { if (m.matches) setOpen(false); });
  }

  /* 3. Flytande "Boka bord" i mobilen: syns efter toppen, döljs när bokningsrutan syns. */
  const floatBtn = document.querySelector(".float-book");
  const top = document.querySelector(".hero, .page-head");
  const book = document.getElementById("boka");
  if (floatBtn && top && "IntersectionObserver" in window) {
    let pastTop = false, atBook = false;
    const show = () => floatBtn.classList.toggle("show", pastTop && !atBook);
    new IntersectionObserver(([e]) => { pastTop = !e.isIntersecting; show(); }).observe(top);
    if (book) new IntersectionObserver(([e]) => { atBook = e.isIntersecting; show(); }, { threshold: .15 }).observe(book);
  }

  /* 4. Årtal i sidfoten. */
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
