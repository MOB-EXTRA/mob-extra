(() => {
  document.documentElement.classList.add("js");

  const year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();

  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".main-nav");
  const closeNavGroups = () => {
    nav?.querySelectorAll(".nav-group").forEach((group) => {
      group.classList.remove("open");
      group.querySelector(":scope > a")?.setAttribute("aria-expanded", "false");
    });
  };

  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute(
        "aria-label",
        open ? "Close navigation" : "Open navigation",
      );
      if (!open) closeNavGroups();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        nav.classList.remove("open");
        closeNavGroups();
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Open navigation");
        menuButton.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (!nav.contains(event.target) && !menuButton.contains(event.target)) {
        nav.classList.remove("open");
        closeNavGroups();
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Open navigation");
      } else if (!event.target.closest(".nav-group")) {
        closeNavGroups();
      }
    });

    // Delegate so sitemap-discovered links added later work too.
    nav.addEventListener("click", (e) => {
      const link = e.target.closest("a");
      if (!link) return;
      const navGroup = link.closest(".nav-group");
      const isMobile = window.matchMedia("(max-width: 992px)").matches;

      if (
        isMobile &&
        navGroup &&
        link === navGroup.querySelector(":scope > a")
      ) {
        e.preventDefault();
        const open = !navGroup.classList.contains("open");
        closeNavGroups();
        if (open) navGroup.classList.add("open");
        link.setAttribute("aria-expanded", String(open));
        return;
      }

      closeNavGroups();
      nav.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Open navigation");
    });

    nav.querySelectorAll(".nav-group").forEach((group) => {
      const trigger = group.querySelector(":scope > a");
      const setDesktopExpanded = (expanded) => {
        if (window.matchMedia("(min-width: 993px)").matches) {
          trigger.setAttribute("aria-expanded", String(expanded));
        }
      };

      group.addEventListener("mouseenter", () => setDesktopExpanded(true));
      group.addEventListener("mouseleave", () => {
        setDesktopExpanded(group.contains(document.activeElement));
      });
      group.addEventListener("focusin", () => setDesktopExpanded(true));
      group.addEventListener("focusout", (event) => {
        if (!group.contains(event.relatedTarget)) {
          setDesktopExpanded(group.matches(":hover"));
        }
      });
    });
  }

  const revealItems = document.querySelectorAll("[data-reveal]");
  revealItems.forEach((item) =>
    item.style.setProperty("--delay", `${item.dataset.delay || 0}ms`),
  );
})();
