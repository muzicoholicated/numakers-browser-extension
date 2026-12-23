// Checks GitHub for a newer release and records it for the in-page banner.
// Store/self-hosted installs (update_url) are also asked to update themselves.
const UPDATE_REPO = "muzicoholicated/numakers-browser-extension";
const UPDATE_ALARM = "numakers-update-check";
const UPDATE_INTERVAL_MINUTES = 6 * 60;

function compareVersions(a, b) {
  const pa = String(a).replace(/^v/i, "").split(".").map((n) => Number.parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/i, "").split(".").map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

async function tryBrowserUpdate() {
  // Only works for store installs or installs with an update_url; harmless otherwise.
  try {
    if (!chrome.runtime.requestUpdateCheck) return;
    const result = await chrome.runtime.requestUpdateCheck();
    const status = typeof result === "string" ? result : result?.status;
    if (status === "update_available") {
      chrome.runtime.reload();
    }
  } catch {
    // Unpacked / temporary installs end up here; fall back to the GitHub banner.
  }
}

async function checkGitHubRelease() {
  const currentVersion = chrome.runtime.getManifest().version;

  try {
    const response = await fetch(`https://api.github.com/repos/${UPDATE_REPO}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
      cache: "no-store"
    });
    if (!response.ok) return;

    const release = await response.json();
    const latestVersion = String(release.tag_name || "").replace(/^v/i, "");
    if (!latestVersion) return;

    if (compareVersions(latestVersion, currentVersion) > 0) {
      const zipAsset = (release.assets || []).find((asset) => /\.zip$/i.test(asset.name));
      await chrome.storage.local.set({
        numakersUpdate: {
          currentVersion,
          latestVersion,
          releaseUrl: release.html_url,
          zipUrl: zipAsset ? zipAsset.browser_download_url : release.zipball_url
        }
      });
    } else {
      await chrome.storage.local.remove("numakersUpdate");
    }
  } catch {
    // Offline or rate-limited; try again at the next alarm.
  }
}

async function runUpdateCheck() {
  await tryBrowserUpdate();
  await checkGitHubRelease();
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(UPDATE_ALARM, { periodInMinutes: UPDATE_INTERVAL_MINUTES });
  runUpdateCheck();
});

chrome.runtime.onStartup.addListener(runUpdateCheck);

// Store/update_url installs: apply a downloaded update right away.
chrome.runtime.onUpdateAvailable?.addListener(() => chrome.runtime.reload());

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === UPDATE_ALARM) runUpdateCheck();
});
