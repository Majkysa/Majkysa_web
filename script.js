// = = = = = = = = = = = = = = = = = = = = = = = = = 
// NAČÍTÁNÍ OBSAHU ZE SAMOSTATNÝCH SOUBORŮ (obsah/*.html)
// = = = = = = = = = = = = = = = = = = = = = = = = = 

const contentCache = new Map();

async function fetchHTML(path) {
	if (contentCache.has(path)) return contentCache.get(path);
	const response = await fetch(path);
	if (!response.ok) throw new Error("HTTP " + response.status);
	const html = await response.text();
	contentCache.set(path, html);
	return html;
}

async function loadInto(container, path) {
	if (!container || !path) return;
	try {
		container.innerHTML = await fetchHTML(path);
	} catch (err) {
		container.innerHTML =
			'<p class="hint">Obsah souboru "' + path + '" se nepodařilo načíst. ' +
			"Pokud si stránku prohlížíš dvojklikem přímo ze složky, prohlížeč to kvůli " +
			"bezpečnosti blokuje — spusť ji přes lokální server (např. rozšíření Live Server " +
			"ve VS Code). Po nahrání na Wedos bude fungovat normálně. Podrobnosti v NAVOD.txt.</p>";
	}
}

// = = = = = = = = = = = = = = = = = = = = = = = = = 
// SLEDOVÁNÍ PŘECHODŮ MEZI SEKCEMI (pro Google Analytics)
// = = = = = = = = = = = = = = = = = = = = = = = = =
function trackPageView(path, title) {
	if (typeof gtag !== "function") return;
	gtag("event", "page_view", {
		page_path: "/" + path,
		page_title: title,
	});
}

// = = = = = = = = = = = = = = = = = = = = = = = = = 
// HORNÍ MENU
// = = = = = = = = = = = = = = = = = = = = = = = = =
const mainButtons = document.querySelectorAll(".main-menu__item");
const pages = document.querySelectorAll(".page");
const sidebar = document.getElementById("sidebar");

async function activateSection(section) {
	const btn = document.querySelector('.main-menu__item[data-section="' + section + '"]');
	if (!btn) return;

	mainButtons.forEach((b) => b.classList.remove("active"));
	btn.classList.add("active");

	pages.forEach((page) => page.classList.toggle("active", page.id === "page-" + section));

	const pageEl = document.getElementById("page-" + section);
	const hasSidebar = btn.dataset.hasSidebar === "true";

	if (hasSidebar) {
		sidebar.hidden = false;

		if (sidebar.dataset.section !== section) {
			sidebar.dataset.section = section;
			await loadInto(sidebar, btn.dataset.menuSrc);

			const firstItem = sidebar.querySelector(".sidebar__item[data-src]");
			if (firstItem) {
				firstItem.classList.add("active");
				await loadInto(pageEl, firstItem.dataset.src);
				trackPageView(firstItem.dataset.src, btn.textContent.trim() + " – " + firstItem.textContent.trim());
			}
		} else {
			const activeItem = sidebar.querySelector(".sidebar__item.active[data-src]");
			if (activeItem) {
				trackPageView(activeItem.dataset.src, btn.textContent.trim() + " – " + activeItem.textContent.trim());
			}
		}
	} else {
		sidebar.hidden = true;
		if (pageEl.dataset.loaded !== "true") {
			await loadInto(pageEl, btn.dataset.src);
			pageEl.dataset.loaded = "true";
		}
		trackPageView(btn.dataset.src, btn.textContent.trim());
	}
}

mainButtons.forEach((btn) => {
	btn.addEventListener("click", () => {
		activateSection(btn.dataset.section);
		window.scrollTo({ top: 0, behavior: "smooth" });
	});
});

// = = = = = = = = = = = = = = = = = = = = = = = = = 
// Načtení výchozí sekce hned po otevření stránky
// = = = = = = = = = = = = = = = = = = = = = = = = = 
activateSection(document.querySelector(".main-menu__item.active").dataset.section);

// = = = = = = = = = = = = = = = = = = = = = = = = = 
// LEVÉ MENU 
// = = = = = = = = = = = = = = = = = = = = = = = = = 
sidebar.addEventListener("click", async (event) => {
	const item = event.target.closest(".sidebar__item[data-src]");
	if (!item) return;

	sidebar.querySelectorAll(".sidebar__item").forEach((i) => i.classList.remove("active"));
	item.classList.add("active");

	const activeBtn = document.querySelector(".main-menu__item.active");
	const section = activeBtn.dataset.section;
	const pageEl = document.getElementById("page-" + section);
	await loadInto(pageEl, item.dataset.src);
	trackPageView(item.dataset.src, activeBtn.textContent.trim() + " – " + item.textContent.trim());

	window.scrollTo({ top: 0, behavior: "smooth" });
});

// ==========================================================
// LIGHTBOX — kliknutím na obrázek v galerii se zvětší
// ==========================================================
const lightbox = document.getElementById("lightbox");
const lightboxContent = document.getElementById("lightbox-content");

document.getElementById("content").addEventListener("click", (event) => {
	if (!event.target.closest(".gallery")) return;

	const img = event.target.closest("img");
	const placeholder = event.target.closest(".ph-img");

	lightboxContent.innerHTML = "";

	if (img) {
		const big = document.createElement("img");
		big.src = img.src;
		big.alt = img.alt;
		lightboxContent.appendChild(big);
	} else if (placeholder) {
		lightboxContent.appendChild(placeholder.cloneNode(true));
	} else {
		return;
	}

	lightbox.classList.add("open");
});

lightbox.addEventListener("click", () => {
	lightbox.classList.remove("open");
});

document.addEventListener("keydown", (event) => {
	if (event.key === "Escape") {
		lightbox.classList.remove("open");
	}
});
