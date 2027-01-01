(() => {
  const root = document.querySelector('[data-ptb-root]');
  if (!root) return;

  function loadConfig() {
    if (!window.MobExtraDataClient) {
      return Promise.reject(new Error('Shared data client is not loaded.'));
    }
    if (!window.MobExtraTestServerStatus) {
      return Promise.reject(new Error('Shared test server status helper is not loaded.'));
    }

    const garenaMode = root.dataset.ptbRegion === 'garena';
    const load = garenaMode
      ? window.MobExtraDataClient.loadGarenaTestServer()
      : window.MobExtraDataClient.loadTestServer();

    return load.then((result) => {
      const data = result.data;
      const source = garenaMode
        ? {
            lastUpdated: data.garenaDownloadLinks.lastUpdated,
            season: 'Garena CODM test build',
            updateDescription: 'Garena-specific Android test-build download links. Availability and build compatibility are controlled by Garena.',
            links: data.garenaDownloadLinks.links,
          }
        : data.testServerData;
      const statusInfo = garenaMode
        ? {
            isOpen: null,
            mode: 'garena',
            label: 'GARENA · AVAILABILITY UNCONFIRMED',
            noticeTitle: 'Garena availability is not confirmed',
            notice:
              'The Garena source provides the package links and update date. It does not provide a live test-server status or Global build release date.',
          }
        : window.MobExtraTestServerStatus.resolve(source.status, source.releaseDate);
      return {
        garenaMode,
        data: {
          garenaMode,
          isOpen: statusInfo.isOpen,
          statusInfo,
          lastUpdated: source.lastUpdated || '',
          season: source.season || '',
          releaseDate: source.releaseDate || '',
          description: source.updateDescription || '',
          links: Array.isArray(source.links) ? source.links.map(link => ({
            platform: link.device || '',
            url: link.url || ''
          })).filter(link => link.platform && /^https:\/\//.test(link.url)) : [],
          verification: (garenaMode ? data.verification : data.notARobot) ? {
            code: String((garenaMode ? data.verification.code : data.notARobot.code) || ''),
            source: (garenaMode ? data.verification.codeSource : data.notARobot.codeSource) || ''
          } : null
        },
        repository: garenaMode
          ? `Garena ${result.garenaRepository} / Global verification ${result.verificationRepository}`
          : result.repositoryNumber
      };
    });
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (tag === 'i' && className?.includes('fa-')) node.setAttribute('aria-hidden', 'true');
    if (text) node.textContent = text;
    return node;
  }

  function render(data, repository) {
    root.setAttribute('aria-busy', 'false');
    root.replaceChildren();
    root.append(element('span', 'small-label', `TEST BUILD STATUS · REPOSITORY ${repository}`));

    const status = element('div', `ptb-status is-${data.statusInfo.mode}`, data.statusInfo.label);
    status.prepend(element('span', `ptb-status-dot${data.isOpen === true ? ' is-open' : ''}`));
    root.append(status, element('h2', '', data.season || 'CODM public test build'));

    if (data.description) root.append(element('p', '', data.description));

    const updated = element('p', 'ptb-last-updated');
    updated.textContent = `Source update: ${data.lastUpdated || 'not listed'} · Build date: ${data.releaseDate || 'not listed'}`;
    root.append(updated);

    const statusNotice = element('aside', `ptb-status-notice is-${data.statusInfo.mode}`);
    statusNotice.setAttribute('role', 'status');
    statusNotice.append(
      element('i', 'fa-solid fa-triangle-exclamation'),
      element('div', 'ptb-status-notice-copy')
    );
    statusNotice.querySelector('.ptb-status-notice-copy').append(
      element('strong', '', data.statusInfo.noticeTitle),
      element('p', '', data.statusInfo.notice)
    );
    root.append(statusNotice);

    // Keep the external links in the document but blurred and non-interactive
    // until the visitor completes the same source-code/disclaimer step.
    const downloadGrid = createLinks(data.links);
    downloadGrid.classList.add('is-locked');
    root.append(downloadGrid);

    if (!data.links.length) {
      downloadGrid.remove();
      root.append(element('p', 'ptb-closed-note', data.statusInfo.mode === 'garena'
        ? 'The Garena shared source has no valid download links yet.'
        : data.isOpen
          ? 'This test build is shown as live based on its release date, but the shared source has no valid download links yet.'
          : data.statusInfo.mode === 'stale'
          ? 'The release date is more than 7 days old and the test server might be closed. No active download links are currently available.'
          : 'The shared source has no valid download links for the reported test server status.'));
      return;
    }

    // Treat this as a community acknowledgement gate, not authentication: the
    // shared configuration and comparison code are public to every browser.
    if (data.verification?.code && data.verification?.source) {
      if (!window.MobExtraVerificationGuard || !window.MobExtraVerificationCountdown) {
        throw new Error('Verification UI helpers failed to load.');
      }

      window.MobExtraVerificationGuard.setLocked(true);
      const verificationDialog = document.createElement('dialog');
      verificationDialog.className = 'verification-dialog ptb-verification-dialog';
      verificationDialog.setAttribute('aria-labelledby', 'ptb-verification-title');
      const countdown = window.MobExtraVerificationCountdown.create(
        downloadGrid,
        verificationDialog,
        () => downloadGrid.classList.contains('is-locked'),
      );
      root.insertBefore(countdown.element, downloadGrid);

      const verificationForm = element('section', 'ptb-verification-form');
      verificationForm.setAttribute('aria-labelledby', 'ptb-verification-title');
      const heading = element('div', 'ptb-verification-heading');
      const verificationIcon = element('span', 'ptb-verification-icon');
      verificationIcon.append(element('i', 'fa-solid fa-shield-halved'));
      heading.append(verificationIcon);
      const title = element('div', 'ptb-verification-title');
      const titleHeading = element('h3', '', 'Access Verification');
      titleHeading.id = 'ptb-verification-title';
      title.append(titleHeading, element('p', '', 'Confirm the source code to view community links'));
      heading.append(title);
      const closeButton = element('button', 'verification-dialog-close');
      closeButton.type = 'button';
      closeButton.setAttribute('aria-label', 'Close access verification');
      closeButton.append(element('i', 'fa-solid fa-xmark'));
      closeButton.addEventListener('click', () => verificationDialog.close());
      heading.append(closeButton);
      verificationForm.append(heading);

      const steps = element('div', 'ptb-verification-steps');
      const stepOne = element('div', 'ptb-verification-step');
      stepOne.append(element('span', 'ptb-step-number', '1'));
      const sourceStep = element('div', 'ptb-step-content');
      sourceStep.append(element('p', '', 'Find the current access code in the community video guide.'));

      const video = element('a', 'button button-primary ptb-source-button', 'Open video guide ');
      video.append(element('i', 'fa-solid fa-arrow-up-right-from-square'));
      video.href = data.verification.source;
      video.target = '_blank';
      video.rel = 'noopener noreferrer';
      sourceStep.append(video);
      stepOne.append(sourceStep);
      const stepTwo = element('div', 'ptb-verification-step');
      stepTwo.append(element('span', 'ptb-step-number', '2'));
      const inputStep = element('div', 'ptb-step-content');
      inputStep.append(element('p', '', 'Enter the access code below to display the download links.'));

      const codeInput = document.createElement('input');
      codeInput.type = 'text';
      codeInput.inputMode = 'numeric';
      codeInput.autocomplete = 'off';
      codeInput.placeholder = 'Access code';
      codeInput.setAttribute('aria-label', 'Community access code');

      const disclaimerLabel = element('label', 'ptb-disclaimer');
      const disclaimer = document.createElement('input');
      disclaimer.type = 'checkbox';
      const disclaimerCopy = element('span', 'ptb-disclaimer-copy');
      disclaimerCopy.textContent = 'I have read and understand this notice, and choose whether to proceed.';
      disclaimerLabel.append(disclaimer, disclaimerCopy);

      const legalNotice = element('details', 'verification-legal-notice');
      const legalText = element(
        'p',
        '',
        'MOB EXTRA is an independent resource and is not affiliated with or endorsed by Activision or the Call of Duty franchise. Third parties control linked pages, files, and services; MOB EXTRA does not host, modify, audit, or guarantee them. Destinations, availability, safety, compatibility, eligibility, and terms can change. Check the publisher source and local requirements before proceeding. You choose whether to continue. Rights that cannot legally be excluded remain unaffected. '
      );
      const legalLink = element('a', '', 'Read the full Terms & Legal Disclaimer.');
      legalLink.href = '../../portfolio/team/vile-tempest-official/pages/codm-ptb-download/legal.html';
      legalLink.target = '_blank';
      legalLink.rel = 'noopener noreferrer';
      legalNotice.append(
        element('summary', '', 'External links & test-build notice'),
        legalText
      );
      legalText.append(legalLink);

      const unlockButton = element('button', 'button button-primary ptb-unlock-button', 'Show test build links');
      unlockButton.type = 'button';
      const feedback = element('p', 'ptb-feedback');
      feedback.setAttribute('aria-live', 'polite');
      const unlock = () => {
        if (codeInput.value.trim() !== data.verification.code) {
          feedback.textContent = 'That access code does not match the current source.';
          return;
        }
        if (!disclaimer.checked) {
          feedback.textContent = 'Please confirm the test build notes before continuing.';
          return;
        }
        feedback.textContent = data.statusInfo.mode === 'garena'
          ? 'Links unlocked. Garena availability is unconfirmed; check the publisher before installing.'
          : data.isOpen
            ? 'Links unlocked.'
            : 'Verification complete. The test is currently closed; these links may not work until the publisher reopens it.';
        downloadGrid.classList.remove('is-locked');
        window.MobExtraVerificationGuard.setLocked(false);
        countdown.destroy();
        verificationDialog.close();
        requestAnimationFrame(() => {
          downloadGrid.scrollIntoView({ behavior: 'smooth', block: 'center' });
          downloadGrid.classList.add('is-revealed');
        });
      };
      unlockButton.addEventListener('click', unlock);
      codeInput.addEventListener('keydown', event => {
        if (event.key === 'Enter') unlock();
      });

      inputStep.append(codeInput, legalNotice, disclaimerLabel, unlockButton, feedback);
      stepTwo.append(inputStep);
      steps.append(stepOne, stepTwo);
      verificationForm.append(steps);
      verificationDialog.append(verificationForm);

      const availability = element('aside', `ptb-availability${data.isOpen ? ' is-open' : ' is-closed'} is-${data.statusInfo.mode}`);
      availability.setAttribute('aria-live', 'polite');
      const availabilityIcon = element('span', 'ptb-availability-icon');
      availabilityIcon.append(element('i', data.isOpen ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation'));
      const availabilityHeading = element('div', 'ptb-availability-heading');
      const availabilityTitle = element('div', 'ptb-availability-title');
      availabilityTitle.append(
        element('span', 'ptb-availability-label', 'CURRENT TEST WINDOW'),
        element('h3', '', data.statusInfo.mode === 'stale'
          ? 'Test server might be closed'
          : data.statusInfo.mode === 'recent'
            ? 'Live status is estimated'
            : data.statusInfo.mode === 'garena'
              ? 'Garena availability is unconfirmed'
              : data.isOpen
                ? 'Source reports the test build open'
                : 'Source reports testing closed')
      );
      availabilityHeading.append(availabilityIcon, availabilityTitle);
      availability.append(availabilityHeading);
      const availabilityMessage = data.statusInfo.mode === 'stale'
        ? 'The configured release date is over 7 days old. Testing may have ended; check official CODM announcements for current availability.'
        : data.statusInfo.mode === 'recent'
          ? 'The one-week live estimate starts from the release date. It does not confirm current sign-in or game-server access.'
          : data.statusInfo.mode === 'garena'
            ? 'The Garena file provides download links and an update date, but no real-time server status or Garena build release date. Check Garena’s official channels before downloading.'
            : data.isOpen
              ? 'The community source reports the build as open, but this page cannot verify actual server access.'
              : 'The community source reports testing as closed. Check official announcements for the latest information.';
      availability.append(element('p', '', availabilityMessage));

      const safetyNote = element('div', 'ptb-availability-safety');
      safetyNote.append(
        element('strong', '', 'DOWNLOAD NOTE'),
        element('p', '', data.statusInfo.mode === 'stale'
          ? 'The test server might be closed because the release date is more than 7 days old. Confirm its current status through official CODM announcements before downloading; waiting may be safer.'
          : data.statusInfo.mode === 'garena'
            ? 'Before downloading, confirm the Garena test is active and the package matches your Android architecture. Only use a source you trust.'
            : data.isOpen
              ? 'Before downloading, check that the package is linked by the publisher and is compatible with your device.'
              : 'The shared source reports testing as closed. Check official publisher announcements before downloading or installing anything.')
      );
      availability.append(safetyNote);

      const availabilityNote = element('div', 'ptb-availability-note');
      const noteIcon = element('i', data.statusInfo.mode === 'garena' || data.isOpen ? 'fa-solid fa-circle-info' : 'fa-solid fa-bell');
      noteIcon.setAttribute('aria-hidden', 'true');
      availabilityNote.append(noteIcon, document.createTextNode(data.statusInfo.mode === 'garena'
        ? 'Only install a package that matches your Android device and comes from an official or trusted source.'
        : data.isOpen
          ? 'Only install a package that matches your device and comes from a source you trust.'
          : 'Wait for a new publisher announcement. This hub updates when its community sources publish new links.'));

      const sourceDisclaimer = element('section', 'ptb-source-disclaimer');
      sourceDisclaimer.id = 'ptb-link-disclaimer';
      sourceDisclaimer.setAttribute('aria-labelledby', 'ptb-source-disclaimer-title');
      const sourceDisclaimerTitle = element('h3', '', 'Source, credit & disclaimer');
      sourceDisclaimerTitle.id = 'ptb-source-disclaimer-title';
      const sourceDisclaimerText = element('p');
      if (data.garenaMode) {
        sourceDisclaimerText.append(
          document.createTextNode('Source credit: Garena-specific 32-bit and 64-bit package links are loaded from the shared Garena CDN source. MOB EXTRA does not host or modify the linked APK files.'),
        );
      } else {
        const redditSource = element('a', '', "Call of Duty: Mobile's official Reddit profile");
        redditSource.href = 'https://www.reddit.com/user/COD_Mobile_Official/submitted/';
        redditSource.target = '_blank';
        redditSource.rel = 'noopener noreferrer';
        sourceDisclaimerText.append(
          document.createTextNode('Source credit: Public test-build links are referenced from posts on '),
          redditSource,
          document.createTextNode('. Check the original post for current availability. MOB EXTRA does not host or modify the linked downloads.')
        );
      }
      const disclaimerDetails = element('ul', 'ptb-source-disclaimer-list');
      const garenaDisclaimerDetails = [
        'MOB EXTRA is an independent resource and is not affiliated with or endorsed by Garena, Activision, Call of Duty, TiMi, or Tencent. Their names and marks belong to their respective owners.',
        'Garena test periods, links, eligibility, and device compatibility can change. We cannot guarantee that a test is open, a link will work, or a package will work with your device.',
        "Review Garena's official source and terms before using an external link. Only install files from a source you trust, and proceed with downloads and installation at your own discretion.",
      ];
      const globalDisclaimerDetails = [
        'MOB EXTRA is an independent resource and is not affiliated with or endorsed by Activision, Call of Duty, or Reddit. Their names and marks belong to their respective owners.',
        'Test periods, links, eligibility, and device compatibility can change. We cannot guarantee that a test is open, a link will work, or a package will work with your device.',
        "Review the publisher's original post and terms before using an external link. Only install files from a source you trust, and proceed with downloads and installation at your own discretion.",
      ];
      (data.garenaMode ? garenaDisclaimerDetails : globalDisclaimerDetails).forEach(
        detail => disclaimerDetails.append(element('li', '', detail)),
      );
      sourceDisclaimer.append(
        sourceDisclaimerTitle,
        sourceDisclaimerText,
        disclaimerDetails
      );
      availability.append(availabilityNote);

      const sourceLink = element('a', 'ptb-availability-source', 'View source video ');
      sourceLink.append(element('i', 'fa-solid fa-arrow-up-right-from-square'));
      sourceLink.href = data.verification.source;
      sourceLink.target = '_blank';
      sourceLink.rel = 'noopener noreferrer';
      availability.append(sourceLink);

      verificationDialog.addEventListener('click', event => {
        if (event.target === verificationDialog) verificationDialog.close();
      });

      document.body.append(verificationDialog);
      root.append(availability, sourceDisclaimer);
    } else if (data.links.length) {
      root.append(
        element('p', 'ptb-closed-note', 'Links are being held until the source publishes its verification code and source video. Check back when those details are available.')
      );
    } else {
      root.append(
        element('p', 'ptb-closed-note', 'No active download links are currently available. The test build is reported closed.')
      );
    }
  }

  function createLinks(links) {
    const grid = element('div', 'ptb-download-list');
    links.forEach(item => {
      const platform = item.platform.toLowerCase();
      const isIos = platform.includes('ios') || platform.includes('testflight');
      const bitness = platform.includes('32') ? '32-bit' : platform.includes('64') ? '64-bit' : '';
      const card = element('article', `ptb-download-card${isIos ? ' is-ios' : ' is-android'}`);
      const icon = element('span', 'ptb-download-icon');
      icon.append(element('i', isIos ? 'fa-brands fa-apple' : 'fa-brands fa-android'));
      icon.setAttribute('aria-hidden', 'true');
      const type = element('span', 'ptb-download-platform', isIos ? 'iOS · TESTFLIGHT' : `ANDROID${bitness ? ` · ${bitness.toUpperCase()}` : ''}`);
      const title = element('h3', '', isIos ? 'Install with TestFlight' : bitness ? `Android ${bitness} package` : 'Android test build');
      const details = element('p', '', isIos
        ? 'Open the invitation on your iPhone or iPad. TestFlight will show eligibility, available slots, and install steps.'
        : `Choose this ${bitness || 'Android'} package for your device. Review the publisher, file details, and storage prompt before installing.`);
      const compatibility = element('p', 'ptb-device-note', isIos
        ? 'For iPhone and iPad · Apple TestFlight required'
        : bitness ? `For compatible ${bitness} Android devices` : 'For compatible Android devices');
      const notes = element('ul', 'ptb-download-notes');
      const cardNotes = isIos
        ? ['Requires Apple TestFlight', 'Invitation capacity and expiry may apply']
        : [bitness === '32-bit' ? 'For compatible 32-bit devices' : bitness === '64-bit' ? 'For compatible 64-bit devices' : 'Check device compatibility', 'Allow installs only from a source you trust'];
      cardNotes.forEach(note => {
        const noteItem = element('li');
        noteItem.append(element('i', 'fa-solid fa-check'), document.createTextNode(note));
        notes.append(noteItem);
      });
      const urlPreview = element('div', 'ptb-download-url-preview');
      urlPreview.append(element('i', 'fa-solid fa-link'));
      const urlText = element('a', 'ptb-download-url', item.url);
      urlText.href = item.url;
      urlText.target = '_blank';
      urlText.rel = 'noopener noreferrer';
      urlPreview.append(urlText);
      const link = element('a', 'button button-primary ptb-download-action', isIos ? 'Open iOS invitation ' : `Open ${bitness || 'Android'} download `);
      link.append(element('i', 'fa-solid fa-arrow-up-right-from-square'));
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const guideLink = element('a', 'ptb-guide-action', `View ${isIos ? 'iOS' : 'Android'} installation guide `);
      guideLink.append(element('i', 'fa-solid fa-arrow-down'));
      guideLink.href = isIos ? '#ios' : '#android';
      card.append(type, icon, title, details, compatibility, notes, urlPreview, link, guideLink);
      grid.append(card);
    });
    return grid;
  }

  function loadData() {
    root.setAttribute('aria-busy', 'true');
    root.innerHTML = `
      <span class="small-label">LIVE TEST BUILD STATUS</span>
      <h2>Loading test build status…</h2>
      <p class="visually-hidden" role="status">Connecting to the shared test build sources…</p>
      <div class="data-loading-skeleton" aria-hidden="true">
        <span></span><span></span><span></span>
      </div>
    `;

    loadConfig()
      .then(({ data, repository }) => render(data, repository))
      .catch(error => {
        console.error('Unable to render the test build hub:', error);
        root.setAttribute('aria-busy', 'false');
        root.replaceChildren();

        const errorPanel = element('div', 'data-fetch-error');
        errorPanel.setAttribute('role', 'alert');
        errorPanel.append(
          element('i', 'fa-solid fa-circle-exclamation'),
          element('strong', '', 'Test build status unavailable'),
          element('p', '', 'The shared test-build sources could not be reached. Try refreshing the data.')
        );
        const refresh = element('button', 'button button-danger', 'Refresh test build');
        refresh.type = 'button';
        refresh.addEventListener('click', loadData);
        refresh.prepend(element('i', 'fa-solid fa-arrows-rotate'));
        errorPanel.append(refresh);
        root.append(
          element('span', 'small-label', 'LIVE TEST BUILD STATUS'),
          errorPanel
        );
      });
  }

  loadData();
})();
