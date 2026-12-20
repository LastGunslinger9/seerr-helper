# seerr-helper

A Chrome extension that adds Seerr to Letterboxd film pages: see whether a film or show is available, requested or downloading in HD and 4K, and request it with one click. Available titles open in Plex.

## Install

From the Chrome Web Store, or build it yourself:

```
npm install
npm run build
```

Then in `chrome://extensions`, turn on Developer mode, click **Load unpacked** and pick the `dist` folder.

## Setup

Click the extension's icon, enter your Seerr address (e.g. `http://192.168.1.10:5055`) and API key (Seerr → Settings → General), and Save. Use Seerr's direct address: one behind a login page such as Cloudflare Access won't work.

## Privacy

The extension stores only your Seerr address and API key, in Chrome, and talks only to your Seerr server. No analytics or tracking.
