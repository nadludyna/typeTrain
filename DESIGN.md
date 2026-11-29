# How typeTrain looks and behaves

Every interface change is checked against this list before it is shown.

## The whole

1. **One frame.** Every screen is drawn in the same fixed frame, scaled to the window. The same slot means the same place on every screen:
   - the mode line;
   - the text;
   - the keyboard.
2. **Things stay put.** Nothing jumps, appears or disappears beside other things and pushes them. A control that only sometimes applies sits where it does not move its neighbours.
3. **A control lives where it acts.** Settings of the keyboard are on the keyboard. Keys of the page are in the footer. The modes are in the header.
4. **One kind of control, one look.** Buttons of the same kind have the same height, padding, key chips and states, wherever they are. A key or a combination is one chip: `tab`, `alt+k`.
5. **No dropdowns.**
   - A choice from many is a picker you scroll or step through in place.
   - Two to four options are a segmented control.
6. **Simple first.** If something can be shown or done more simply, it is. Nothing is added "because it could be". Every element answers two questions: *what am I shown* and *what do I do with it*. If an element answers neither, it goes.
7. **Shows, not tells.** Use bars, colour, position and chips. Words are short labels, never sentences to read.
8. **Room to breathe.** Text and the letter rows get the space. The keyboard sits low. At 100 % zoom on a laptop screen nothing looks cramped or tiny.
9. **Easy on the eyes.** Dark stays dark. No surface is a bright white block in the dark theme.
10. **Look at the whole and the part at once.** Every change is looked at in two ways:
    - across all screens (does it sit in the set?);
    - up close (edges, alignment, a 14 px label).
11. **Cheap on every key.** Nothing on the typing screen recalculates or animates per frame. A key press moves at most a transform.

## Motion

- **Motion means something:** something arrives, leaves, or the one key a screen waits for. Nothing blinks for decoration.
- **Only `transform` and `opacity` move**, never what lays the page out again. A view transition (the theme, the language) is drawn by the browser from pictures of the page, which counts as the same.
- **Never per key.** While a round is typed nothing starts a motion on a key press: the caret, the hand and the lit key jump to their place. The flash over a typed letter is a box that is moved and faded, not a transition. A transition started per key costs a style recalculation per key.
- **Fast switching never waits.** A screen, a card or a value comes in; the one it replaces goes at once. A motion asked again starts over instead of queuing.
- **One easing:** `cubic-bezier(0.2, 0.7, 0.2, 1)`, quick out, soft landing. No bounce, no overshoot.
- **How long:**

  | what changes | how long |
  |---|---|
  | hover, press, a chosen option's tint | 150 ms |
  | a value in place (a picker's choice), a toast | 160–180 ms |
  | a screen, a card, a dialog, a Basics step, a mode tab | 200 ms |
  | the keyboard shown or hidden, with the text gliding | 240 ms |
  | a ring filling | 300–400 ms |
  | the page around the text fading for focus / coming back | 600 ms / 200 ms |
  | the page rising in, the theme's circle | 420–480 ms |
  | the first visit's logo | about 3 s, any key ends it |

- **What it looks like:** a screen or card rises 6 px and fades in; a dialog or a new letter's tile grows from 94 %; a value slides 5 px up; a toast drops 8 px; a leaving keyboard sinks 16 px and fades.
- **Reduced motion:** with it set in the system nothing moves; every change is simply made.

## Words

- The maintainer writes every text the user sees. New interface gets placeholder texts.
- Every text lives in `web/src/core/texts/`, one flat table per language (English is the whole one; a missing text falls back to it). Forms for numbers are written `one | other` (English) or `one | few | many` (Polish, Russian).
- The interface comes in English, Polish and Russian.

## Learning the page

- A first-time visitor is shown around: the logo intro, then a short guide that points at each part.
- Anything hidden is announced: a picker says it scrolls, a clickable step looks clickable.
