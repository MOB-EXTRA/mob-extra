(() => {
  const TEST_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

  function isOpenStatus(status) {
    if (status === true || status === 1) return true;
    return (
      typeof status === "string" &&
      ["1", "active", "live", "open"].includes(status.trim().toLowerCase())
    );
  }

  function resolve(status, releaseDate, now = Date.now()) {
    const sourceReportsOpen = isOpenStatus(status);
    const releaseTimestamp =
      typeof releaseDate === "string" && releaseDate.trim()
        ? Date.parse(releaseDate)
        : Number.NaN;

    if (!Number.isFinite(releaseTimestamp) || releaseTimestamp > now) {
      return {
        isOpen: sourceReportsOpen,
        mode: "source",
        label: sourceReportsOpen ? "LIVE" : "CLOSED",
        noticeTitle: "Community-reported status",
        notice:
          "This status comes from a community-maintained source, not a real-time CODM server check. Actual availability may differ; confirm through official CODM announcements.",
      };
    }

    if (now - releaseTimestamp >= TEST_WINDOW_MS) {
      return {
        isOpen: false,
        mode: "stale",
        label: "MIGHT BE CLOSED",
        noticeTitle: "Test server might be closed",
        notice:
          "The build release date is more than 7 days old. The test server might be closed; this site cannot confirm current CODM availability. Check official announcements before downloading.",
      };
    }

    return {
      isOpen: true,
      mode: "recent",
      label: "LIVE · ESTIMATED",
      noticeTitle: "Live status is estimated",
      notice:
        "This build is shown as live for up to 7 days after its release date. This is not a real-time CODM server check, so actual availability may differ.",
    };
  }

  window.MobExtraTestServerStatus = Object.freeze({ isOpenStatus, resolve });
})();
