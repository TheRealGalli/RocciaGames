<p align="center">
  <img src=".github/header.svg" alt="SUPERPERSONA by Roccia Games: action horror, sword, pistol, hordes" width="100%">
</p>

<h3 align="center">🗡️ The System does not make mistakes. You are its mistake.</h3>

<p align="center">
  <a href="https://therealgallo.itch.io/superpersona"><img src="https://img.shields.io/badge/play%20the%20demo-itch.io-cc0000?style=for-the-badge&logo=itchdotio&logoColor=white" alt="Play the demo on itch.io"></a>
  <a href="https://rocciagames.com"><img src="https://img.shields.io/badge/rocciagames.com-cc0000?style=for-the-badge&logo=googlechrome&logoColor=white" alt="rocciagames.com"></a>
  <a href="https://www.rocciamusic.com"><img src="https://img.shields.io/badge/the%20album-RocciaMusic.com-111111?style=for-the-badge&logo=applemusic&logoColor=white" alt="The album on RocciaMusic.com"></a>
  <a href="https://github.com/TheRealGalli"><img src="https://img.shields.io/badge/part%20of-Roccia%20Industries-111111?style=for-the-badge&logo=github&logoColor=white" alt="Part of Roccia Industries"></a>
</p>

---

**SUPERPERSONA** is the first game from **Roccia Games**, and it was born from an album.
You are a Corrupted Copy, thrown away by the System at the bottom of the Seal. Above you the factory is still running:
presses, chains, rooms that lock behind you. And in the dark, red eyes. More every time.

Walk in. The doors slam. The horde comes. You climb out with a sword, a pistol and a red cape.

> *Un'orda alla volta, una stanza alla volta.* 🔴

<p align="center">
  <img src="media/SUPERPERSONA-demo.jpg" alt="SUPERPERSONA title screen: Sala del Sigillo" width="80%">
</p>

### 🎮 What you can play today

A **2D demo**, free, in the browser on a computer, on [itch.io](https://therealgallo.itch.io/superpersona).
It is the first zone of the game: **the Sala del Sigillo** (the Hall of the Seal).

- ⚔️ **Sword and pistol, no switching menus.** Slashes, bursts, dashes, jumps and slams from above, chained without stopping.
- 👁️ **Hordes.** Dozens of red-eyed enemies, from every side and from above. Rooms lock until the last one drops.
- 👹 **Three mini bosses** guard the Seal: **the Jailer**, **the Presser** and **the Weaver** (*il Carceriere, il Pressatore, il Tessitore*), each with its own moves.
- 🕯️ **Light and dark.** You only see what your light reaches. The rest is eyes in the black.
- 😱 **Nightmares.** Eleven horror events that wake up in the rooms: the Wax Mother, the Moth of the Steps, the Jaw of the Drain, the Moray, the Machinist and more. Each one is a fight.
- 🦾 **Grafts.** Body parts from the album bolted onto the hero as crimson-and-gold war tech. They fire on your normal moves, no extra buttons.
- 🎲 **No climb is ever the same.** Roguelite runs, rooms built fresh every time.
- 🖥️ ASCII-and-pixel look, a soundtrack cut from the album, **keyboard and gamepad**.

<table align="center">
  <tr>
    <td align="center"><img src="media/orde.jpg" alt="Hordes" width="260"><br><b>Hordes</b></td>
    <td align="center"><img src="media/pistola.jpg" alt="Sword and pistol" width="260"><br><b>Sword and pistol</b></td>
    <td align="center"><img src="media/miniboss.jpg" alt="Mini bosses" width="260"><br><b>Mini bosses</b></td>
  </tr>
</table>

### 💿 The album is the map

SUPERPERSONA is also an album. **24 tracks, 24 zones, 24 bosses**: every zone of the game is a track.
The demo is zone one. Listen to the rest on [RocciaMusic.com](https://www.rocciamusic.com).

### 🧭 Where it's going

Today it's a 2D demo, built room by room.
Tomorrow it's **probably going 3D**. Same Seal, same hordes, same red eyes, one more dimension to run in.

### 🌐 The site

[rocciagames.com](https://rocciagames.com) is this repository: a tiny playable scene in the dark right on the opening screen,
the bestiary of mini bosses and nightmares in animated pixel art and ASCII, gameplay video, a link to the album,
and **Roccia Blank**, the King's kit (presentation only, 18+).

### 🪨 The Roccia family

Roccia means rock. The sword in the stone. Built to last.

🎵 [RocciaMusic](https://github.com/TheRealGalli/RocciaMusic) ·
🎮 [RocciaGames](https://github.com/TheRealGalli/RocciaGames) ·
🃏 [RocciaCards](https://github.com/TheRealGalli/RocciaCards) ·
💎 [RocciaKarats](https://github.com/TheRealGalli/RocciaKarats) ·
🧪 [RocciaElixir](https://github.com/TheRealGalli/RocciaElixir) ·
⚙️ [RocciaTech](https://github.com/TheRealGalli/RocciaTech) ·
🎛️ [Roccia Music MCP](https://github.com/TheRealGalli/rocciamusic-mcp)

Follow the build on [Instagram](https://www.instagram.com/therealgallo.recs/).

<details>
<summary><b>For developers</b></summary>

<br>

This repository is the **website** for SUPERPERSONA, served by **GitHub Pages** at
[rocciagames.com](https://rocciagames.com) (`CNAME`, `.nojekyll`). The game itself is developed separately; the demo is
published on [itch.io](https://therealgallo.itch.io/superpersona), and the site's "Play the demo" buttons open it in a new tab.

Plain HTML, CSS and JavaScript: no framework, no build step, no dependencies. Push to `main` and Pages serves it.

| File / folder | What it does |
|---|---|
| `index.html`, `stile.css` | the page (Italian) |
| `sito.js` | small site behaviours, demo link |
| `ascii.js` | ASCII engine: turns an image or animated frame into characters on a `<canvas>`; pauses off-screen, in hidden tabs and with reduced motion |
| `scena.js` | pixel-art scenes: the mini game in the dark at the top, animated mini bosses, the closing walk, ASCII backgrounds |
| `sfondo.js` | pixel background of the Play section, based on React Bits *PixelBlast* ([reactbits.dev](https://reactbits.dev)), rewritten without React |
| `avanza.js` | scroll-driven progress (writes a CSS `--t` variable from 0 to 1) |
| `blank.js`, `blank.css`, `piega.js` | the Roccia Blank scroll scenes and the die-cut that folds into a booklet, drawn in characters |
| `gioco-ascii/`, `gioco-mantello/` | read-only copies of game data and of the cape simulation (Verlet cloth, wind), regenerated from the game sources: don't edit them here |
| `media/` | cover, sprites, clips, share image; `video/` is the gameplay video page |
| `privacy.html`, `termini.html` | privacy and terms |

To preview locally, serve the folder with any static server, for example `python3 -m http.server`, and open `http://localhost:8000`.
The header image of this README lives in `.github/` so it never ships with the site.

</details>

---

<sub>© 2026 Roccia Games. All rights reserved: game, art, music and text are not free to reuse.</sub>
