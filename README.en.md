<div align="center">

[Русский](README.md) · **English**

# 📹 IBUKI // BODYCAM

**A short first-person horror game, right in your browser**

*Call № 414 · December 22nd, 23:14 · callsign “Seven”*

[![PLAY](https://img.shields.io/badge/%E2%96%B6%20PLAY-in%20your%20browser-ffe08a?style=for-the-badge&labelColor=111111)](https://nahidacosplay2.github.io/ibuki_horror/?lang=en)

Nothing to download or install · desktop and mobile

<img src="docs/en/door.jpg" alt="Ibuki greets you at the door of house 414" width="820">

</div>

---

## 🎄 The story

The neighbors report a child laughing and glass breaking. There are no adults on record at that address.
You are Officer Reed, wearing a bodycam. Ibuki opens the door, and she is very happy to have a guest. **Very.**

- 🔦 A 3D house, a flashlight and a bodycam look
- 🗣️ Voiced lines with subtitles (Ibuki speaks Japanese, the police speak English)
- 🌍 English and Russian, switchable on the title screen
- 🔀 **3 endings** — your choices matter

<table>
  <tr>
    <td width="50%"><img src="docs/en/porch.jpg" alt="The porch at night"></td>
    <td width="50%"><img src="docs/en/room.jpg" alt="The living room with a Christmas tree and Ibuki"></td>
  </tr>
</table>

## 🎮 Controls

| Action | Desktop | Mobile |
|---|---|---|
| Move | `W` `A` `S` `D` | left thumb |
| Look | mouse | right thumb |
| Use | `E` or click | `E` or tap |
| Flashlight | `F` | 🔦 |
| Run | `Shift` | — |
| Hold breath | `Space` | on-screen button |
| Pause | `Esc` | on-screen button |

> [!TIP]
> Play with headphones in a dark room.

> [!WARNING]
> Contains jumpscares and flickering lights (no blood). You can enable “less flicker and flashing” on the title screen.

## 🛠️ For developers

You need Node.js. The game is made with [three.js](https://threejs.org/) and bundled by [esbuild](https://esbuild.github.io/) into a single HTML file.

```bash
cd ibuki-bodycam
npm ci
npm run build   # → play/index.html
```

The built `play/index.html` opens straight from disk.

| Folder | Contents |
|---|---|
| `ibuki-bodycam/src` | game code and script |
| `ibuki-bodycam/art`, `audio` | graphics, fonts, voices |
| `ibuki-bodycam/tools` | build and asset processing |

Translations live next to the Russian text: subtitles in `src/lines.js`, story strings in `src/story.js` as `tr('русский', 'English')`, and title-screen text in `data-en` attributes in `src/index.html`.

Every push to `main` publishes the game to GitHub Pages ([workflow](.github/workflows/pages.yml)).

## 📜 Credits and copyright

An unofficial, non-commercial fan project, not affiliated with the rights holders.
Blue Archive © NEXON Games / Yostar. Ibuki’s voice by Natsumi Haruse (files from [SchaleDB](https://schaledb.com/)).
