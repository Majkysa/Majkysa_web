
// NAČÍTÁNÍ OBSAHU ZE SAMOSTATNÝCH SOUBORŮ (obsah/*.html)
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
			'<p class="hint">Obsah souboru "' + path + '" se nepodařilo načíst. ' +' </p>';
	}
}

// SLEDOVÁNÍ PŘECHODŮ MEZI SEKCEMI (pro Google Analytics)
function trackPageView(path, title) {
	if (typeof gtag !== "function") return;
	gtag("event", "page_view", {
		page_path: "/" + path,
		page_title: title,
	});
}

// HORNÍ MENU
const mainButtons = document.querySelectorAll(".main-menu__item");
const pages = document.querySelectorAll(".page");
const sidebar = document.getElementById("sidebar");

// Z cesty "obsah/teraristika/agama_vousata.html" udělá "agama_vousata"
function pageName(path) {
	return path.split("/").pop().replace(".html", "");
}

// ZOBRAZÍ TO, CO JE V ADRESE ZA ZNAKEM #
async function showPageFromURL() {
	const [section, page] = location.hash.slice(1).split("/");

// KDYŽ V ADRESE NIC NENÍ (NEBO NESMYSL), UKÁŽE SE PRVNÍ SEKCE = ÚVOD
	const btn = document.querySelector('.main-menu__item[data-section="' + section + '"]') || mainButtons[0];
	const name = btn.dataset.section;

	mainButtons.forEach((b) => b.classList.toggle("active", b === btn));
	pages.forEach((p) => p.classList.toggle("active", p.id === "page-" + name));

	const pageEl = document.getElementById("page-" + name);
	const hasSidebar = btn.dataset.hasSidebar === "true";
	sidebar.hidden = !hasSidebar;

	let path = btn.dataset.src;
	let title = btn.textContent.trim();

	if (hasSidebar) {
		if (sidebar.dataset.section !== name) {
			await loadInto(sidebar, btn.dataset.menuSrc);
			sidebar.dataset.section = name;
		}
		const items = [...sidebar.querySelectorAll(".sidebar__item[data-src]")];
		const item = items.find((i) => pageName(i.dataset.src) === page) || items[0];
		if (!item) return;
		items.forEach((i) => i.classList.toggle("active", i === item));
		path = item.dataset.src;
		title += " – " + item.textContent.trim();
	}

	await loadInto(pageEl, path);
	trackPageView(path, title);
	window.scrollTo({ top: 0, behavior: "smooth" });
}

// KLIKNUTÍ JEN MĚNÍ ADRESU
mainButtons.forEach((btn) => {
	btn.addEventListener("click", () => {
		location.hash = btn.dataset.section;
	});
});

sidebar.addEventListener("click", (event) => {
	const item = event.target.closest(".sidebar__item[data-src]");
	if (!item) return;
	location.hash = sidebar.dataset.section + "/" + pageName(item.dataset.src);
});

// PŘI ZMĚNĚ ADRESY
window.addEventListener("hashchange", showPageFromURL); 
// HNED PO OTEVŘENÍ STRÁNKY
showPageFromURL(); 


// LIGHTBOX — kliknutím na obrázek se zvětší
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
