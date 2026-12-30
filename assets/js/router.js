const VALID_PAGES = [
  "games",
  "players",
  "records",
  "settings"
];

let currentPage = "games";
let pageHandler = null;

export const Router = {
  init(handler) {
    pageHandler = handler;

    document.querySelectorAll("[data-page]").forEach(button => {
      button.addEventListener("click", () => {
        this.navigate(button.dataset.page);
      });
    });

    document.querySelectorAll('[data-action="home"]').forEach(button => {
      button.addEventListener("click", () => {
        this.navigate("games");
      });
    });

    this.navigate("games", false);
  },

  navigate(page, updateFocus = true) {
    if (!VALID_PAGES.includes(page)) {
      return;
    }

    currentPage = page;

    document.querySelectorAll(".nav-item").forEach(button => {
      const active = button.dataset.page === page;

      button.classList.toggle("active", active);
      button.setAttribute("aria-current", active ? "page" : "false");
    });

    if (pageHandler) {
      pageHandler(page);
    }

    if (updateFocus) {
      document.getElementById("main-content")?.focus({
        preventScroll: true
      });
    }
  },

  getCurrentPage() {
    return currentPage;
  }
};
