# The Oracle Is Lying

*The Oracle Is Lying* is an interactive fiction website that first appears as **The Lunar Oracle**. Visitors can choose between three divination rituals, but all three draw from the same fortune assigned for that day. As visitors keep asking for answers, the moon and the interface start to change.

<<<<<<< HEAD
## How it works

- **Tarot** — Draw three cards for the past, present, and future.
- **I Ching** — Cast three coins six times to build a hexagram.
- **Omikuji** — Shake a fortune box and draw a numbered slip.
=======
The red reset button is available on the regular page for testing. Open `/?debug=true` to override the date, score, theme, corruption stage, or moon phase, or to open a ritual directly. The debug panel shows the active result and compares all three methods, including Tarot orientation scores, original and transformed hexagrams, preset coin totals, and the Omikuji slip. **Run fate consistency tests** checks all seven scores and their themes. Overrides use a temporary session. Daily progress is stored in the current browser profile.
>>>>>>> 19726b80783818d5e5692064e6cb09e7b93d1cb4

The site saves the daily fortune and reading progress in the browser. Repeated readings uncover new dialogue, visual changes, and a hidden ending. A new local date starts a new fortune.

## Assignment features

| Requirement                                               | Implementation                                                                                |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 4–6 interface states                                     | Six narrative stages, with an Overload transition.                                            |
| At least 3 dynamic behaviors                              | Daily fortune assignment, changing lunar phases, and corruption driven by completed readings. |
| At least 2 unconventional navigation or reveal mechanisms | Circular lunar navigation and a hidden lunar archive.                                         |
| At least 2 animations or transitions                      | Orbiting Tarot cards, coin casts, fortune-box shaking, and lunar collapse.                    |
| Responsive layout                                         | Adaptive orbits, touch controls, and alternate card selection on mobile.                      |

The site supports reduced motion, adjustable sound, and a skippable ending animation. Open **Credits and accessibility** on [the site](index.html) for sources and licenses.

## Credits

### Images and text

- **Rider–Waite–Smith Major Arcana** by Pamela Colman Smith. The original deck is public domain in the US and UK. The exact scans used here still need to be documented. [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Rider-Waite_tarot_deck)
- **Full Moon (PIA00405)** by NASA/JPL, used as a transparent cutout. The source identifies the photograph as public domain in the US. [Image and rights record](https://commons.wikimedia.org/wiki/File:Full_moon.png)
- **Chinese Cash Coins** by 5snake5, used as a visual reference for the fictional Taiyin Tongbao coins. [Image](https://commons.wikimedia.org/wiki/File:Chinese_cash_coins_a.jpg) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
- **The Yî King**, translated by James Legge. The project paraphrases the Great Image passages from Appendix II of the 1899 edition. [Source](https://prajnaquest.fr/downloads/BookofDzyan/ReferenceBooks/Muller/Legge_-_The_I_Ching_%281899%29.pdf)

### Sound

The Freesound releases below use [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The site varies playback level, pitch, filtering, and reversal.

- **Slow Echoing Wind Chimes 1** and **Dark Atmospheric Drone** by kkenny101. [Wind chimes](https://freesound.org/people/kkenny101/sounds/869199/) · [Drone](https://freesound.org/people/kkenny101/sounds/865550/) · [Original by bassimat](https://freesound.org/people/bassimat/sounds/867568/) · [Original uploaded by qubodup](https://freesound.org/people/qubodup/sounds/856611/)
- **Dark Drone 7** by nomiqbomi and **Shuffle Cards** by Breviceps. [Drone](https://freesound.org/people/nomiqbomi/sounds/579264/) · [Shuffle](https://freesound.org/people/Breviceps/sounds/447918/)
- **Coin Toss** by simosco and **FDP – Coin Flip 2** by FirediesProductions. [Toss](https://freesound.org/people/simosco/sounds/235533/) · [Flip](https://freesound.org/people/FirediesProductions/sounds/557115/)
- **Shaker Light** and **Shaker Heavy** by Anzbot. [Light](https://freesound.org/people/Anzbot/sounds/564964/) · [Heavy](https://freesound.org/people/Anzbot/sounds/564965/)
- **Paper Rustle** by BenjaminNelan. [Recording](https://freesound.org/people/BenjaminNelan/sounds/353125/)

### Fonts and data

- **Cinzel**, **Cormorant Garamond**, **Noto Serif JP and SC** (subset for the site), and **Share Tech Mono**. Each family’s [SIL Open Font License](https://openfontlicense.org/open-font-license-official-text/) is included under [assets/font](assets/font).
- Daily lunar phase and illumination data. [Sunrise-Sunset.org API](https://sunrise-sunset.org/api)
