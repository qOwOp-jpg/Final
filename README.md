# The Oracle Is Lying

Three Rituals, One Fate. A browser-based interactive fiction prototype built with HTML, CSS, and JavaScript modules.

Run `python -m http.server 8000` from this directory and visit `http://localhost:8000/`. The directory can also be served as a static GitHub Pages site.

The red reset button is available on the regular page for testing. Open `/?debug=true` to override the date, score, theme, corruption stage, or moon phase, or to open a ritual directly. The debug panel shows the active result and compares all three methods, including Tarot orientation scores, original and transformed hexagrams, preset coin totals, and the Omikuji slip. **Run fate consistency tests** checks all seven scores and their themes. Overrides use a temporary session. Daily progress is stored in the current browser profile.

The browser hashes its anonymous ID with the local date and uses the seeded result to lock one score, theme, and statement for that day. Each ritual also repeats its own first result throughout that day. Completed readings share one history and corruption counter. The reset clears progress and keeps that day's locked results. Profiles from the earlier prototype keep their anonymous ID and audio preference when migrating to the scored system.

Fortune themes and classes are in `js/fates.js`, Tarot scores are in `js/tarot-data.js`, and hexagram data is in `js/iching.js`. Tarot weights Past, Present, and Future at 20%, 30%, and 50%. I Ching uses the original score for stable lines and a 40% original / 60% transformed mix for changing lines, built bottom to top. Both apply the same half-point thresholds in `js/fate-logic.js` using integer tenths. Omikuji takes the anchored score directly and picks a numbered text variant for the anchored theme. The cross-cultural scoring and correspondences are original narrative choices for the project.

The moon uses a transparent cutout of the supplied photograph. Tarot, I Ching, and Omikuji use local card, coin, and box images. Drag the Omikuji box up and down, or focus it and press Enter or Space, until the note appears. The fortune slip is rendered as HTML. Turn on **Sound** to hear the local background tracks and interaction cues. Your sound and volume preferences are saved in your browser.

Below 768 px, the homepage keeps its circular entrances and the Tarot spread moves below the moon. **Draw a card** offers an alternate way to select from the orbit. Tap or drag the Omikuji box to shake it. Volume and Reset progress are inside **Settings**. Mobile layouts reduce decorative particles, echoes, and Overload text density.

Daily moon phase and illumination come from [Sunrise-Sunset.org](https://sunrise-sunset.org/api), measured at noon in the visitor's browser timezone using fixed Mississauga coordinates. The moon uses a local estimate if the API is unavailable.

The I Ching result includes short paraphrases of the Great Image (大象), separate from the game's daily fate text. The source is Appendix II of [James Legge&#39;s *The Yî King*](https://prajnaquest.fr/downloads/BookofDzyan/ReferenceBooks/Muller/Legge_-_The_I_Ching_%281899%29.pdf).

After Stage 05, touching the corrupted moon or completing the sixth reading starts the Overload interlude before the revelation. Use **Skip animation** or Escape to continue early. Reduced-motion mode shows a shorter, static sequence. **Preview overload** in debug mode plays it without changing the saved day.

### Corruption configuration

- `js/corruption.js` defines stage intensity, lunar pull, event frequency, trigger probabilities, cooldowns, and durations. Its shared event routes visual anomalies and substituted or reversed sounds. Cross-system ghosts draw from completed readings where available.
- `js/app.js` connects the controller to the existing ritual actions. At Stage 05, once a ritual has begun, inactivity can trigger the next normal action. Those actions still use the locked result and count only when the ritual finishes. The header wordmark remains a way back to the menu.
- `js/tarot.js`, `js/omikuji.js`, and `style.css` render corrupted labels, orbiting objects, visual corrections, slices, and echoes. Decorative layers ignore pointer input. The fake results only appear in those layers.
- `js/overload.js` converges the visible ritual motifs into the moon before the multilingual text sequence. `js/audio.js` mixes the local tracks and effects, lowers the pitch as corruption builds, and silences the Revelation. The source clips stay intact when an effect plays in reverse.
- In `?debug=true`, adjust intensity, lunar influence, and frequency, toggle cross-system effects or autonomy, and preview individual anomalies. **Test autonomous action** advances the current ritual once in a temporary session. **Preview collapse and overload** includes the convergence. **Preview overload** plays just the text sequence. **Reset active animations** clears the current effects.

### Image Credits

**Rider–Waite–Smith Tarot — Major Arcana**

- Artist: Pamela Colman Smith
- Year: 1909
- License: Public Domain
- Source: [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Rider-Waite_tarot_deck)

**Full Moon Image**

- Source: NASA / Wikimedia Commons
- License: Public Domain, subject to verification
- Source URL: [Full moon.png](https://commons.wikimedia.org/wiki/File:Full_moon.png)

**Traditional Chinese Cash Coins**

- Photographer: 5snake5
- License: CC0 1.0 (subject to verification)
- Source: [Chinese cash coins on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Chinese_cash_coins_a.jpg)
- Used as the visual basis for the fictional Taiyin Tongbao (太陰通寶) coin design.

### Sound credits

The Freesound source pages below list these nine clips as Creative Commons Zero (CC0). The site adjusts playback speed, level, and filtering, and reverses some cues during corruption.

- Ambient wind chimes and dark atmospheric drone by kkenny101. [Wind chimes](https://freesound.org/s/869199/) · [Atmospheric drone](https://freesound.org/s/865550/)
- Dark Drone 7 by nomiqbomi. [Track](https://freesound.org/s/579264/)
- Card shuffle by Breviceps. [Sound](https://freesound.org/s/447918/)
- Coin toss by simosco and coin flip by FirediesProductions. [Coin toss](https://freesound.org/people/simosco/sounds/235533/) · [Coin flip](https://freesound.org/people/FirediesProductions/sounds/557115/)
- Light and heavy shaker by Anzbot. [Light shaker](https://freesound.org/people/Anzbot/sounds/564964/) · [Heavy shaker](https://freesound.org/people/Anzbot/sounds/564965/)
- Paper rustle by BenjaminNelan. [Sound](https://freesound.org/people/BenjaminNelan/sounds/353125/)

Fonts are served locally from `assets/font`, with each family's SIL Open Font License alongside its font file. The two Noto fonts include the characters used by the current site. If you add new Chinese or Japanese text, its characters may need to be added to those subsets.
