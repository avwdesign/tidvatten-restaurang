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
      // Säger till kategoriraden på menysidan om menyraden syns, så att de inte hamnar på varandra.
      root.classList.toggle("bar-on", y > 24 && !bar.classList.contains("is-hidden"));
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

  /* 4. "Öppet nu": räknas ut från öppettiderna i svensk tid. Minuter från midnatt;
        över 1440 betyder efter midnatt (fre och lör till 01.00). 0 = söndag. */
  const openEls = document.querySelectorAll("[data-open]");
  if (openEls.length) {
    const lunchKvall = [[690, 840], [1020, 1380]];
    const hours = { 2: lunchKvall, 3: lunchKvall, 4: lunchKvall, 5: [[690, 840], [1020, 1500]], 6: [[1020, 1500]] };
    const days = ["söndag", "måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag"];
    const fmt = (m) => String(Math.floor(m / 60) % 24).padStart(2, "0") + "." + String(m % 60).padStart(2, "0");
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Stockholm", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const get = (t) => (parts.find((p) => p.type === t) || {}).value;
    const d = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    const m = Number(get("hour")) * 60 + Number(get("minute"));
    let text = "";
    const today = hours[d] || [];
    const prev = hours[(d + 6) % 7] || [];
    const nowOpen = today.find(([s, e]) => m >= s && m < e);
    const late = prev.find(([, e]) => e > 1440 && m < e - 1440);
    if (nowOpen) text = "Öppet just nu, till " + fmt(nowOpen[1]);
    else if (late) text = "Öppet just nu, till " + fmt(late[1]);
    else {
      const later = today.find(([s]) => s > m);
      if (later) text = "Stängt just nu. Öppnar i dag kl. " + fmt(later[0]);
      else for (let i = 1; i <= 7; i++) {
        const n = hours[(d + i) % 7];
        if (n) { text = "Stängt just nu. Öppnar " + (i === 1 ? "i morgon" : days[(d + i) % 7]) + " kl. " + fmt(n[0][0]); break; }
      }
    }
    if (d >= 0 && text) openEls.forEach((el) => { el.textContent = text; el.hidden = false; });
  }

  /* 5. Menysidan: markera den del av menyn man läser i kategoriraden. */
  const catNav = document.querySelector(".cat-nav");
  if (catNav && "IntersectionObserver" in window) {
    const links = new Map([...catNav.querySelectorAll('a[href^="#"]')].map((a) => [a.getAttribute("href").slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const a = links.get(e.target.id);
        if (!a) return;
        links.forEach((l) => l.removeAttribute("aria-current"));
        a.setAttribute("aria-current", "true");
        if (catNav.scrollWidth > catNav.clientWidth) catNav.scrollTo({ left: a.offsetLeft - 16, behavior: "smooth" });
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
    links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* 6. Bokningsformulär (DEMO). Tiderna följer öppettiderna. Inget skickas:
        på en riktig sida byts submit-delen mot restaurangens bokningssystem. */
  const form = document.querySelector("[data-book]");
  if (form) {
    const done = document.querySelector("[data-book-done]");
    const err = form.querySelector("[data-book-error]");
    const date = form.querySelector("#b-datum");
    const dateMsg = document.getElementById("b-datum-msg");
    const times = form.querySelector("[data-times]");
    const dateHint = dateMsg.textContent;
    const lunch = ["11.30", "12.00", "12.30", "13.00"];
    const dinner = ["17.00", "17.30", "18.00", "18.30", "19.00", "19.30", "20.00", "20.30", "21.00"];
    const late = ["21.30", "22.00"];
    /* 0 = söndag … 6 = lördag. Stängt måndag och söndag. */
    const slots = { 2: [lunch, dinner], 3: [lunch, dinner], 4: [lunch, dinner], 5: [lunch, dinner.concat(late)], 6: [[], dinner.concat(late)] };
    const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const today = new Date();
    const max = new Date(); max.setDate(max.getDate() + 60);
    date.min = iso(today);
    date.max = iso(max);
    const parse = (v) => { const p = v.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); };
    const nowMin = () => today.getHours() * 60 + today.getMinutes();
    const toMin = (t) => { const p = t.split("."); return +p[0] * 60 + +p[1]; };

    const renderTimes = () => {
      times.textContent = "";
      date.removeAttribute("aria-invalid");
      dateMsg.textContent = dateHint;
      if (!date.value) {
        times.innerHTML = '<p class="hint">Välj ett datum först, så visas lediga tider.</p>';
        return;
      }
      const d = parse(date.value);
      const day = slots[d.getDay()];
      if (!day) {
        date.setAttribute("aria-invalid", "true");
        dateMsg.textContent = "Vi har stängt måndag och söndag. Välj en annan dag.";
        times.innerHTML = '<p class="hint">Inga tider den dagen.</p>';
        return;
      }
      const isToday = date.value === iso(new Date());
      let count = 0;
      [["Lunch", day[0]], ["Middag", day[1]]].forEach(([name, list]) => {
        const free = list.filter((t) => !isToday || toMin(t) > nowMin() + 30);
        if (!free.length) return;
        const g = document.createElement("p");
        g.className = "group";
        g.textContent = name;
        times.appendChild(g);
        free.forEach((t) => {
          const l = document.createElement("label");
          l.innerHTML = '<input type="radio" name="tid" value="' + t + '"><span>' + t + "</span>";
          times.appendChild(l);
          count++;
        });
      });
      if (!count) times.innerHTML = '<p class="hint">Inga fler tider i dag. Välj en annan dag.</p>';
    };
    /* Börja på närmaste dag med lediga tider, så tiderna syns direkt. */
    const setDefault = () => {
      const x = new Date();
      for (let i = 0; i < 8; i++) {
        date.value = iso(x);
        renderTimes();
        if (times.querySelector("input")) return;
        x.setDate(x.getDate() + 1);
      }
    };
    setDefault();
    date.addEventListener("change", renderTimes);
    date.addEventListener("input", renderTimes);

    const fail = (msg, el) => {
      err.textContent = msg;
      err.hidden = false;
      if (el) { el.setAttribute("aria-invalid", "true"); el.focus(); }
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      err.hidden = true;
      form.querySelectorAll("[aria-invalid]").forEach((el) => { if (el !== date) el.removeAttribute("aria-invalid"); });
      if (form.webbplats.value) return; /* honeypot ifylld = robot */
      const f = form.elements;
      if (!date.value) return fail("Välj ett datum.", date);
      if (!slots[parse(date.value).getDay()]) return fail("Vi har stängt den dagen. Välj tisdag–lördag.", date);
      const tid = form.querySelector('input[name="tid"]:checked');
      if (!tid) { const first = times.querySelector("input"); return fail("Välj en tid.", first); }
      if (!f.namn.value.trim()) return fail("Skriv ditt namn.", f.namn);
      if (f.tel.value.replace(/\D/g, "").length < 7) return fail("Skriv ett mobilnummer så vi kan nå dig.", f.tel);
      if (!f.epost.checkValidity() || !f.epost.value) return fail("Skriv en giltig e-postadress.", f.epost);

      const guests = form.querySelector('input[name="antal"]:checked').value;
      const dayText = new Intl.DateTimeFormat("sv-SE", { weekday: "long", day: "numeric", month: "long" }).format(parse(date.value));
      done.querySelector("[data-done-name]").textContent = f.namn.value.trim().split(" ")[0];
      done.querySelector("[data-done-date]").textContent = dayText.charAt(0).toUpperCase() + dayText.slice(1);
      done.querySelector("[data-done-time]").textContent = "kl. " + tid.value;
      done.querySelector("[data-done-guests]").textContent = guests + (guests === "1" ? " person" : " personer");
      done.querySelector("[data-done-mail]").textContent = f.epost.value;
      form.hidden = true;
      done.hidden = false;
      done.focus();
    });

    done.querySelector("[data-book-again]").addEventListener("click", () => {
      form.reset();
      setDefault();
      done.hidden = true;
      form.hidden = false;
      form.querySelector("input").focus();
    });
  }

  /* 7. Årtal i sidfoten. */
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
