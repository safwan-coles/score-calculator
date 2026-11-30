# Roundtable — family rummy scorecard

A mobile-friendly app built with plain HTML, CSS, and JavaScript. No build step or dependencies.

## Open

Open `index.html` in a modern browser. To use it on your phone, copy the three app files to your phone or publish them together on any static website host.

## Play

1. Add at least two uniquely named players and select **Let's play**.
2. Select exactly one round winner (automatically assigned 0 points).
3. Give every other active player a whole-number score from 1 to 80.
4. Select **Save round**. Scores are added to each player's total, and the next round's inputs are cleared.
5. Players with totals **at or above 251** are eliminated and no longer receive score inputs. The last remaining player wins.

Round history keeps all submitted scores; a dash means the player was already out. **Undo last round** reverses the most recent round, including eliminations and the final result. **New game** clears the table after confirmation.

Use **Enter scores**, **Scorecard**, and **Round history** above the game to jump directly to each section. These links stay at the top while scrolling, and switching sections keeps your unfinished score entries. **Enter scores** is hidden once the game is complete.

The current game is saved in this browser's local storage and restored on reload. Browser settings, private browsing, or opening local files may restrict storage; a visible warning appears if saving fails. Games do not sync between devices or browsers. Keep one tab per game open.

The app does not require a network connection; optional Google Fonts fall back to system sans-serif fonts when unavailable.
