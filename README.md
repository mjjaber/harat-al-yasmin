# Harat al-Yasmin (حارة الياسمين)

A 3D Islamic quiz game for phones and computers, spoken and written in Fusha Arabic. Pick a boy or a girl, walk around an old Damascus quarter and talk to its people. Each one opens a mini-game about Islam, the life of the Prophet Muhammad or the Hijrah.

Play: https://mjjaber.github.io/harat-al-yasmin/

## In the game

- 14 teachers and street games, with every question read aloud
- Coins, hasanat and charity projects that change the quarter
- Prayer times: reach the glowing circle in time to pray with the group
- A slow day and night, with the sun and the moon
- Up to 6 players on one device. Progress stays on that device.

## Controls

- Phone: drag on the left to walk, drag on the right to look around.
- Computer: WASD or arrow keys to walk, drag to look around.

## Run it

It is a static site with no build step. Serve the folder over HTTP:

```bash
npx http-server -p 8123
```

## Files

- `index.html`, `js/`, `sound/`, `voice/`: the game
- `js/lessons.js`: every question, answer and spoken line
- `tools/`: scripts that made the voices, the street murmur and the music

## Notes

- The voices are synthetic (Microsoft neural voices, made with `edge-tts`). The Quran and the adhan are never read by a synthetic voice.
- The religious content has not been reviewed by a scholar. If you find a mistake, please open an issue.
- 3D engine: [three.js](https://threejs.org), loaded from jsDelivr.
