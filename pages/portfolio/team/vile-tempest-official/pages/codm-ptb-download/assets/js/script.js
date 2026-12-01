document.addEventListener("DOMContentLoaded", () => {
  let activeRepoName = "";

  let isUnlocked = false;
  let verifyData = null;
  let loadedServerData = null; // Holds info for sharing
  let verificationCountdown = null;
  let verificationDialog = null;

  // DOM Elements
  const serverInfoContainer = document.getElementById("serverInfoContainer");
  const linksGridContainer = document.getElementById("linksGridContainer");
  const verificationGatewayContainer = document.getElementById(
    "verificationGatewayContainer",
  );

  function loadSharedConfigWithFallback() {
    if (!window.MobExtraDataClient) {
      showRepositoryError(new Error("Shared data client is not loaded."));
      return;
    }
    if (!window.MobExtraTestServerStatus) {
      showRepositoryError(new Error("Shared test server status helper is not loaded."));
      return;
    }

    window.MobExtraDataClient.loadTestServer()
      .then(({ data, repository }) => {
        activeRepoName = repository;
        verifyData = data.notARobot;
        if (
          data.testServerData.links &&
          data.testServerData.links.length > 0
        ) {
          loadedServerData = data.testServerData;
          renderServerData(data.testServerData);
          renderVerificationGateway();
        } else {
          console.warn(
            "Download links are missing or failed to load. Verification gateway will remain hidden.",
          );
        }
      })
      .catch(showRepositoryError);
  }

  function showRepositoryError(error) {
    console.error("Shared test-server data is unavailable:", error);
    if (serverInfoContainer) {
      serverInfoContainer.innerHTML = `
        <div class="server-status-header">
          <h3>CODM Test Server</h3>
          <span class="status-badge closed"><i class="fa-solid fa-triangle-exclamation"></i> Error</span>
        </div>
        <div class="meta-row" style="text-align: center; padding: 1.5rem 0;">
          <p style="color: var(--codm-red); font-weight: bold; margin-bottom: 0.75rem;"><i class="fa-solid fa-circle-exclamation"></i> All config sources failed!</p>
          <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 1rem;">Please contact the site admin via YouTube to report this issue.</p>
          <a href="https://www.youtube.com/channel/UCbDtYZS08VvB6luAcyn08bQ" target="_blank" rel="noopener noreferrer" class="btn-tactical btn-yt" style="display: inline-flex; margin: 0 auto; text-decoration: none;">
            <i class="fa-brands fa-youtube"></i>
            <span>Contact via YouTube</span>
          </a>
        </div>
      `;
    }

    if (linksGridContainer) {
      linksGridContainer.classList.add("locked");
      linksGridContainer.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 2rem; color: var(--codm-red);">
          <i class="fa-solid fa-triangle-exclamation" style="font-size: 2rem; margin-bottom: 0.5rem;"></i>
          <p style="font-weight: bold; font-size: 1rem;">Internet Connection Required</p>
          <p style="color: var(--text-muted); font-size: 0.88rem; margin-top: 0.4rem;">You must be online and complete access verification to view download links.</p>
        </div>
      `;
    }
  }

  // Build the access dialog from the shared verification data.
  function renderVerificationGateway() {
    if (!verificationGatewayContainer || !linksGridContainer) return;
    if (!verifyData?.code || !verifyData?.codeSource) {
      verificationGatewayContainer.textContent =
        "Verification is unavailable because the source has not provided the required access details.";
      console.error("Verification is unavailable: access code or source video is missing.");
      return;
    }
    if (!window.MobExtraVerificationGuard || !window.MobExtraVerificationCountdown) {
      throw new Error("Verification UI helpers failed to load.");
    }

    window.MobExtraVerificationGuard.setLocked(true);
    const ytUrl = verifyData.codeSource;

    verificationGatewayContainer.innerHTML = `
      <dialog id="verificationGateway" class="verification-dialog vile-verification-dialog" aria-labelledby="verification-title">
      <section class="glass-card">
        <div class="card-badge-header">
          <div class="icon-box">
            <i class="fa-solid fa-shield-halved"></i>
          </div>
          <div>
            <h2 id="verification-title">Access Verification</h2>
            <p class="sub-text">Confirm community access code to view links</p>
          </div>
          <button type="button" class="verification-dialog-close" aria-label="Close access verification">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div class="verify-steps">
          <div class="step-item">
            <div class="step-number">1</div>
            <div class="step-content">
              <p>Find the official access code provided in our community video guide.</p>
              <a href="${ytUrl}" id="ytAppBtn" target="_blank" rel="noopener noreferrer" class="btn-tactical btn-yt">
                <i class="fa-brands fa-youtube"></i>
                <span>Open Video Guide</span>
              </a>
            </div>
          </div>

          <div class="step-item">
            <div class="step-number">2</div>
            <div class="step-content">
              <p>Enter the access code below to display download buttons.</p>
              <div class="input-action-group">
                <input type="text" id="verificationInput" placeholder="Enter code" autocomplete="off" />
                <button id="verifyBtn" type="button" class="btn-tactical btn-primary">
                  <span>Verify Code</span>
                  <i class="fa-solid fa-key"></i>
                </button>
              </div>

              <p id="verifyErrorMsg" class="error-feedback"></p>
    
              <details class="verification-legal-notice">
                <summary>External links &amp; test-build notice</summary>
                <p>
                  MOB EXTRA and Vile Tempest Official are independent community resources, not affiliated with or endorsed by Activision or the Call of Duty franchise. Third parties control these links, files, and services; we do not host, modify, audit, or guarantee them. Destinations, availability, safety, compatibility, eligibility, and terms may change. Check publisher sources and local requirements before proceeding. You choose whether to follow a link or install anything; rights that cannot legally be excluded remain unaffected.
                  <a href="legal.html" target="_blank" rel="noopener noreferrer">Read the full Terms &amp; Legal Disclaimer.</a>
                </p>
              </details>

              <div class="disclaimer-checkbox-wrapper">
                <label class="checkbox-container">
                  <input type="checkbox" id="disclaimerCheckbox" />
                  <span class="checkbox-label-text">
                    I understand these links lead to third-party services and choose to proceed after reviewing the notice and terms.
                  </span>
                </label>
              </div>

            </div>
          </div>
        </div>
      </section>
      </dialog>
    `;

    // Bind event listeners for newly injected elements
    const verifyBtn = document.getElementById("verifyBtn");
    const verifyInput = document.getElementById("verificationInput");
    verificationDialog = document.getElementById("verificationGateway");
    verificationCountdown = window.MobExtraVerificationCountdown.create(
      linksGridContainer,
      verificationDialog,
      () => !isUnlocked,
    );
    linksGridContainer.parentNode.insertBefore(
      verificationCountdown.element,
      linksGridContainer,
    );
    verificationDialog
      .querySelector(".verification-dialog-close")
      .addEventListener("click", () => verificationDialog.close());
    verificationDialog.addEventListener("click", (event) => {
      if (event.target === verificationDialog) verificationDialog.close();
    });

    if (verifyBtn) verifyBtn.addEventListener("click", handleVerification);
    if (verifyInput) {
      verifyInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") handleVerification();
      });
    }
  }

  function handleVerification() {
    const verifyInput = document.getElementById("verificationInput");
    const disclaimerCheckbox = document.getElementById("disclaimerCheckbox");
    const inputVal = verifyInput ? verifyInput.value.trim() : "";

    if (!verifyData) {
      showError("System initializing. Please wait.");
      return;
    }

    // Check if disclaimer box is checked
    if (disclaimerCheckbox && !disclaimerCheckbox.checked) {
      showError("You must accept the disclaimer agreement before verifying.");
      return;
    }

    if (String(inputVal) === String(verifyData.code).trim()) {
      unlockHub();
    } else {
      showError("Incorrect code. Please check video guide.");
      if (verifyInput) verifyInput.value = "";
    }
  }

  function showError(msg) {
    const errorMsg = document.getElementById("verifyErrorMsg");
    if (errorMsg) {
      errorMsg.textContent = msg;
      errorMsg.style.display = "block";
    }
  }

  function unlockHub() {
    isUnlocked = true;
    window.MobExtraVerificationGuard.setLocked(false);
    if (linksGridContainer) linksGridContainer.classList.remove("locked");

    verificationCountdown?.destroy();
    verificationCountdown = null;
    if (verificationDialog?.open) verificationDialog.close();
    verificationDialog?.remove();
    verificationDialog = null;

    // Smoothly scroll down to the Season info container
    if (serverInfoContainer) {
      serverInfoContainer.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }

    showToast("Verification successful!");
  }

  // Render Server Info & Download Cards
  function renderServerData(data) {
    const statusInfo = window.MobExtraTestServerStatus.resolve(
      data.status,
      data.releaseDate,
    );
    const isOnline = statusInfo.isOpen;
    const serverStatusBadge = `<span class="status-badge ${isOnline ? "online" : "closed"}"><i class="fa-solid ${isOnline ? "fa-wifi" : "fa-triangle-exclamation"}"></i> ${statusInfo.label}</span>`;
    const statusNotice = `
      <div class="server-status-notice ${statusInfo.mode}" role="status">
        <div class="server-status-notice-heading">
          <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
          <strong>${statusInfo.noticeTitle}</strong>
        </div>
        <p>${statusInfo.notice}</p>
      </div>
    `;

    const releaseDateText =
      data.releaseDate || data.lastUpdated || "Recently Released";

    if (serverInfoContainer) {
      serverInfoContainer.innerHTML = `
        <div class="server-status-header">
          <h3>${data.season || "CODM Test Server"}</h3>
          ${serverStatusBadge}
        </div>
        <div class="meta-row">
          <p><strong><i class="fa-regular fa-calendar-check"></i> Release Date:</strong> ${releaseDateText}</p>
          <p><strong><i class="fa-solid fa-list-check"></i> Patch Summary:</strong> ${data.updateDescription || "No description available."}</p>
        </div>
        <!-- Repo Source Section -->
        <div class="meta-row" style="margin-top: 0.75rem; border-top: 1px solid rgba(255, 255, 255, 0.06); padding-top: 0.75rem; display: flex; align-items: center; justify-content: space-between;">
          <p style="margin: 0; font-size: 0.88rem;"><strong><i class="fa-solid fa-server"></i> Repo Source:</strong> <span style="color: var(--codm-gold); font-family: var(--font-heading);">${activeRepoName}</span></p>
          <span style="font-size: 0.75rem; color: var(--text-muted); background: rgba(255,255,255,0.05); padding: 2px 6px; border-radius: 4px;">Synchronized</span>
        </div>
        ${statusNotice}
      `;
    }

    if (linksGridContainer) {
      if (data.links && data.links.length > 0) {
        linksGridContainer.innerHTML = data.links
          .map((item) => {
            const deviceLower = item.device.toLowerCase();
            const faIconClass = deviceLower.includes("ios")
              ? "fa-brands fa-apple"
              : "fa-brands fa-android";
            const deviceTitleHTML = item.device
              .replace(/<i\b[^>]*><\/i>\s*/gi, "")
              .trim();

            let linkOnline = isOnline;
            if (statusInfo.mode === "recent") linkOnline = true;
            else if (statusInfo.mode === "stale") linkOnline = false;
            else if (item.status !== undefined) {
              linkOnline = window.MobExtraTestServerStatus.isOpenStatus(
                item.status,
              );
            }
            const cardStatusLabel =
              statusInfo.mode === "stale"
                ? "TEST SERVER MIGHT BE CLOSED"
                : statusInfo.mode === "recent"
                  ? "TEST SERVER LIVE · ESTIMATED"
                  : linkOnline
                    ? "TEST SERVER LIVE"
                    : "TEST SERVER CLOSED";
            const cardBadge = linkOnline
              ? `<span class="status-badge online card-status-badge"><i class="fa-solid fa-wifi"></i> ${cardStatusLabel}</span>`
              : `<span class="status-badge closed card-status-badge"><i class="fa-solid fa-triangle-exclamation"></i> ${cardStatusLabel}</span>`;

            return `
            <div class="link-card">
              
              ${cardBadge}

              <div class="card-header-row">
                <div class="app-icon-wrapper" aria-hidden="true">
                  <i class="${faIconClass}"></i>
                </div>
                <div class="device-title">
                  ${deviceTitleHTML}
                </div>
              </div>

              <div class="url-preview-box">
                <i class="fa-solid fa-link"></i>
                <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="url-text">${item.url}</a>
              </div>

              <div class="action-row">
                <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="btn-tactical btn-download">
                  <i class="fa-solid fa-download"></i>
                  <span>Download</span>
                </a>
                <button type="button" class="btn-tactical btn-copy" onclick="copyPTBLink('${item.url}')">
                  <i class="fa-regular fa-copy"></i>
                  <span>Copy link</span>
                </button>
              </div>

            </div>
          `;
          })
          .join("");
      } else {
        linksGridContainer.innerHTML = `<p style="text-align: center; color: var(--text-muted);">No active links available.</p>`;
      }
    }
  }

  // Native Share Feature with Info Carrier
  window.shareHub = function () {
    const pageUrl = window.location.href;
    const season = loadedServerData?.season || "CODM Public Test Server";
    const releaseDate =
      loadedServerData?.releaseDate ||
      loadedServerData?.lastUpdated ||
      "Latest";
    const description =
      loadedServerData?.updateDescription ||
      "Official Call of Duty: Mobile PTB links for Android & iOS.";

    const shareTitle = `${season} — CODM Test Server Hub`;
    const shareText = `COD Mobile Public Test Server Download\n\n${season}\nRelease Date: ${releaseDate}\nPlatforms: Android (APK 32/64-Bit) & iOS (TestFlight)\nUpdate Info: ${description}\n\nGet download links here:`;

    if (navigator.share) {
      navigator
        .share({
          title: shareTitle,
          text: shareText,
          url: pageUrl,
        })
        .catch((err) => {
          if (err.name !== "AbortError") {
            copyShareFallback(shareText, pageUrl);
          }
        });
    } else {
      copyShareFallback(shareText, pageUrl);
    }
  };

  function copyShareFallback(text, url) {
    const fullMessage = `${text}\n${url}`;
    navigator.clipboard
      .writeText(fullMessage)
      .then(() => {
        showToast("Share info copied to clipboard!");
      })
      .catch(() => {
        showToast("Failed to copy share details.", true);
      });
  }

  window.copyPTBLink = function (url) {
    if (!isUnlocked) return;
    navigator.clipboard
      .writeText(url)
      .then(() => {
        showToast("Link copied to clipboard!");
      })
      .catch(() => {
        showToast("Failed to copy link.", true);
      });
  };

  const toastEl = document.getElementById("toast");
  function showToast(message, isError = false) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.style.backgroundColor = isError ? "#e62222" : "#f5b800";
    toastEl.style.color = isError ? "#ffffff" : "#000000";
    toastEl.style.display = "block";
    toastEl.style.opacity = "1";

    setTimeout(() => {
      toastEl.style.opacity = "0";
      setTimeout(() => {
        toastEl.style.display = "none";
      }, 300);
    }, 2400);
  }

  // Initialize data loading with sequential fallback across the 3 shared repos
  loadSharedConfigWithFallback();

});
