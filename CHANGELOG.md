# Changelog

## 1.20.0

- New combo character `rex`: a baby T. rex with orange spikes that stomps from side to side, puffs up its cheeks and breathes fire. Enter makes it hop to the middle and breathe fire right away, Backspace startles it, and a combo milestone (50, 100 ...) earns a spin and a longer blast. `random` can pick it too.

## 1.19.1

- With `combo.character: random`, the pet now fades away 1 minute after a combo ends instead of 5. A pause of 5 minutes is rare while you work, so the same pet could stay for hours and `random` looked broken. You still get a different one each time VS Code starts, and a pet you picked yourself still dozes for 5 minutes.

## 1.19.0

- New `random` choice for `combo.character`: you get a different character each time VS Code starts, and each time the pet comes back after it has faded away (5 minutes after a combo ends). It never picks the same one twice in a row when it comes back. The editor and the Claude Code panel pick their own, so they can differ.

## 1.18.2

- `chubbyCat` is redrawn as a ginger tabby. It was a grey copy of the slim cat; now it is orange with dark tabby stripes on its forehead, cheeks, sides and tail, a cream V on its chest, wide triangle ears and a dark navy outline. Its head is as wide as its body, so it looks round. Its moves, including the new grooming, are the same.

## 1.18.1

- The cats' grooming is easy to tell now. Before, only a few light pixels blinked by the mouth. Now the cat (`cat` and `chubbyCat`) lifts a front paw, bows its head and licks it with a pink tongue, then washes its face with that paw from behind the ear down to the cheek. The paw has an outline so it stands out against the body, and grooming lasts a little longer so the whole wash can be seen.

## 1.18.0

- The combo pet now works like the number: there is one pet, and it moves to the editor group you type in instead of one pet waiting in every group. It still dozes where you left it when the combo ends, then fades away after 5 minutes (typing brings it right back). It hides while a Claude Code tab covers that spot, and comes back when you type again. The Claude Code panel keeps its own pet, and the Sessions list shows the number instead of a pet.

## 1.17.0

- Three new combo characters for winter: `soldier`, a wooden nutcracker toy soldier that marches in stiff steps, stands to attention, salutes and spins, with a wind-up key turning on its back (Enter: a high spinning jump and a salute); `penguin`, a little penguin in a red scarf that waddles from side to side with a little bounce on each step and flaps its wings to jump (Enter: a high flapping spin); `bunny`, a white bunny with pink ears and rosy cheeks that hops about like the frog.
- Fixed a dozing pet appearing in the Claude Code **Sessions** list in the side bar. That list is built from the same page as the Claude Code chat panel, so it got a pet too. A pet is now placed only in a Claude Code panel that has a prompt box; typing in the list's search box still shows the combo as before.

## 1.16.0

- New combo character `cuteFrog`: a soft pastel frog with sparkly dot eyes, rosy cheeks, a small smile and a cream belly. It plays like the `frog`.

## 1.15.0

- The `dog` is redrawn to look cuter: a big round head with floppy cream ears, two-by-two eyes with a sparkle, rosy cheeks and a small closed smile. It only sticks its tongue out when it pants or is happy, instead of all the time. Its size and moves are the same.
- New combo character `perkyDog`: an orange dog with pricked ears, a white muzzle and a blue collar. It plays like the dog.

## 1.14.0

- Two more combo characters for `atomPowerMode.combo.character`: `dog` trots from side to side wagging its tail, chases its tail in circles and jumps; `frog` hops about and leaps high, turning in the air as the combo grows. Enter makes the dog spin around twice and the frog jump high; Backspace and the milestone bow work as for the cats.
- With the editor split into groups, each group now has its own pet instead of one pet moving to wherever you type. The combo count shows under the pet of the group you are typing in; the others doze. Every group has its pet from the start, dozing, before you type there. Typing in a box that belongs to no group, such as Quick Open, wakes the pet of the active group, so no pet appears at the top right of the window any more.
- The Claude Code panel keeps its pet in view when you go back to the editor; only its count hides. An editor pet hides only where a Claude Code panel that is on screen covers it (Claude opened as an editor tab), so every group and the panel each show one pet.
- Fixed two combo cats showing at once, one over the Claude Code panel. When you typed in a box such as Quick Open or Find and the focus moved to the panel right away, the editor side's cat was shown again by the keystroke it was still handling, after it had already been hidden for the focus change. A keystroke now checks the focus before it shows the cat.

