# LabelRush

**Which facts are worth paying for?** A browser game about choosing data, for ages 11 to 16.

![A rover on Mars above the five levels](media/home.jpg)

Mara's crew on Mars needs water. You have 12 credits to teach her rover where to drill. Buy sensor readings, look at which ones tell ice from rock, train a real model and see who pays for its mistakes.

Python and scikit-learn run inside the browser. There's no server, no account and no upload.

| | |
| --- | --- |
| ![Two readings on one plot](media/readings.jpg) | ![The rover's result on the map](media/result.jpg) |
| Two weak readings can be strong together. | Each wrong call can say why the model made it. |

## Play it

**On the web.** [labelrush.vercel.app](https://labelrush.vercel.app). The first training run takes longest, because Python has to start.

**On your computer.** You need Python 3.10 or later and Chrome.

```sh
python start.py
```

**As one offline file.** This writes a single 55 MB page that works with no internet.

```sh
python onefile.py dist LabelRush-Survey.html
```

## What's inside

Six worlds. Mars, Reef, Forest, Factory and Moon each break a rule that worked in the last one. Winter Hives has no clues and ends with seven questions about your own plan. Reasons are marked apart from the model's score.

| Folder | Contents |
| --- | --- |
| `dist` | The game. `quest.js` runs the expeditions and `quest-why.js` explains each wrong call |
| `teacher` | Lesson guide, worksheet, paper version, classroom pilot and an offline marking page |
| `media` | Screenshots and a short film |

Answers for teachers aren't in this repository. Neither are the test scripts, because they contain the winning plans.

## What we know, and what we don't

Automated checks play every world and recount each result. We tested in Chrome on a computer, at eight window sizes. We haven't tried it on real phones, tablets or Chromebooks.

**No students have used LabelRush yet.** The pilot in `teacher/Classroom-Pilot.pdf` says how we plan to find out whether it works, and what would make us change it.

## Credits

Every person, place and reading in the game is invented. The models and their results are real.

AI tools helped with design, code, writing, testing and artwork. The film has an AI narrator, [Kokoro](https://github.com/hexgrad/kokoro), and its instruments are from FluidR3 GM. Pyodide, scikit-learn, NumPy, SciPy and the fonts keep their own licenses, in `dist/notices`, `dist/vendor` and `dist/assets`.
