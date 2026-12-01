(() => {
  "use strict";

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function create(target, dialog, isStillLocked = () => true) {
    const countdown = element("div", "verification-countdown");
    const number = element("span", "verification-countdown-number", "—");
    number.setAttribute("aria-hidden", "true");

    const copy = element("div", "verification-countdown-copy");
    copy.append(element("span", "verification-countdown-label", "ACCESS VERIFICATION"));
    const message = element(
      "strong",
      "verification-countdown-message",
      "Waiting for the download links to enter view",
    );
    const detail = element(
      "span",
      "verification-countdown-detail",
      "The form opens after the links remain in view for five seconds.",
    );
    copy.append(message, detail);

    const progressTrack = element("span", "verification-countdown-track");
    progressTrack.setAttribute("role", "progressbar");
    progressTrack.setAttribute("aria-label", "Access verification countdown");
    progressTrack.setAttribute("aria-valuemin", "0");
    progressTrack.setAttribute("aria-valuemax", "5");
    progressTrack.setAttribute("aria-valuenow", "0");
    const progress = element("span", "verification-countdown-progress");
    progressTrack.append(progress);

    const openButton = element(
      "button",
      "button button-primary verification-countdown-open",
      "Open verification",
    );
    openButton.type = "button";
    openButton.hidden = true;
    countdown.append(number, copy, progressTrack, openButton);

    let remaining = 5;
    let timer = null;
    let isVisible = false;
    let hasOpened = false;
    let observer = null;
    let destroyed = false;

    function reset() {
      remaining = 5;
      countdown.classList.remove("is-counting", "is-ready");
      number.textContent = "—";
      message.textContent = "Waiting for the download links to enter view";
      detail.textContent = "The form opens after the links remain in view for five seconds.";
      progressTrack.setAttribute("aria-valuenow", "0");
      progress.style.transform = "scaleX(0)";
    }

    function stop() {
      if (timer === null || hasOpened) return;
      window.clearInterval(timer);
      timer = null;
      reset();
    }

    function openDialog() {
      if (typeof dialog.showModal === "function") {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    }

    function start() {
      if (timer !== null || hasOpened || !isVisible || document.hidden) return;

      countdown.classList.add("is-counting");
      number.textContent = String(remaining);
      message.textContent = `Access form opens in ${remaining} seconds`;
      detail.textContent = "Keep the download links in view to continue.";
      timer = window.setInterval(() => {
        if (!isVisible || document.hidden) {
          stop();
          return;
        }

        remaining -= 1;
        number.textContent = String(remaining);
        message.textContent = `Access form opens in ${remaining} second${remaining === 1 ? "" : "s"}`;
        progressTrack.setAttribute("aria-valuenow", String(5 - remaining));
        progress.style.transform = `scaleX(${(5 - remaining) / 5})`;

        if (remaining === 0) {
          window.clearInterval(timer);
          timer = null;
          hasOpened = true;
          countdown.classList.remove("is-counting");
          countdown.classList.add("is-ready");
          number.textContent = "✓";
          message.textContent = "Verification is ready.";
          detail.textContent = "Enter the access code and confirm the notes to reveal the links.";
          openButton.hidden = false;
          openDialog();
        }
      }, 1000);
    }

    function setVisible(visible) {
      isVisible = visible;
      if (visible) start();
      else stop();
    }

    function checkVisibility() {
      const bounds = target.getBoundingClientRect();
      setVisible(bounds.top < window.innerHeight && bounds.bottom > 0);
    }

    function handleVisibilityChange() {
      if (document.hidden) stop();
      else checkVisibility();
    }

    function handleDialogClose() {
      if (destroyed || !isStillLocked()) return;
      countdown.classList.add("is-ready");
      number.textContent = "✓";
      message.textContent = "Verification is ready.";
      detail.textContent = "Open the access form whenever you are ready.";
      openButton.hidden = false;
      window.requestAnimationFrame(() => openButton.focus());
    }

    function destroy() {
      destroyed = true;
      stop();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      dialog.removeEventListener("close", handleDialogClose);
      window.removeEventListener("scroll", checkVisibility);
      window.removeEventListener("resize", checkVisibility);
      window.removeEventListener("pagehide", destroy);
      countdown.remove();
    }

    openButton.addEventListener("click", openDialog);
    dialog.addEventListener("close", handleDialogClose);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", destroy, { once: true });

    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver((entries) => {
        const entry = entries.find((candidate) => candidate.target === target);
        if (entry) setVisible(entry.isIntersecting);
      }, { threshold: 0.1 });
      observer.observe(target);
    } else {
      window.addEventListener("scroll", checkVisibility, { passive: true });
      window.addEventListener("resize", checkVisibility);
      checkVisibility();
    }

    return { element: countdown, message, detail, openButton, destroy };
  }

  window.MobExtraVerificationCountdown = Object.freeze({ create });
})();
