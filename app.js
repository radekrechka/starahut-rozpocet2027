(() => {
  "use strict";

  const data = window.BUDGET_DATA;
  const el = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>'"]/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
  })[char]);

  if (!data || !data.meta || !data.totals || !Array.isArray(data.income) || !Array.isArray(data.expenses)) {
    const error = el("app-error");
    error.hidden = false;
    error.innerHTML = "<h2>Rozpočet se nepodařilo načíst</h2><p>Zkontrolujte, zda je soubor <strong>data.js</strong> dostupný a obsahuje platná rozpočtová data.</p>";
    document.querySelectorAll(".view-panel").forEach((panel) => { panel.hidden = true; });
    return;
  }

  const palette = ["#1976a3", "#16847b", "#d29d35", "#7b6cad", "#c85c57", "#5c8f63", "#a05b85", "#657b83"];
  const state = { view: "overview", type: "income", query: "", category: "all", sort: "code-asc", unit: "thousands", investmentUnit: "thousands" };
  const whole = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });
  const decimal = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 0, maximumFractionDigits: 1 });
  const integer = new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 0 });

  const incomeParagraphNames = {
    2321: "Odvádění a čištění odpadních vod", 3314: "Knihovna", 3392: "Kulturní zařízení",
    3612: "Bytové hospodářství", 3635: "Územní plánování", 3725: "Využívání a zneškodňování komunálních odpadů",
    6171: "Činnost místní správy", 6310: "Finanční operace", 6330: "Převody vlastním fondům",
  };

  const glossary = {
    "Rozpočet obce": "Plán příjmů, výdajů a financování obce pro konkrétní rozpočtový rok.",
    "Příjmy": "Peníze, které obec v rozpočtovém roce očekává, například z daní, poplatků, majetku nebo dotací.",
    "Výdaje": "Peníze určené na provoz obce, veřejné služby, opravy, investice a další úkoly obce.",
    "Provozní výdaje": "Běžné výdaje na každodenní fungování obce a poskytování služeb.",
    "Kapitálové výdaje": "Výdaje na pořízení nebo zhodnocení dlouhodobého majetku; v aplikaci jsou označovány také jako investice.",
    "Přebytek rozpočtu": "Stav, kdy rozpočtované příjmy převyšují rozpočtované výdaje.",
    "Schodek rozpočtu": "Stav, kdy rozpočtované výdaje převyšují rozpočtované příjmy.",
    "Financování": "Operace, které kryjí schodek nebo využívají přebytek, například změna peněžních zůstatků či splácení jistiny úvěru.",
    "Splátka jistiny úvěru": "Splacení části vypůjčené částky bez úroku. V rozpočtové skladbě patří do financování, nikoli do výdajů.",
    "Rozpočtové opatření": "Schválená změna rozpočtu provedená v průběhu roku.",
    "Schválený rozpočet": "Rozpočet přijatý zastupitelstvem jako výchozí plán pro rozpočtový rok.",
    "Upravený rozpočet": "Schválený rozpočet změněný všemi dosud přijatými rozpočtovými opatřeními.",
    "Skutečné čerpání": "Skutečně dosažené příjmy a uskutečněné výdaje; tato aplikace je v této etapě nezobrazuje.",
    "Rozpočtový paragraf": "Členění příjmů a výdajů podle účelu nebo oblasti veřejné správy.",
    "Rozpočtová položka": "Podrobnější třídění příjmů, výdajů a financování podle jejich ekonomického druhu.",
  };

  function amountText(value, unit = "thousands") {
    if (unit === "czk") return `${whole.format(value * 1000)} Kč`;
    if (unit === "millions") return `${decimal.format(value / 1000)} mil. Kč`;
    return `${whole.format(value)} tis. Kč`;
  }

  const millionText = (value) => amountText(value, "millions");
  const percentValue = (value, total) => total ? (value / total) * 100 : null;
  const percentText = (value, total) => {
    const percentage = percentValue(value, total);
    return percentage == null ? "nelze vyjádřit" : `${decimal.format(percentage)} %`;
  };

  function setupHeader() {
    const years = data.meta.availableYears?.length ? data.meta.availableYears : [data.meta.year];
    el("year-select").innerHTML = years.map((year) => `<option value="${escapeHtml(year)}"${year === data.meta.year ? " selected" : ""}>${escapeHtml(year)}</option>`).join("");
    el("year-select").disabled = years.length === 1;
    el("year-select").title = years.length === 1 ? "V aplikaci jsou zatím dostupná pouze data pro rok 2027." : "";
  }

  function renderKpis() {
    const investments = data.expenses.filter((row) => row.kind === "Kapitálové výdaje").reduce((sum, row) => sum + row.amount, 0);
    const balance = data.totals.balance;
    const cards = [
      { label: "Celkové příjmy", value: data.totals.income, color: "#1976a3", tint: "#dceff6", target: "income" },
      { label: "Celkové výdaje", value: data.totals.expenses, color: "#c85c57", tint: "#f6dfdd", target: "expenses" },
      { label: balance >= 0 ? "Přebytek rozpočtu" : "Schodek rozpočtu", value: Math.abs(balance), color: "#16847b", tint: "#dff3ef" },
      { label: "Plánované investice", value: investments, color: "#d29d35", tint: "#fbefd2", target: "investments" },
    ];
    el("kpi-grid").innerHTML = cards.map((card) => `
      <article class="kpi-card" style="--card-color:${card.color};--card-tint:${card.tint}">
        <p class="kpi-label">${card.label}</p><p class="kpi-value">${millionText(card.value)}</p>
        ${card.target ? `<button class="card-link" type="button" data-open-view="${card.target}">Zobrazit detail <span aria-hidden="true">→</span></button>` : `<p class="kpi-sub">${amountText(card.value)}</p>`}
      </article>`).join("");
    const relation = balance >= 0 ? "Příjmy jsou vyšší než výdaje" : "Výdaje jsou vyšší než příjmy";
    el("balance-callout").innerHTML = `<span class="balance-icon" aria-hidden="true">${balance >= 0 ? "+" : "−"}</span><div><strong>${relation} o ${millionText(Math.abs(balance))}.</strong><p>Jde o ${percentText(Math.abs(balance), data.totals.income)} celkových příjmů. Financování a splácení jistin úvěrů se vykazuje samostatně a není součástí tohoto rozdílu.</p></div>`;
  }

  function renderIncomeComposition() {
    const total = data.totals.income;
    let cursor = 0;
    const stops = data.incomeCategories.map((item, index) => {
      const start = cursor; cursor += percentValue(item.amount, total) || 0;
      return `${palette[index % palette.length]} ${start}% ${cursor}%`;
    });
    el("income-donut").style.background = `conic-gradient(${stops.join(",")})`;
    el("income-donut").setAttribute("aria-label", `Odkud obec získává peníze. Celkem ${millionText(total)}.`);
    el("income-donut").innerHTML = `<div class="donut-center"><strong>${millionText(total)}</strong><span>celkové příjmy</span></div>`;
    el("income-legend").innerHTML = data.incomeCategories.map((item, index) => `
      <button class="legend-row" type="button" data-detail-category="${escapeHtml(item.name)}" data-detail-type="income">
        <span class="legend-swatch" style="background:${palette[index % palette.length]}"></span><span class="legend-name">${escapeHtml(item.name)}</span>
        <span class="legend-value">${millionText(item.amount)}</span><span class="legend-share">${percentText(item.amount, total)} příjmů</span>
      </button>`).join("");
  }

  function renderExpenseBars() {
    const items = data.expenseCategories.slice(0, 8);
    const max = items[0]?.amount || 1;
    el("expense-bars").innerHTML = items.map((item) => `
      <button class="bar-button" type="button" data-detail-category="${escapeHtml(item.name)}" data-detail-type="expenses">
        <span class="bar-name">${escapeHtml(item.name)}</span><span class="bar-track"><span class="bar-fill" style="--width:${(item.amount / max) * 100}%"></span></span>
        <span class="bar-value">${millionText(item.amount)} <small>(${percentText(item.amount, data.totals.expenses)})</small></span>
      </button>`).join("");
  }

  function renderExpenseKinds() {
    const labels = { "Běžné výdaje": "Provozní výdaje", "Kapitálové výdaje": "Investice" };
    el("expense-kind-bars").innerHTML = data.expenseKinds.map((item, index) => `
      <div class="kind-row"><div class="kind-label"><span>${labels[item.name] || escapeHtml(item.name)}</span><strong>${millionText(item.amount)} (${percentText(item.amount, data.totals.expenses)})</strong></div>
      <div class="kind-track"><div class="kind-fill" style="--width:${percentValue(item.amount, data.totals.expenses) || 0}%;--fill:${palette[index % palette.length]}"></div></div></div>`).join("");
  }

  function renderFinancing() {
    const items = data.financing || [];
    el("financing-content").innerHTML = `<p class="financing-value">${millionText(Math.abs(data.totals.financing))}</p><p class="financing-text">Financování je vedeno odděleně od rozpočtových příjmů a výdajů.</p>${items.map((item) => `<p class="financing-item"><span>Položka ${escapeHtml(item.item)}: ${escapeHtml(item.name)}</span><strong>${amountText(item.amount)}</strong></p>`).join("")}`;
  }

  function renderTopItems() {
    const combined = [
      ...data.income.map((item) => ({ ...item, side: "Příjem", target: "income" })),
      ...data.expenses.map((item) => ({ ...item, side: "Výdaj", target: "expenses" })),
    ].sort((a, b) => b.amount - a.amount).slice(0, 8);
    el("top-items").innerHTML = combined.map((item, index) => `<button class="top-item" type="button" data-detail-category="${escapeHtml(item.category)}" data-detail-type="${item.target}"><span class="top-rank">${index + 1}</span><span class="top-name"><strong>${escapeHtml(item.name)}</strong><span>${item.side}, položka ${escapeHtml(item.item)}</span></span><span class="top-amount">${amountText(item.amount)}</span></button>`).join("");
  }

  function detailRows() { return state.type === "income" ? data.income : data.expenses; }
  function detailCategories() { return state.type === "income" ? data.incomeCategories : data.expenseCategories; }
  function paragraphName(row) {
    if (row.paragraph == null) return row.category;
    return state.type === "expenses" ? row.category : (incomeParagraphNames[row.paragraph] || row.category);
  }

  function renderDetailChart() {
    const categories = detailCategories();
    const total = state.type === "income" ? data.totals.income : data.totals.expenses;
    const max = categories[0]?.amount || 1;
    el("detail-chart-title").textContent = state.type === "income" ? "Odkud obec získává peníze" : "Na co obec peníze využívá";
    el("detail-chart").innerHTML = categories.map((item, index) => `
      <button class="category-chart-row${state.category === item.name ? " is-selected" : ""}" type="button" data-filter-category="${escapeHtml(item.name)}">
        <span class="category-chart-label"><span class="legend-swatch" style="background:${palette[index % palette.length]}"></span>${escapeHtml(item.name)}</span>
        <span class="category-chart-track"><span style="--width:${(item.amount / max) * 100}%;--fill:${palette[index % palette.length]}"></span></span>
        <strong>${amountText(item.amount, state.unit)} <small>${percentText(item.amount, total)}</small></strong>
      </button>`).join("");
  }

  function prepareDetailView() {
    const isIncome = state.type === "income";
    el("detail-title").textContent = isIncome ? "Příjmy" : "Výdaje";
    const total = isIncome ? data.totals.income : data.totals.expenses;
    el("detail-total").innerHTML = `<strong>${amountText(total, state.unit)}</strong><span>celková rozpočtovaná částka</span>`;
    const categories = [...new Set(detailRows().map((row) => row.category))].sort((a, b) => a.localeCompare(b, "cs"));
    el("category-select").innerHTML = `<option value="all">Všechny kategorie</option>${categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("")}`;
    state.category = categories.includes(state.category) ? state.category : "all";
    el("category-select").value = state.category;
    el("unit-select").value = state.unit;
    renderDetailChart();
    renderDetailTable();
  }

  function filteredRows() {
    const query = state.query.trim().toLocaleLowerCase("cs");
    return detailRows().filter((row) => {
      const categoryMatch = state.category === "all" || row.category === state.category;
      const haystack = `${row.name} ${row.category} ${paragraphName(row)} ${row.paragraph ?? ""} ${row.item ?? ""}`.toLocaleLowerCase("cs");
      return categoryMatch && (!query || haystack.includes(query));
    });
  }

  function groupedRows() {
    const rows = filteredRows();
    const groups = new Map();
    rows.forEach((row) => {
      const key = row.paragraph != null ? `p-${row.paragraph}` : `none-${row.category}`;
      if (!groups.has(key)) groups.set(key, { paragraph: row.paragraph ?? null, name: paragraphName(row), rows: [], amount: 0 });
      const group = groups.get(key); group.rows.push(row); group.amount += row.amount;
    });
    const compareRows = (a, b) => {
      if (state.sort === "amount-asc") return a.amount - b.amount;
      if (state.sort === "amount-desc") return b.amount - a.amount;
      if (state.sort === "name-asc") return a.name.localeCompare(b.name, "cs");
      return String(a.item).localeCompare(String(b.item), "cs", { numeric: true });
    };
    const result = [...groups.values()];
    result.forEach((group) => group.rows.sort(compareRows));
    result.sort((a, b) => {
      if (state.sort === "amount-asc") return a.amount - b.amount;
      if (state.sort === "amount-desc") return b.amount - a.amount;
      if (state.sort === "name-asc") return a.name.localeCompare(b.name, "cs");
      if (a.paragraph == null) return 1;
      if (b.paragraph == null) return -1;
      return Number(a.paragraph) - Number(b.paragraph);
    });
    return { rows, groups: result };
  }

  function renderDetailTable() {
    const { rows, groups } = groupedRows();
    const total = rows.reduce((sum, row) => sum + row.amount, 0);
    el("result-count").textContent = `${integer.format(groups.length)} skupin, ${integer.format(rows.length)} položek`;
    el("filtered-total").textContent = `Součet výběru: ${amountText(total, state.unit)}`;
    el("paragraph-groups").innerHTML = groups.map((group) => `
      <details class="paragraph-group"${state.query.trim() ? " open" : ""}>
        <summary class="paragraph-summary"><span class="paragraph-code"><span>${group.paragraph == null ? "Skupina" : "Paragraf"}</span><strong>${escapeHtml(group.paragraph ?? "Bez paragrafu")}</strong></span><span class="paragraph-name">${escapeHtml(group.name)}</span><span class="paragraph-count">${integer.format(group.rows.length)} položek</span><span class="paragraph-total">${amountText(group.amount, state.unit)}</span><span class="paragraph-chevron" aria-hidden="true"></span></summary>
        <div class="paragraph-items"><table class="budget-table"><thead><tr><th scope="col">Položka</th><th scope="col">Popis</th><th scope="col">Částka</th></tr></thead><tbody>${group.rows.map((row) => `<tr><td class="item-code">${escapeHtml(row.item)}</td><td>${escapeHtml(row.name)}</td><td class="item-amount">${amountText(row.amount, state.unit)}</td></tr>`).join("")}</tbody></table></div>
      </details>`).join("");
    el("empty-state").hidden = rows.length > 0;
    document.querySelector(".table-wrap").hidden = rows.length === 0;
  }

  function focusFilteredParagraphs() {
    const groups = [...el("paragraph-groups").querySelectorAll(".paragraph-group")];
    if (!groups.length) return;
    groups.forEach((group) => { group.open = true; });
    const first = groups[0];
    first.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
    first.querySelector("summary")?.focus({ preventScroll: true });
  }

  function renderInvestments() {
    const rows = data.expenses.filter((row) => row.kind === "Kapitálové výdaje").sort((a, b) => b.amount - a.amount);
    const total = rows.reduce((sum, row) => sum + row.amount, 0);
    el("investment-kpis").innerHTML = `
      <article class="kpi-card" style="--card-color:#d29d35;--card-tint:#fbefd2"><p class="kpi-label">Celkový objem investic</p><p class="kpi-value">${millionText(total)}</p><p class="kpi-sub">${amountText(total)}</p></article>
      <article class="kpi-card" style="--card-color:#1976a3;--card-tint:#dceff6"><p class="kpi-label">Podíl na celkových výdajích</p><p class="kpi-value">${percentText(total, data.totals.expenses)}</p><p class="kpi-sub">${integer.format(rows.length)} rozpočtových položek</p></article>`;
    el("investment-unit-select").value = state.investmentUnit;
    el("investment-list").innerHTML = rows.length ? rows.map((row, index) => `
      <article class="investment-item"><span class="top-rank">${index + 1}</span><div><h4>${escapeHtml(row.name)}</h4><p>${escapeHtml(row.category)} · paragraf ${escapeHtml(row.paragraph ?? "neuveden")} · položka ${escapeHtml(row.item)}</p><div class="investment-track"><span style="--width:${percentValue(row.amount, total) || 0}%"></span></div></div><div class="investment-value"><strong>${amountText(row.amount, state.investmentUnit)}</strong><span>${percentText(row.amount, total)} investic</span></div></article>`).join("") : "<p>Rozpočet neobsahuje žádné kapitálové výdajové položky.</p>";
  }

  function renderChanges() {
    const changes = data.budgetChanges || [];
    if (!changes.length) {
      el("changes-content").innerHTML = "<h3>Zatím nejsou načtena žádná rozpočtová opatření</h3><p>Rozpočtová opatření budou průběžně doplňována po jejich schválení a zpracování.</p>";
      return;
    }
    el("changes-content").innerHTML = `<div class="changes-table-wrap"><table class="changes-table"><thead><tr><th>Opatření</th><th>Datum</th><th>Popis</th><th>Změna</th><th>Částka po změně</th></tr></thead><tbody>${changes.map((change) => `<tr><td>${escapeHtml(change.number)}</td><td>${escapeHtml(change.approvedAt)}</td><td>${escapeHtml(change.description)}</td><td>${amountText(change.changeAmount, "thousands")}</td><td>${amountText(change.amountAfter, "thousands")}</td></tr>`).join("")}</tbody></table></div>`;
  }

  function renderAbout() {
    const fields = [
      ["Rozpočtový rok", data.meta.year],
      ["Datum schválení", data.meta.approvalDate], ["Číslo usnesení zastupitelstva", data.meta.resolutionNumber],
      ["Datum poslední aktualizace dat", data.meta.dataUpdatedAt], ["Zpracovatel", data.meta.preparedBy],
    ].filter(([, value]) => value !== null && value !== undefined && value !== "");
    el("budget-identification").innerHTML = fields.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("");
    const documents = (data.meta.officialDocuments || []).filter((document) => /^https:\/\//.test(document.url || ""));
    el("documents-panel").hidden = documents.length === 0;
    el("official-documents").innerHTML = documents.map((document) => `<li><a href="${escapeHtml(document.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(document.name)} <span class="visually-hidden">(otevře se v novém okně)</span></a></li>`).join("");
    el("glossary").innerHTML = Object.entries(glossary).map(([term, definition]) => `<details><summary>${escapeHtml(term)}</summary><p>${escapeHtml(definition)}</p></details>`).join("");
    if (data.meta.dataUpdatedAt) {
      el("footer-updated").hidden = false;
      el("footer-updated").textContent = `Data naposledy aktualizována: ${data.meta.dataUpdatedAt}.`;
    }
  }

  function setView(view, category = "all") {
    state.view = view;
    document.querySelectorAll(".nav-tab").forEach((button) => {
      const active = button.dataset.view === view;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
      button.tabIndex = active ? 0 : -1;
    });
    document.querySelectorAll(".view-panel").forEach((panel) => { panel.hidden = true; });
    if (view === "income" || view === "expenses") {
      state.type = view; state.category = category; state.query = ""; el("search-input").value = "";
      el("detail-view").hidden = false; prepareDetailView();
    } else {
      const panel = el(`${view}-view`) || el("overview-view");
      panel.hidden = false;
      if (view === "investments") renderInvestments();
    }
    if (history.replaceState) history.replaceState(null, "", `#${view}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if ((view === "income" || view === "expenses") && category !== "all") {
      requestAnimationFrame(() => requestAnimationFrame(focusFilteredParagraphs));
    }
  }

  function exportCsv() {
    const rows = filteredRows();
    const quote = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = [["Kategorie", "Paragraf", "Položka", "Popis", "Částka v tis. Kč"], ...rows.map((row) => [row.category, row.paragraph ?? "", row.item, row.name, row.amount])].map((row) => row.map(quote).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = `rozpocet-stara-hut-${data.meta.year}-${state.type === "income" ? "prijmy" : "vydaje"}.csv`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  function bindEvents() {
    document.addEventListener("click", (event) => {
      const open = event.target.closest("[data-open-view]");
      if (open) setView(open.dataset.openView);
      const detail = event.target.closest("[data-detail-category]");
      if (detail) setView(detail.dataset.detailType, detail.dataset.detailCategory);
      const filter = event.target.closest("[data-filter-category]");
      if (filter) {
        state.category = filter.dataset.filterCategory;
        el("category-select").value = state.category;
        renderDetailChart();
        renderDetailTable();
        requestAnimationFrame(focusFilteredParagraphs);
      }
      const info = event.target.closest(".info-button");
      document.querySelectorAll(".info-button").forEach((button) => {
        const active = button === info && button.getAttribute("aria-expanded") !== "true";
        button.setAttribute("aria-expanded", active ? "true" : "false"); button.classList.toggle("is-open", active);
      });
    });
    document.querySelectorAll(".nav-tab").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
    document.querySelector(".nav-inner").addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      const tabs = [...document.querySelectorAll(".nav-tab")]; let index = tabs.indexOf(document.activeElement);
      if (event.key === "Home") index = 0; else if (event.key === "End") index = tabs.length - 1; else index = (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      event.preventDefault(); tabs[index].focus(); setView(tabs[index].dataset.view);
    });
    el("search-input").addEventListener("input", (event) => { state.query = event.target.value; renderDetailTable(); });
    el("category-select").addEventListener("change", (event) => { state.category = event.target.value; renderDetailChart(); renderDetailTable(); });
    el("sort-select").addEventListener("change", (event) => { state.sort = event.target.value; renderDetailTable(); });
    el("unit-select").addEventListener("change", (event) => { state.unit = event.target.value; prepareDetailView(); });
    el("investment-unit-select").addEventListener("change", (event) => { state.investmentUnit = event.target.value; renderInvestments(); });
    el("export-button").addEventListener("click", exportCsv);
  }

  setupHeader();
  renderKpis();
  renderIncomeComposition();
  renderExpenseBars();
  renderExpenseKinds();
  renderFinancing();
  renderTopItems();
  renderChanges();
  renderAbout();
  bindEvents();
  const initialView = location.hash.slice(1);
  if (["overview", "income", "expenses", "investments", "changes", "about"].includes(initialView) && initialView !== "overview") setView(initialView);
})();