## 1.13.0

- New setting `atomPowerMode.combo.display`: `number` (default, the big combo count as before) or `character`, a pixel cat sitting where the count was, with the count small at its feet. While you type the cat plays in place, more lively as the combo grows: it grooms, stretches, curls up for a nap and pounces. Enter makes it pounce, Backspace startles it (a drop of sweat), and at 50, 100 … combos it bows and hearts pop out. When the combo ends it dozes off; once it has settled it is no longer redrawn, so it costs nothing while you read.
- New setting `atomPowerMode.combo.character`: `cat` (slim, default) or `chubbyCat`.
- The Claude Code panel gets its own cat. The editor side and the panel count combos separately, so only the side that has the input focus shows its cat; the other one hides until you type there again.

## 1.12.0

- Screen shake waits until you are on a roll: no shake while you read or make small edits, then it starts gently at combo 30 and reaches the full `shake.intensity` at combo 100. New setting `atomPowerMode.shake.minCombo` (default 30); set it to `0` for the old behavior (shake on every keystroke). The SAVED! stamp follows the same rule.
- New command **Atom Power Mode: Choose Effect (live preview)**: a list of all particle shapes and typing effects, and a panel beside it that types sample code with the highlighted one, using the same engine and your other settings. Enter saves the choice, Esc changes nothing. Your picture is previewed with the pictures set in `particleImage`.
- After an update that adds a new setting, you no longer get a second "Reload Window" prompt after the restart. Right after **Restart Extensions**, a new setting's default was not available yet, so it was left out of the settings file and then filled in on the next start, which looked like a settings change. Missing values now fall back to the defaults in the extension manifest.

## 1.11.0

- 9 new typing effects for `atomPowerMode.particleShape`, drawn as small animations instead of particles: `sakura` (cherry blossom petals), `daisy`, `snow`, `firefly`, `meteor` (little shooting stars in varied shapes), `floatchar` (the typed character floats up), `fireworks` (a rocket bursting as a chrysanthemum, willow or heart), `bubble` (soap bubbles) and `dandelion` (dandelion seeds). Enter makes a bigger one; Backspace pulls the same shapes into the cursor. `particleSize` scales them (4 = original size).
- The `particleShape` list is grouped and ordered: Particle (square, star, heart) · Effect · Picture (your picture, last). Saved values are unchanged.
- Removed the `char` particle shape: `floatchar` replaces it, and an existing `char` setting is treated as `floatchar`.

## 1.10.0

- Setting changes now apply with a window reload instead of a VS Code restart: the prompt has a **Reload Window** button, and both the editor and the Claude Code panel pick up the new settings. Settings are written to a separate `atom-power-mode.json` next to the injected script and read without cache on every load (a window reload reuses the cached script, so it could not see new settings before). Turning Power Mode on or off, and the first start after installing or updating the extension, still ask for a restart.

## 1.9.0

- Pictures left out of `particleImage` (over 1 MB, past the 20th in a folder, or past 4 MB in all) are now named in a warning, shown once until the list changes. Before, they were dropped silently.

## 1.8.1

- Marketplace summary and README feature list cover the 1.7.0 and 1.8.0 features (exclamation tones, Choose Exclamations, milestone effect levels, picture folders). No code change.

## 1.8.0

- New setting `atomPowerMode.combo.exclamationStyle`: exclamations in a `polite` (Well done.), `hype` (Super!, default, as before) or `hip` (No cap!) tone, in each of the four languages. With `mixed`, the four languages of the chosen tone are mixed.
- New command **Atom Power Mode: Choose Exclamations**: pick the language, then the tone, with real exclamations shown as a preview.
- New setting `atomPowerMode.combo.milestoneEffect`: `subtle` (new default: a small "N COMBO!" under the combo counter, no flash, does not cover the code), `full` (the previous big effect) or `off`. It replaces `combo.milestones`; if you had turned that off, the effect stays off until you set `milestoneEffect`.
- Several settings changed at once (as the command does) now give one restart prompt instead of one per setting.

## 1.7.0

