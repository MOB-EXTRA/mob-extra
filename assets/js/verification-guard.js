(() => {
  "use strict";

  let locked = false;

  function isEditableTarget(target) {
    return (
      target instanceof Element &&
      Boolean(
        target.closest(
          'input, textarea, select, [contenteditable=""], [contenteditable="true"]',
        ),
      )
    );
  }

  function handleContextMenu(event) {
    if (locked && !isEditableTarget(event.target)) event.preventDefault();
  }

  function handleSelection(event) {
    if (locked && !isEditableTarget(event.target)) event.preventDefault();
  }

  function handleCopy(event) {
    if (locked && !isEditableTarget(event.target)) event.preventDefault();
  }

  function handleKeydown(event) {
    if (!locked) return;

    const key = event.key.toLowerCase();
    const modifier = event.ctrlKey || event.metaKey;
    const inspectionShortcut =
      event.key === "F12" ||
      ((event.ctrlKey && event.shiftKey) ||
        (event.metaKey && (event.altKey || event.shiftKey))) &&
        ["i", "j", "c"].includes(key);
    const copyOrSelectionShortcut =
      !isEditableTarget(event.target) &&
      modifier &&
      ["a", "c", "u", "s"].includes(key);

    if (inspectionShortcut || copyOrSelectionShortcut) event.preventDefault();
  }

  document.addEventListener("contextmenu", handleContextMenu, true);
  document.addEventListener("selectstart", handleSelection, true);
  document.addEventListener("copy", handleCopy, true);
  document.addEventListener("keydown", handleKeydown, true);

  window.MobExtraVerificationGuard = Object.freeze({
    setLocked(value) {
      locked = Boolean(value);
      document.documentElement.classList.toggle("verification-locked", locked);
    },
  });
})();
