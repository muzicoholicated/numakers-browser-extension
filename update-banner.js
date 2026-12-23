// Shows a dismissible "new version available" banner, using data stored by background.js.
(() => {
  const BANNER_ID = "numakers-update-banner";
  const DISMISSED_KEY = "numakersUpdateDismissed";

  function link(text, href) {
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.textContent = text;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    return anchor;
  }

  function render(update, dismissedVersion) {
    document.getElementById(BANNER_ID)?.remove();
    if (!update || update.latestVersion === dismissedVersion) return;

    const banner = document.createElement("div");
    banner.id = BANNER_ID;
    banner.className = "numakers-update-banner numakers-gst-roundbox";

    const message = document.createElement("span");
    message.textContent = `Numakers extension v${update.latestVersion} is available (you have v${update.currentVersion}).`
      + " Download and install it to update.";

    const dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.textContent = "Dismiss";
    dismiss.addEventListener("click", () => {
      chrome.storage.local.set({ [DISMISSED_KEY]: update.latestVersion });
      banner.remove();
    });

    banner.append(
      message,
      link("Download ZIP", update.zipUrl || update.releaseUrl),
      link("Release page", update.releaseUrl),
      dismiss
    );
    document.body.append(banner);
  }

  function refresh() {
    chrome.storage.local.get(["numakersUpdate", DISMISSED_KEY], (data) => {
      render(data.numakersUpdate, data[DISMISSED_KEY]);
    });
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && ("numakersUpdate" in changes || DISMISSED_KEY in changes)) refresh();
  });

  refresh();
})();
