# Atom Power Mode (Canvas)

Brings Atom's [activate-power-mode](https://github.com/JoelBesada/activate-power-mode) to VS Code.

**Install:** [VS Code Marketplace — Atom Power Mode (Canvas)](https://marketplace.visualstudio.com/items?itemName=pks424.atom-power-mode)
or search `Atom Power Mode` in the Extensions view (`ext install pks424.atom-power-mode`).

![Atom Power Mode demo](images/demo.gif)

Unlike decoration/GIF based power-mode extensions, this one draws on a **real canvas inside the workbench**:

- **Physics particles** burst from the cursor on every keystroke, colored with the **syntax color of the token you just typed**
- **Screen shake** once you are on a roll: still while you read or make small edits, starting gently at combo 30 (`shake.minCombo`)
- **Atom-style combo counter** with exclamations (Super!, Radical! ...), or a **pixel pet** in its place (`combo.display`): a cat that licks its paw and washes its face, naps and pounces, a dog (a round white puppy, or an orange one with pricked ears) that trots about and chases its tail, a frog (green, or a soft pastel one) or a white bunny that hops and jumps high, a wooden toy soldier that marches and salutes, a penguin in a red scarf that waddles and flaps, or a baby T. rex that stomps about and breathes fire; like the number there is just one, following the editor group you type in and dozing off there when the combo ends (it fades away after 5 minutes)
- **Other inputs too**: the command palette, search and find boxes, and the Claude Code panel (prompt box and session search) get rainbow particles at the caret, input shake and the combo
- **`colorMode`**: rainbow everywhere (default), or syntax colors of the typed token in the code editor
- **Combo milestones**: at 50, 100, 200, 500 and every 1000 combos a "N COMBO!" pops up: small under the counter (default) or big in the middle with a screen-edge flash
- **Exclamations in your language and tone**: English, Korean, Japanese, Chinese or all mixed, in a polite, hype or hip tone, picked with a preview by **Atom Power Mode: Choose Exclamations**
- **Particle shapes**: squares, stars, hearts, or **your own pictures** (a frog, your cat ...): one file, or a folder picked at random
- **Typing effects**: 9 animated effects instead of particles: cherry blossom petals, daisies, snowflakes, fireflies, little shooting stars, the typed character floating up, fireworks (chrysanthemum, willow or heart bursts), soap bubbles and dandelion seeds. Enter makes a bigger one, and Backspace pulls the same shapes into the cursor. **Atom Power Mode: Choose Effect** previews each one live beside the list before you pick
- **Per-key effects**: Enter shoots a firework, Backspace sucks particles in, Ctrl+S stamps SAVED!
- **Settings apply with a window reload**: change a setting, press **Reload Window** in the prompt, no VS Code restart

> **⚠ How it works — please read before installing.**
> VS Code extensions cannot draw over the editor, so this extension adds one `<script>` line to VS Code's own `workbench.html`
> and updates the matching checksum in `product.json` so VS Code does not show the *"installation appears to be corrupt"* warning.
>
> - Changes are reverted by **Atom Power Mode: Disable**, and automatically when you **uninstall** the extension (on the next VS Code restart).
> - A VS Code update replaces both files; the extension re-applies itself on the next start and asks you to restart VS Code.
> - **Claude Code panel**: the panel is a separate webview the workbench script cannot reach, so the extension appends a marked block to the Claude Code extension's `webview/index.js`. It is removed byte-for-byte by **Disable**, by turning off `atomPowerMode.claudeCode.enabled`, and on uninstall. After a Claude Code update it is re-applied and you are asked to reload webviews. A future Claude Code version may stop this from working; the editor effects are not affected.
> - If VS Code is installed system-wide (e.g. `C:\Program Files`), run VS Code as administrator once and then run **Atom Power Mode: Re-apply Injection**.

## Your own picture as particles

Prepare a transparent PNG (up to 1 MB), point the settings at it and reload the window when asked. One picture floats up per key (three on Enter).

```json
"atomPowerMode.particleShape": "image",
"atomPowerMode.particleImage": "C:/Users/me/Pictures/frog.png"
```

Point it at a folder instead and each particle picks one of the pictures in it at random (up to 20 pictures, 4 MB in all, read in name order). Pictures added to the folder later are picked up with "Atom Power Mode: Re-apply Injection" and a window reload, or at the next VS Code start. If a picture is left out because of these limits (over 1 MB, past the 20th, or past 4 MB in all), a warning names it once, so you know which one to shrink.

```json
"atomPowerMode.particleImage": "C:/Users/me/Pictures/power"
```

## Commands

| Command | Description |
|---|---|
| `Atom Power Mode: Enable` | Enable and inject |
| `Atom Power Mode: Disable` | Disable and remove the injection |
| `Atom Power Mode: Re-apply Injection` | Force re-injection (e.g. after a VS Code update) |
| `Atom Power Mode: Choose Exclamations` | Pick the exclamation language and tone with a preview |
| `Atom Power Mode: Choose Effect (live preview)` | Pick the particle shape or typing effect; moving through the list types sample code in a panel beside it with that effect. Enter saves, Esc changes nothing |

## Settings (`atomPowerMode.*`)

| Setting | Default | Description |
|---|---|---|
| `enabled` | `true` | Power Mode on/off |
| `particleCount` | `12` | Particles per keystroke (±50% random; picture particles: 1, 3 on Enter) |
| `particleSize` | `3.5` | Particle size (px). Also scales the typing effects (4 = original size) |
| `gravity` | `0.12` | Gravity |
| `maxParticles` | `500` | Max particles alive at once |
| `shake.enabled` | `true` | Screen shake on/off |
| `shake.intensity` | `3` | Shake intensity (px) |
| `shake.duration` | `90` | Shake duration (ms) |
| `shake.minCombo` | `30` | Start shaking at this combo, gently at first and at full intensity by combo 100. `0` = shake on every keystroke, as before 1.12.0 |
| `combo.enabled` | `true` | Show the combo counter |
| `combo.timeout` | `10` | Seconds until the combo resets (0 = never) |
| `combo.activationThreshold` | `0` | Only show effects at or above this combo |
| `combo.exclamations` | `true` | Show an exclamation every 10 combos |
| `combo.exclamationLanguage` | `en` | Exclamation language: `en`, `ko`, `ja`, `zh` or `mixed` |
| `combo.exclamationStyle` | `hype` | Exclamation tone: `polite` (Well done.), `hype` (Super!) or `hip` (No cap!). **Atom Power Mode: Choose Exclamations** picks language and tone with a preview |
| `combo.milestoneEffect` | `subtle` | Effect at 50, 100, 200, 500 and every 1000 combos: `full` (screen-edge flash and a big count in the middle), `subtle` (small count under the counter) or `off` |
| `combo.display` | `number` | `number`: the big combo count. `character`: a pixel pet sits in its place with the count small at its feet; it plays while you type and dozes off when the combo ends (not redrawn while asleep). Like the number, there is one pet: it moves to the editor group you type in and stays there dozing when the combo ends, fading away after 5 minutes (hidden while a Claude Code tab covers that spot). The Claude Code panel has its own pet; the Sessions list shows the number instead |
| `combo.character` | `cat` | The pet for `combo.display: character`: `cat` (slim), `chubbyCat` (round ginger tabby), `dog` (round white puppy), `perkyDog` (orange, pricked ears), `frog`, `cuteFrog` (soft pastel frog), `soldier` (wooden toy soldier), `penguin`, `bunny`, `rex` (baby T. rex that breathes fire), or `random` (a different one each time VS Code starts and each time the pet comes back after fading away, which takes 1 minute instead of 5) |
| `claudeCode.enabled` | `true` | Also show effects in the Claude Code chat input (rainbow colors) |
| `colorMode` | `rainbow` | Code editor particle color: `rainbow` or `syntax` (color of the typed token). Other inputs are always rainbow |
| `particleShape` | `square` | `square`, `star`, `heart` or `image` (your picture); or a typing effect: `sakura`, `daisy`, `snow`, `firefly`, `meteor`, `floatchar`, `fireworks`, `bubble`, `dandelion`. The old `char` value now works as `floatchar`. **Atom Power Mode: Choose Effect** previews them live |
| `particleImage` | `""` | Full path of the picture, or of a folder of pictures picked at random, for `particleShape: image` (PNG/JPG/GIF/WebP/SVG, up to 1 MB each, folder up to 20 pictures; transparent PNG recommended). Falls back to squares if nothing can be read |
| `keyEffects` | `true` | Enter firework, Backspace implosion, Ctrl+S SAVED! stamp (code editor) |

Changing a setting applies it automatically and asks you to reload the window: press **Reload Window** in the prompt (the editor and the Claude Code panel both pick it up). Settings are written to a separate `atom-power-mode.json` next to the script and read fresh on every load, while the script itself is cached until VS Code restarts. So turning Power Mode on or off, and the first start after installing or updating the extension, still ask you to restart VS Code; the **Restart VS Code** button quits and starts VS Code again for you.

**Update not showing, or still the old effect after reinstalling?** Quit VS Code completely (close every window), start it again, then install the extension. VS Code removes an uninstalled extension only on the next start, so reinstalling before that brings the old version back.

## Credits

Inspired by [activate-power-mode](https://github.com/JoelBesada/activate-power-mode) by Joel Besada.

---

## 한국어

Atom 에디터의 activate-power-mode를 VS Code로 옮긴 확장입니다. 워크벤치에 캔버스를 직접 띄워 **물리 파티클 + 화면 흔들림 + 콤보 카운터**를 보여주고, 콤보 고비 연출(작게·크게·끔)·감탄사 언어와 말투·파티클 모양(내 그림, 그림 폴더 포함)·키별 효과를 더했습니다. 화면 흔들림은 코드를 읽거나 조금 고칠 때는 멈춰 있다가 콤보 30부터 약하게 시작합니다(`shake.minCombo`, 0이면 키마다 흔들림).

**설치**: [VS Code 마켓플레이스](https://marketplace.visualstudio.com/items?itemName=pks424.atom-power-mode) 또는 확장 탭에서 `Atom Power Mode` 검색

**동작 방식(설치 전 확인)**: VS Code 확장은 에디터 위에 그림을 그릴 수 없어서, VS Code 설치 폴더의 `workbench.html`에 스크립트 한 줄을 추가하고 `product.json`의 해당 체크섬을 맞춰 *"설치가 손상된 것 같습니다"* 경고가 뜨지 않게 합니다.

- **Atom Power Mode: 비활성화** 명령이나 **확장 삭제**(다음 VS Code 재시작 시) 때 원래대로 되돌립니다.
- VS Code 업데이트 후에는 다음 시작 때 자동으로 다시 적용하고 VS Code 재시작을 안내합니다. 설정을 바꿨을 때는 재시작 없이 **창 다시 로드**만 안내합니다(편집기와 Claude Code 패널 모두 반영). 설정은 스크립트 옆의 `atom-power-mode.json`에 따로 쓰고 매번 새로 읽기 때문입니다. 스크립트 자체는 VS Code를 재시작할 때까지 캐시에 남으므로, 켜기·끄기와 확장 설치·업데이트 직후에는 여전히 재시작을 안내합니다.
- **Claude Code 패널**: 패널은 별도 웹뷰라 위 주입이 닿지 않아, Claude Code 확장의 `webview/index.js` 끝에 표식 블록을 덧붙입니다(입력창·세션 검색창에 무지개 파티클·흔들림·콤보). 비활성화, `atomPowerMode.claudeCode.enabled` 끄기, 확장 삭제 때 원래대로 되돌리고, Claude Code 업데이트 후에는 다시 붙인 뒤 웹뷰 다시 로드를 안내합니다. 이후 Claude Code 버전에 따라 이 기능만 동작하지 않을 수 있습니다.
- 시스템 전체 설치본(`C:\Program Files` 등)은 VS Code를 관리자 권한으로 한 번 실행한 뒤 **Atom Power Mode: 다시 주입**을 실행하세요.

**재미 요소**

- **콤보 캐릭터**: 콤보 숫자 자리에 도트 캐릭터를 앉힐 수 있습니다(`combo.display`: `character`, 숫자는 발밑에 작게). 마른 고양이(기본)·통통 치즈냥·강아지(동글, 처진 귀)·강아지(쫑긋, 주황)·개구리·개구리(말랑, 파스텔)·병정(호두까기)·펭귄·토끼·아기 티라노(불 뿜기) 중 고릅니다(`combo.character`). 랜덤(`random`)으로 두면 VS Code 를 켤 때와 캐릭터가 사라졌다 다시 나타날 때마다 다른 캐릭터가 나옵니다(랜덤이면 5분이 아니라 1분 만에 사라집니다). 고양이는 그 자리에서 그루밍(앞발을 들어 핥고 그 발로 귀 뒤부터 볼까지 얼굴 닦기)·기지개·또아리 낮잠·덮치기를 하고, 강아지는 좌우로 총총 오가며 꼬리를 붕붕 흔들고 꼬리를 쫓아 빙글 돌고, 개구리·토끼는 좌우로 콩콩 뛰어다니다 높이 뜁니다. 병정은 딱딱 행진하다 차렷·경례하고 빙글 돌며, 펭귄은 뒤뚱뒤뚱 오가다 날개를 펴고 폴짝 뜁니다. 콤보가 클수록 활발해집니다. Enter 는 고양이 덮치기·강아지 빙글빙글·개구리 높이뛰기·병정 공중 회전 후 경례·펭귄 날개 펴고 높이뛰기, Backspace 는 깜짝 놀라 땀방울, 50·100… 콤보에는 꾸벅 인사와 하트가 나옵니다. 콤보가 끝나면 졸고, 자세가 가라앉은 뒤에는 다시 그리지 않아 쉬는 동안 CPU를 쓰지 않습니다. 숫자처럼 캐릭터도 한 마리뿐이라, 에디터 창을 나눠 두면 지금 입력하는 창의 우측 상단으로 옮겨 가고 콤보가 끝나면 그 자리에서 졸다가 5분이 지나면 흐려지며 사라집니다(다시 입력하면 바로 나타납니다. 그 자리를 Claude Code 탭이 덮으면 숨습니다). Claude Code 패널에는 캐릭터가 따로 있고, Sessions 목록에는 숫자가 나옵니다.
- **콤보 고비 연출**: 50·100·200·500·1000 콤보마다 "N COMBO!"가 뜹니다. 작게(기본, 콤보 숫자 아래)·크게(화면 테두리 번쩍 + 가운데 큰 글씨)·끔 중 고릅니다(`combo.milestoneEffect`).
- **감탄사 언어**: 영어·한국어·일본어·중국어·섞어서 중 고릅니다(`combo.exclamationLanguage`).
- **감탄사 말투**: 점잖은(훌륭합니다·순조롭네요 …)·인싸(대박!·폼 미쳤다!·가즈아! …)·힙한(오히려 좋아!·킹받네!·갓생 코딩! …) 중 고릅니다(`combo.exclamationStyle`). 명령 팔레트의 **Atom Power Mode: 감탄사 고르기**로 언어와 말투를 예시를 보며 고를 수 있습니다.
- **파티클 모양**: 사각형·별·하트, 또는 **내 그림**(개구리, 우리 집 고양이 …)으로 바꿉니다(`particleShape`). 그림 파일 하나 대신 폴더를 넣으면 여러 그림이 무작위로 섞여 튑니다.
- **타자 효과 9가지**: 파티클 대신 벚꽃잎·데이지·눈송이·반딧불이·별똥별·글자 떠오르기·불꽃놀이(국화·버드나무·하트로 터짐)·비눗방울·민들레 홀씨 중 고릅니다(`particleShape`). Enter 는 더 크게 나오고, Backspace 는 같은 모양이 커서로 빨려 듭니다. 크기는 `particleSize` 로 함께 조절됩니다. 명령 팔레트의 **Atom Power Mode: 효과 고르기**를 쓰면 목록에서 항목을 옮길 때마다 옆 창에서 그 효과로 타자를 쳐 보여 줍니다(Enter 로 저장, Esc 는 그대로).
- **키별 효과**: Enter는 폭죽, Backspace는 커서로 빨려 들기, Ctrl+S는 편집기에 SAVED! 도장(`keyEffects`).
- **설정은 창 다시 로드로 반영**: 설정을 바꾸고 안내의 **창 다시 로드** 버튼만 누르면 됩니다(VS Code 재시작 불필요).

**내 그림으로 파티클 만들기**: 배경이 투명한 PNG(1MB 이하)를 준비해 설정에 넣고, 안내가 뜨면 창을 다시 로드합니다. 그림은 키 하나에 1장(Enter는 3장)씩 떠오릅니다.

```json
"atomPowerMode.particleShape": "image",
"atomPowerMode.particleImage": "C:/Users/me/Pictures/frog.png"
```

파일 대신 폴더를 넣으면 파티클마다 폴더 안 그림 중 하나가 무작위로 튑니다(이름순으로 최대 20장, 합계 4MB). 나중에 폴더에 넣은 그림은 "Atom Power Mode: Re-apply Injection"을 실행한 뒤 창을 다시 로드하거나, VS Code를 다시 시작하면 반영됩니다. 이 한도(한 장 1MB, 20장, 합계 4MB)에 걸려 빠진 그림이 있으면 어떤 그림인지 경고로 한 번 알려 주니, 그 그림만 줄이면 됩니다.

```json
"atomPowerMode.particleImage": "C:/Users/me/Pictures/power"
```

명령 팔레트·검색·찾기 같은 입력칸과 Claude Code 패널에서도 무지개 파티클이 나옵니다. 코드 편집기도 기본은 무지개이고, `atomPowerMode.colorMode`를 `syntax`로 바꾸면 친 글자의 문법 색으로 튑니다.

설정은 VS Code 설정 화면에서 `Atom Power Mode`로 검색하면 한국어 설명과 함께 볼 수 있습니다.

**업데이트가 안 보이거나, 다시 설치해도 예전 효과 그대로일 때**: VS Code 창을 모두 닫아 완전히 끈 뒤 다시 켜고 설치하세요. VS Code는 삭제한 확장을 다음 시작 때 실제로 지우기 때문에, 그 전에 다시 설치하면 예전 버전이 되살아납니다.
