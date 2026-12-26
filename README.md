# ตองหนาม ป่าอสูร (Tongnam)

An original 2D action platformer in Thai. You play Tongnam, a green leaf-backed dinosaur, through three monster stages with bosses and permanent upgrades. Play solo, or in co-op with up to 4 players using a 5-letter room code.

No build step: it is plain HTML and JavaScript.

## Put it online

1. Push these files to the root of a GitHub repository.
2. Open **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.
3. After a minute or so the game is at `https://YOUR-NAME.github.io/YOUR-REPO/`.

Solo play works straight away. Co-op needs Firebase.

## Turn on co-op

1. In the [Firebase console](https://console.firebase.google.com/), create a project or open one you have.
2. **Authentication > Sign-in method**: enable **Anonymous**.
3. **Realtime Database**: create a database. Singapore is the closest region to Thailand.
4. In the database's **Rules** tab, paste `database.rules.json` and publish. If the project already runs another app, do not replace its rules: add only the `rooms` block inside the existing `rules`.
5. **Project settings > Your apps**: add a web app and copy its `firebaseConfig`.
6. In `firebase-config.js`, replace `null` with that object. Check that it includes `databaseURL`.

The web config is meant to be public. Access is controlled by the database rules.

## Controls

| Key | Action |
|---|---|
| Left / Right, or A / D | Walk |
| Space, Up or W | Jump, again in the air for a double jump |
| X or J | Tail swing, also bats shots back |
| C or K | Fire thorns |
| Esc or P | Menu |

Touch buttons appear on phones.

## How co-op works

- One player's browser (the host) runs the monsters and bosses. Everyone else runs their own dinosaur and sends hits to the host.
- If the host leaves or hides the tab, another player takes over.
- Damage reports come from players' browsers, so this suits playing with friends, not competitive play.
- Amber and upgrades are saved in each player's own browser.

## Files

| File | Purpose |
|---|---|
| `index.html` | The whole game |
| `net.js` | Firebase connection |
| `firebase-config.js` | Your Firebase settings |
| `database.rules.json` | Realtime Database security rules |
