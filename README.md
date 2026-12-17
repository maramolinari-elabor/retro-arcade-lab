# 🕹️ Retro Arcade Lab

Una sala giochi in stile anni '70, '80 e '90, costruita con HTML5 Canvas e JavaScript puro:
niente librerie, niente build, niente file audio (i suoni sono sintetizzati al volo).

**▶ Gioca online:** https://maramolinari-elabor.github.io/retro-arcade-lab/

## Giochi

| Gioco | Epoca | Genere |
|-------|-------|--------|
| [Sciame Stellare](https://maramolinari-elabor.github.io/retro-arcade-lab/games/sciame-stellare/) | '80 | Sparatutto spaziale con ondate bonus |
| [Gatto Cometa](https://maramolinari-elabor.github.io/retro-arcade-lab/games/gatto-cometa/) | '80 | Arcade: acchiappa e schiva |

## Comandi

Frecce / WASD per muoversi · **Z** azione · **X** secondaria · **Invio** start ·
**P** pausa · **M** audio · **C** effetto CRT

## Attrezzi

- **Editor sprite** (`tools/sprite-editor.html`): disegna pixel art e copia il codice.
- **Lab suoni** (`tools/sound-lab.html`): effetti sonori e jingle chiptune.

## Provare in locale

Basta un doppio clic su `index.html`.

## Struttura

```
index.html          sala giochi
engine/retro.js     mini-motore condiviso
games/registry.js   elenco dei giochi
games/<gioco>/      un gioco = una cartella
tools/              editor sprite, lab suoni, server locale
```