- `atomPowerMode.particleImage` also takes a folder: each particle picks one of the pictures in it at random (up to 20 pictures, 4 MB in all, read in name order). A single file works as before. Pictures added to the folder later are picked up at the next VS Code start or with "Re-apply Injection".

## 1.6.3

- Always runs on the local side (`extensionKind: ui`): in a WSL, SSH or Dev Container window it used to be installed on the remote side, where it cannot patch your local VS Code, so the effects did not appear.
- README: what to do when an update does not show or reinstalling brings back the old version.

## 1.6.2

- Marketplace page: Korean section and the short description now cover the new features, and a how-to for picture particles was added. No code changes.

## 1.6.1

- Picture particles are calmer: one picture per key (three on Enter) instead of a dozen, flying less sideways and barely spinning, so the picture stays recognizable. `particleCount` now applies only to the other shapes.

## 1.6.0

- Your own picture as particles: set `atomPowerMode.particleShape` to `image` and `atomPowerMode.particleImage` to the full path of a PNG, JPG, GIF, WebP or SVG file (up to 1 MB). If the file cannot be read, squares are used. Editing the picture file itself is picked up at the next VS Code start.

## 1.5.0

- Combo milestones: at 50, 100, 200, 500 and every 1000 combos the screen edges flash and a big "N COMBO!" with an exclamation pops up. Setting `atomPowerMode.combo.milestones` (default on).
- New setting `atomPowerMode.particleShape`: `square` (default), `star`, `heart` or `char` (the typed character; for IME input, the last composed character).
- New setting `atomPowerMode.keyEffects` (default on): Enter shoots a firework, Backspace sucks particles into the caret, Ctrl+S stamps SAVED! in the code editor (the save itself is not affected).

## 1.4.0

- New setting `atomPowerMode.combo.exclamationLanguage`: combo exclamations in `en` (default), `ko`, `ja`, `zh` or `mixed` (all four at random). CJK fonts added to the exclamation font list.

## 1.3.1

- After a setting change, ask to restart VS Code instead of reloading the window — a window reload did not always pick up the re-injected script. (Same prompt as after a VS Code update.)
- The prompt button now restarts VS Code (quits, then a small detached helper starts VS Code again once it has exited) instead of only quitting. If the quit is cancelled, nothing is relaunched.
- Stop asking to reload webviews on every start when the Claude Code UI Enhancer (chat-colors) extension is installed: both extensions used to move their block to the end of webview/index.js in turn. An identical block is now left where it is.

## 1.3.0

- Effects now also work in workbench text inputs: the command palette, search and find boxes (rainbow particles at the caret, input shake, combo).
- New setting `atomPowerMode.colorMode`: `rainbow` (default) or `syntax` (color of the typed token) for the code editor.
- Rainbow bursts now spread over the whole color wheel in every keystroke.
- Claude Code input: particles now start at the caret when it sits at an element boundary (previously the start of the box).

## 1.2.0

- Power Mode now also works in the Claude Code chat panel: the prompt box and text inputs such as session search get rainbow particles at the caret, input shake and the combo counter.
- The Claude Code webview is patched by appending a marked block to its `webview/index.js`; it is removed byte-for-byte on Disable, when `atomPowerMode.claudeCode.enabled` is turned off, and on uninstall, and re-applied after Claude Code updates.
- New setting `atomPowerMode.claudeCode.enabled` (default `true`).

## 1.1.2

- After the injection changes `workbench.html` (enable, disable, re-apply after a VS Code update), ask to quit and restart VS Code instead of reloading the window — a reload keeps the old checksums in memory and shows the "corrupt installation" warning once.
- Setting changes still only need a window reload.

## 1.1.1

- Add a demo GIF and a Marketplace link to the README.

## 1.1.0

- Uninstalling the extension now removes the injection and restores the checksum (on the next VS Code restart).
- Disable now restores `workbench.html` byte-for-byte (keeps original line endings and indentation).
- English UI with Korean localization; extension icon and marketplace metadata.

## 1.0.3

- Update the `workbench.html` checksum in `product.json` so VS Code no longer shows the "installation appears to be corrupt" warning.

## 1.0.2

- Initial release: canvas particles in syntax colors, screen shake and an Atom-style combo counter.
