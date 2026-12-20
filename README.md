<p align="center"><img src="icon.svg" width="96" alt=""></p>
<h1 align="center">seerr-helper</h1>
<p align="center">Request Letterboxd films and shows in Seerr, in HD or 4K.</p>
<p align="center"><a href="https://chromewebstore.google.com/detail/jdodogikggndnlonkmjlneoolpcckhem"><b>Get it on the Chrome Web Store</b></a></p>

<p align="center"><img src="docs/status.png" width="460" alt="HD available, 4K ready to request"></p>

## Features

<table>
<tr>
<td width="50%"><img src="docs/downloading.png" alt="HD downloading at 62%, 4K pending"></td>
<td><b>Follow every request.</b> HD and 4K side by side: available, requested, pending approval, or downloading with its progress.</td>
</tr>
<tr>
<td><img src="docs/requested.png" alt="HD requested by Alex, 4K available"></td>
<td><b>Know who asked.</b> Each request shows who made it, with the date on hover. Available titles open straight in Plex.</td>
</tr>
</table>

- **One click** requests a film, or every season of a show.
- **Clear errors** tell you what's wrong and link to the settings.
- **Nothing else**: no accounts, no tracking. It only talks to your Seerr.

## Setup

<img src="docs/settings.png" width="300" align="right" alt="Settings: Seerr address and API key">

1. Install from the [Chrome Web Store](https://chromewebstore.google.com/detail/jdodogikggndnlonkmjlneoolpcckhem).
2. Click the extension's icon.
3. Enter your Seerr address (e.g. `http://192.168.1.10:5055`) and API key (Seerr → Settings → General).
4. Save (and allow access to your Seerr if Chrome asks).

Use Seerr's direct address: one behind a login page such as Cloudflare Access won't work.

<br clear="right">

## Build it yourself

```
npm install
npm run build
```

Then in `chrome://extensions`, turn on Developer mode, click **Load unpacked** and pick the `dist` folder.

## Privacy

The extension stores only your Seerr address and API key, in Chrome, and talks only to your Seerr server. No analytics or tracking.
