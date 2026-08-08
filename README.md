## Goal of the game

Players are randomly divided into teams after signing up with their phone. One of the team members becomes the captain
and their phone is used for the remainder of the game. Scattered throughout the environment are stickers with 6-digit
codes. These codes are placed by the game hosts before the game starts. Teams are presented with riddles that refer to
the locations of the codes, which they have to type in. After a code is filled in, the team receives a letter. After
finding all codes and receiving all letters, the team must rearange the letters to guess the right word. The first team
that finds the right word is the winner of the game.

## Flow of play

The game host creates GameSession on the server using predefined puzzles, solution and 0 players. These puzzles are
defined in a JSON scheme and stored on a database. This GameSession contains information about all puzzles, players and
state. Players are identified using a custom name they choose, which is stored in the player's browser cookies and in
the GameSession. Those cookies expire automatically after the game has ended.

After the GameSession has been created, players can visit the home page and press play. Based on the game state and the
cookies it is determined if the player is already part of the game or not. If the player is already signed up, resume
play. If the player is a game host, they can provide a special code to sign in.

If the player has not yet signed up, they can sign up by providing a unique name. The name is checked for uniqueness by
the server.

The number of signed up players is shown to the game host. The game host can switch the play state from "signup" to
"lobby", which divides the players in teams and TeamStates are created. Players in a team see their team name, team logo
and team color, along with their teammate names. A captain is chosen randomly. Only their phone will be able to perform
actions. Phones of other team members become useless.

When all teams are assembled, the game host can switch the play state to "playing". Each team is given a random puzzle.
This is their puzzle until they have solved it. They are presented with the riddle of the puzzle and an input field to
type in the code of that puzzle.

After successfully entering the code, the team receives a letter bound to that puzzle and are presented with another
random puzzle. This cycle repeats until a team has solved all puzzles and guessed the correct word using the letters
they received.

When the first three teams have solved the game, the game ends. Players are presented with the leaderboard so they can
see how far everyone got.

During the playing phase, players can do the following things:

- View the current riddle and type in the code
- See all the letters from solved puzzles (DuoLingo style). They see the slots where the letters must be placed, so it
  is known how many puzzles there are. Players can drag letters to slots or remove them. When all letters are dragged to
  the right slot, the players have finished the game.
- See a leaderboard, where each team name is shown and the number of solved puzzles.
- Use a joker. After a set amount of time, all teams receive a joker token. Joker tokens can be spent on the following:
    - Get a strong hint for the current riddle.
    - Assign one letter of a solved puzzle to the right position. It is now fixed and cannot be removed.
    - Apply a sabotage effect to a team of choice. This teams device is now can no longer be used for some duration
      (e.g. 2 minutes). No more than 1 sabotage effect can be applied to a team at a given time.

During the playing phase, the game host can do the following:

- View all teams current and solved riddles
- Broadcast messages to all teams.