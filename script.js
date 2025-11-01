/* script.js — cleaned version (theme toggle removed), defensive selectors, Chart.js in green palette */

(() => {
  // helpers
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const on = (el, ev, fn) => {
    if (!el) return;
    el.addEventListener(ev, fn);
  };
  const fmtIDR = (v) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
    }).format(v || 0);

  // year footer
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // demo data (kept simple)
  const ledgers = [
    {
      id: 1,
      name: "Ester's Bakery",
      type: "Kuliner",
      revenue: 1800000,
      expense: 1200000,
    },
    {
      id: 2,
      name: "Toko Rafa",
      type: "Retail",
      revenue: 2500000,
      expense: 900000,
    },
    {
      id: 3,
      name: "HiTechStore",
      type: "Teknologi",
      revenue: 4500000,
      expense: 400000,
    },
  ];
  const statData = [
    { month: "Apr", totalRevenue: 3500000 },
    { month: "May", totalRevenue: 4200000 },
    { month: "Jun", totalRevenue: 4800000 },
    { month: "Jul", totalRevenue: 5200000 },
    { month: "Aug", totalRevenue: 6000000 },
  ];
  let finances = [
    { id: 1, desc: "Penjualan", type: "income", amount: 150000 },
    { id: 2, desc: "Beli bahan", type: "expense", amount: 40000 },
  ];
  const chatSeed = [
    {
      from: "ai",
      text: "Halo! Saya konsultan finansial Anda! — Apa yang bisa saya bantu?",
    },
  ];

  // page elements (may be missing in simplified HTML — that's fine)
  const pages = {
    home: $("#page-home"),
    login: $("#page-login"),
    register: $("#page-register"),
    umkm: $("#page-umkm"),
    investor: $("#page-investor"),
  };

  function showPage(name) {
    Object.values(pages).forEach((p) => {
      if (p) p.classList.remove("page-active");
    });
    if (pages[name]) pages[name].classList.add("page-active");
    Object.entries(pages).forEach(([k, el]) => {
      if (el) el.setAttribute("aria-hidden", k !== name);
    });
    try {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {}
  }

  // header controls (defensive)
  const btnSignin = $("#btn-signin") || $(".logout-btn"); // try old id then fallback to simplified button
  const homeSignin = $("#home-signin");
  // NOTE: theme toggle removed on purpose (no themeToggle variable/listener)

  // login/register elements (may be missing in simpler markup)
  const roleRow = $("#role-row");
  const loginFields = $("#login-fields");
  const loginForm = $("#login-form");
  const loginBack = $("#login-back");
  const gotoRegister = $("#goto-register");

  const roleRowReg = $("#role-row-register");
  const registerFields = $("#register-fields");
  const registerForm = $("#register-form");
  const registerBack = $("#register-back");

  // dashboard elements (defensive)
  const umkmUserEl = $("#umkm-user");
  const invUserEl = $("#inv-user");
  const umkmCatalog = $("#umkm-catalog");
  const finList = $("#fin-list");
  const finForm = $("#fin-form");
  const umkmChartCanvas = $("#umkmChart");
  const invChartCanvas = $("#invChart");
  const invTypeSel = $("#inv-type");
  const invListEl = $("#inv-list");
  const invReportEl = $("#inv-report");
  const invScoreEl = $("#inv-score");
  const invRoiEl = $("#inv-roi");
  const invListedEl = $("#inv-listed");

  // charts placeholders
  let umkmChartObj = null;
  let invChartObj = null;

  // session (from localStorage)
  let session = JSON.parse(localStorage.getItem("rkd_session") || "null");

  // header signin behavior
  function updateHeaderForSession() {
    if (!btnSignin) return;
    if (session) {
      // show logout behavior on same button if possible
      btnSignin.textContent =
        btnSignin.tagName === "BUTTON" ? "Keluar" : "Keluar";
      btnSignin.onclick = () => {
        localStorage.removeItem("rkd_session");
        session = null;
        updateHeaderForSession();
        showPage("home");
      };
    } else {
      // fallback: if there is a login button, open login page
      if (btnSignin.tagName === "BUTTON") btnSignin.textContent = "Masuk";
      btnSignin.onclick = () => showPage("login");
    }
  }
  updateHeaderForSession();

  if (homeSignin) on(homeSignin, "click", () => showPage("login"));

  // login fields injection
  function injectLoginFields(role) {
    loginFields.innerHTML = "";
    if (role === "umkm") {
      loginFields.innerHTML = `
          <input name="Username" placeholder="Nama akun pemilik UMKM" required>
          <input name="Password" placeholder="Kata Sandi" required>
      `;
    } else {
      loginFields.innerHTML = `
          <input name="investorName" placeholder="Nama akun pemilik Investor" required>
          <input name="Password" placeholder="Kata Sandi">
        `;
    }
    loginFields.style.gridTemplateColumns = "1fr";
  }

  function injectRegisterFields(role) {
    if (!registerFields) return;
    registerFields.innerHTML = "";
    if (role === "umkm") {
      registerFields.innerHTML = `
          <input name="reg_fullname" placeholder="Nama pemilik" required>
          <input name="reg_businessName" placeholder="Nama UMKM / Toko" required>
          <input name="reg_businessType" placeholder="Jenis UMKM (mis. Kuliner)" required>
          <input name="reg_phone" placeholder="No. telepon (opsional)">
          <input name="reg_email" placeholder="Email (opsional)">
          <input name="reg_password" type="password" placeholder="Kata Sandi" required>
        `;
    } else {
      registerFields.innerHTML = `
          <input name="reg_investorName" placeholder="Nama investor / perusahaan" required>
          <input name="reg_company" placeholder="Perusahaan (opsional)">
          <select name="reg_interestType" required>
            <option value="">Minat: pilih jenis UMKM</option>
            <option value="Kuliner">Kuliner</option>
            <option value="Retail">Retail</option>
            <option value="Teknologi">Teknologi</option>
          </select>
          <input name="reg_contact" placeholder="Email atau telepon">
          <input name="reg_password" type="password" placeholder="Kata Sandi" required>
        `;
    }
  }

  // role pill handlers
  if (roleRow) {
    on(roleRow, "click", (e) => {
      const label = e.target.closest("label");
      if (!label) return;
      const input = label.querySelector('input[type="radio"]');
      if (input) {
        input.checked = true;
        injectLoginFields(input.value);
      }
    });
  }
  if (roleRowReg) {
    on(roleRowReg, "click", (e) => {
      const label = e.target.closest("label");
      if (!label) return;
      const input = label.querySelector('input[type="radio"]');
      if (input) {
        input.checked = true;
        injectRegisterFields(input.value);
      }
    });
  }

  // login submit
  if (loginForm) {
    on(loginForm, "submit", (ev) => {
      ev.preventDefault();
      const chosen = document.querySelector('input[name="roleChoice"]:checked');
      if (!chosen) {
        alert("Pilih peran terlebih dahulu.");
        return;
      }
      const fd = new FormData(loginForm);
      const payload = {};
      for (const [k, v] of fd.entries()) payload[k] = v;
      session = { role: chosen.value, profile: payload };
      localStorage.setItem("rkd_session", JSON.stringify(session));
      updateHeaderForSession();
      if (session.role === "umkm") {
        if (umkmUserEl)
          umkmUserEl.textContent =
            payload.businessName || payload.fullname || "Pelaku UMKM";
        initUMKM();
        showPage("umkm");
      } else {
        if (invUserEl)
          invUserEl.textContent =
            payload.investorName || payload.company || "Investor";
        initInvestor();
        showPage("investor");
      }
    });
  }

  if (loginBack) on(loginBack, "click", () => showPage("home"));
  if (gotoRegister)
    on(gotoRegister, "click", () => {
      const chosen = document.querySelector('input[name="roleChoice"]:checked');
      showPage("register");
      if (chosen) {
        const regInput = document.querySelector(
          input[(name = "regRole")][(value = "${chosen.value}")]
        );
        if (regInput) {
          regInput.checked = true;
          injectRegisterFields(chosen.value);
        }
      }
    });

  // register submit
  if (registerForm) {
    on(registerForm, "submit", (ev) => {
      ev.preventDefault();
      const chosen = document.querySelector('input[name="regRole"]:checked');
      if (!chosen) {
        alert("Pilih peran untuk pendaftaran.");
        return;
      }
      const fd = new FormData(registerForm);
      const payload = {};
      for (const [k, v] of fd.entries()) payload[k] = v;
      const users = JSON.parse(localStorage.getItem("rkd_users") || "[]");
      users.push({ id: Date.now(), role: chosen.value, profile: payload });
      localStorage.setItem("rkd_users", JSON.stringify(users));
      session = { role: chosen.value, profile: payload };
      localStorage.setItem("rkd_session", JSON.stringify(session));
      updateHeaderForSession();
      if (session.role === "umkm") {
        if (umkmUserEl)
          umkmUserEl.textContent =
            payload.reg_businessName || payload.reg_fullname || "Pelaku UMKM";
        initUMKM();
        showPage("umkm");
      } else {
        if (invUserEl)
          invUserEl.textContent =
            payload.reg_investorName || payload.reg_company || "Investor";
        initInvestor();
        showPage("investor");
      }
    });
  }
  if (registerBack) on(registerBack, "click", () => showPage("login"));

  // reveal small animation (defensive)
  function reveal() {
    $$(".feature-card, .panel-head, .hero-card, .auth-card").forEach((el) => {
      if (el) {
        el.style.opacity = 1;
        el.style.transform = "none";
      }
    });
  }

  // tabs helper
  function attachTabs(sidebarSelector, mainSelector) {
    const sidebar = document.querySelector(sidebarSelector);
    if (!sidebar) return;
    const items = Array.from(sidebar.querySelectorAll(".menu-item"));
    items.forEach((btn) => {
      on(btn, "click", () => {
        items.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const tab = btn.dataset.tab;
        const panels = Array.from(
          document.querySelectorAll(mainSelector + " .tab-panel")
        );
        panels.forEach((p) => p.classList.remove("tab-visible"));
        const target = document.getElementById(tab);
        if (target) {
          target.classList.add("tab-visible");
          target.style.opacity = 0;
          target.style.transform = "translateY(12px)";
          setTimeout(() => {
            target.style.opacity = 1;
            target.style.transform = "translateY(0)";
          }, 40);
        }
      });
    });
  }

  // ---------------- UMKM ----------------
  function initUMKM() {
    attachTabs("#umkm-sidebar", "#page-umkm");

    // catalog sample
    const items = [
      { id: 1, name: "Nastar", price: 45000, stock: 50 },
      { id: 2, name: "Kastangel", price: 50000, stock: 30 },
      { id: 3, name: "Snack", price: 5000, stock: 80 },
      { id: 4, name: "Lemper", price: 3000, stock: 15 },
      { id: 5, name: "Klepon", price: 3000, stock: 10 },
      { id: 6, name: "Snack Box", price: 20000, stock: 24 },
      { id: 1, name: "Paket Kue Kering", price: 150000, stock: 50 },
      { id: 2, name: "Paket Kue Basah", price: 50000, stock: 30 },
      { id: 3, name: "Cookies", price: 5000, stock: 80 },
      { id: 4, name: "Dadar Gulung", price: 3000, stock: 15 },
    ];
    if (umkmCatalog) {
      umkmCatalog.innerHTML = items
        .map(
          (it) =>
            '<div class="catalog-item"><div class="name">' +
            it.name +
            '</div><div class="meta">' +
            fmtIDR(it.price) +
            " •        " +
            "Stock      " +
            it.stock +
            "</div></div>"
        )
        .join("");
    }

    // chart (green palette)
    if (umkmChartCanvas && typeof Chart !== "undefined") {
      try {
        const ctx = umkmChartCanvas.getContext("2d");
        const labels = statData.map((s) => s.month);
        const data = statData.map((s) => s.totalRevenue);
        if (umkmChartObj) umkmChartObj.destroy();
        umkmChartObj = new Chart(ctx, {
          type: "line",
          data: {
            labels,
            datasets: [
              {
                label: "Penjualan",
                data,
                borderColor: "rgba(47,133,90,0.95)",
                backgroundColor: "rgba(47,133,90,0.12)",
                fill: true,
                tension: 0.3,
              },
            ],
          },
          options: {
            responsive: true,
            plugins: { legend: { display: false } },
          },
        });
      } catch (e) {
        console.warn("Chart error", e);
      }
    }

    // finances
    renderFinances();
    if (finForm) {
      on(finForm, "submit", (e) => {
        e.preventDefault();
        const fd = new FormData(finForm);
        finances.push({
          id: Date.now(),
          desc: fd.get("desc"),
          type: fd.get("type"),
          amount: Number(fd.get("amount") || 0),
        });
        renderFinances();
        finForm.reset();
      });
    }

    attachChat("#umkm-chat", "#umkm-chat-input", "#umkm-chat-send", "umkm");

    const umkmLogout = $("#umkm-logout");
    if (umkmLogout)
      on(umkmLogout, "click", () => {
        localStorage.removeItem("rkd_session");
        session = null;
        updateHeaderForSession();
        showPage("home");
      });
  }

  function renderFinances() {
    if (!finList) return;
    finList.innerHTML = finances
      .map(
        (f) =>
          '<div class="fin-item"><div><strong>' +
          f.desc +
          '</strong><div class="small">' +
          f.type +
          "</div></div><div>" +
          fmtIDR(f.amount) +
          "</div></div>"
      )
      .join("");
  }

  // ---------------- INVESTOR ----------------
  function initInvestor() {
    attachTabs("#inv-sidebar", "#page-investor");

    const types = Array.from(new Set(ledgers.map((l) => l.type)));
    if (invTypeSel) {
      invTypeSel.innerHTML =
        '<option value="">Semua jenis</option>' +
        types
          .map((t) => '<option value="' + t + '">' + t + "</option>")
          .join("");
    }

    if (invListEl) {
      invListEl.innerHTML = ledgers
        .map(
          (l) =>
            '<div class="catalog-item"><div class="name">' +
            l.name +
            '</div><div class="meta">' +
            l.type +
            " • " +
            fmtIDR(l.revenue) +
            "</div></div>"
        )
        .join("");
    }

    if (invChartCanvas && typeof Chart !== "undefined") {
      try {
        const ctx = invChartCanvas.getContext("2d");
        const labels = statData.map((s) => s.month);
        const data = statData.map((s) => s.totalRevenue);
        if (invChartObj) invChartObj.destroy();
        invChartObj = new Chart(ctx, {
          type: "bar",
          data: {
            labels,
            datasets: [
              {
                label: "Volume",
                data,
                backgroundColor: "rgba(47,133,90,0.85)",
              },
            ],
          },
          options: {
            responsive: true,
            plugins: { legend: { display: false } },
          },
        });
      } catch (e) {
        console.warn("Chart error", e);
      }
    }

    if (invReportEl) {
      const top = ledgers
        .slice()
        .sort((a, b) => b.revenue - b.expense - (a.revenue - a.expense))
        .slice(0, 3);
      invReportEl.innerHTML =
        '<div class="small muted">Top UMKM (potensi margin)</div>' +
        top
          .map(
            (t) =>
              '<div class="fin-item"><div>' +
              t.name +
              "</div><div>" +
              fmtIDR(t.revenue - t.expense) +
              "</div></div>"
          )
          .join("");
    }

    if (invScoreEl)
      invScoreEl.textContent = Math.round(60 + Math.random() * 30) + "%";
    if (invRoiEl)
      invRoiEl.textContent = Math.round(8 + Math.random() * 18) + "%";
    if (invListedEl) invListedEl.textContent = ledgers.length;

    attachChat("#inv-chat", "#inv-chat-input", "#inv-chat-send", "investor");

    const invLogout = $("#inv-logout");
    if (invLogout)
      on(invLogout, "click", () => {
        localStorage.removeItem("rkd_session");
        session = null;
        updateHeaderForSession();
        showPage("home");
      });
  }

  // investor filter
  const invFilterBtn = $("#inv-filter");
  if (invFilterBtn)
    on(invFilterBtn, "click", () => {
      const val = $("#inv-type").value;
      if (!val) {
        if (invListEl)
          invListEl.innerHTML =
            '<div class="small muted">Pilih jenis untuk memfilter.</div>';
        return;
      }
      const list = ledgers.filter((l) => l.type === val);
      if (!list.length)
        invListEl.innerHTML =
          '<div class="small muted">Tidak ada UMKM untuk jenis ini.</div>';
      else
        invListEl.innerHTML = list
          .map(
            (l) =>
              '<div class="catalog-item"><div class="name">' +
              l.name +
              '</div><div class="meta">' +
              fmtIDR(l.revenue) +
              "</div></div>"
          )
          .join("");
    });

  // ---------------- Chat (mock typing) ----------------
  function attachChat(boxSel, inputSel, btnSel, role) {
    const box = document.querySelector(boxSel);
    const input = document.querySelector(inputSel);
    const btn = document.querySelector(btnSel);
    if (!box) return;
    box.innerHTML = chatSeed
      .map((m) => '<div class="msg ai">' + m.text + "</div>")
      .join("");
    if (btn)
      on(btn, "click", () => {
        const t = input.value.trim();
        if (!t) return;
        box.insertAdjacentHTML(
          "beforeend",
          '<div class="msg user">' + t + "</div>"
        );
        input.value = "";
        box.scrollTop = box.scrollHeight;
        const reply =
          role === "umkm"
            ? 'Saran: 1.Anda bisa memberikan promo paket penjualan nasgor+esteh=Rp.15.000. (Berdasarkan: "' +
              t.slice(0, 80) +
              '")'
            : 'Saran investor: 1.Bidang yang sedang mengalami pertumbuhan cepat saat ini adalah teknologi. (Berdasarkan: "' +
              t.slice(0, 80) +
              '")';
        const container = document.createElement("div");
        container.className = "msg ai";
        box.appendChild(container);
        box.scrollTop = box.scrollHeight;
        let i = 0;
        const speed = 10 + Math.min(30, t.length * 2);
        const timer = setInterval(() => {
          i++;
          container.textContent = reply.slice(0, i);
          box.scrollTop = box.scrollHeight;
          if (i >= reply.length) clearInterval(timer);
        }, speed);
      });
    if (input)
      on(input, "keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          if (btn) btn.click();
        }
      });
  }

  // ---------------- Sidebar collapsible toggles (simple)
  const sbToggleUmkm = $("#sidebar-toggle-umkm");
  if (sbToggleUmkm)
    on(sbToggleUmkm, "click", () => {
      const sb = $("#umkm-sidebar");
      if (!sb) return;
      sb.classList.toggle("collapsed");
    });
  const sbToggleInv = $("#sidebar-toggle-inv");
  if (sbToggleInv)
    on(sbToggleInv, "click", () => {
      const sb = $("#inv-sidebar");
      if (!sb) return;
      sb.classList.toggle("collapsed");
    });

  // ---------------- Init ----------------
  function init() {
    reveal();
    const sess = JSON.parse(localStorage.getItem("rkd_session") || "null");
    if (sess) {
      session = sess;
      updateHeaderForSession();
      if (sess.role === "umkm") {
        if (umkmUserEl)
          umkmUserEl.textContent =
            sess.profile.businessName || sess.profile.fullname || "Pelaku UMKM";
        initUMKM();
        showPage("umkm");
      } else {
        if (invUserEl)
          invUserEl.textContent =
            sess.profile.investorName || sess.profile.company || "Investor";
        initInvestor();
        showPage("investor");
      }
    } else {
      showPage("home");
    }
    $$('.role-pill input[type="radio"]').forEach((r) => (r.checked = false));
  }

  init();
})();
