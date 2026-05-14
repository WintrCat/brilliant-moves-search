# The most brilliant moves in Chess

From the YouTube video: [The most Brilliant moves in Chess] (https://youtu.be/IGqTGLFjFnk?si=xIKDkloIODD041Ep)

A program that looks through the entire [Lichess open database](https://database.lichess.org/) and extracts brilliant moves from computer-analysed games using the [WintrChess classifier](https://github.com/WintrCat/wintrchess-lib). Each move is also scored for their "brilliancy" using a made-up metric, ultimately to order the moves by that score.

The results should be a list of some of the most ridiculous sacrificial Chess moves. At least, in a very opinionated way... I designed the metric and classification for brilliant moves. There is no objective definition for them. Nonetheless, I found these results to be relatively interesting.

## Dataset

I uploaded the dataset to Kaggle at:

https://www.kaggle.com/datasets/wintrcat/brilliant-chess-moves/

There were **22.6 million~** brilliant moves extracted from about **41 billion~** classified moves, of which **221 thousand~** were stalemate tricks.

I don't really know what the best place to put it was. There are two datasets provided here:

- `sorted_brilliants.csv` **(2.25 GB)** All of the brilliant moves extracted, in descending order of their brilliancy scores.
- `brilliants_no_stalemates.csv` **(2.21 GB)** Only the brilliant moves that were not stalemate tricks. As in, where any capture of any sacrificed piece would immediately lead to stalemate. These moves are technically brilliant, but not that interesting (in my view). This file is still ordered though.

## The Brilliancy Metric

Each move is given a score to define how "brilliant" it is. This is a completely subjective matter, but I personally chose to score it based on the amount of material a move sacrificed, and the number of ways that your opponent can capture such material. There's also extra points given for when a sacrificed piece can be captured with check, as this often implies a quiet king move or something. Finally, I also added points inverse to the value of the attackers of a sacrificed piece; i.e a queen attacked by a pawn is more points than a queen attacked by a rook.

## Running

You will need Node.js, TypeScript, and pnpm. There is also a small script `sort.py` which you can use to sort a CSV file in descending order of brilliancy score. You will need a Python installation to run this.

- `pnpm install`
- `pnpm build`
- `pnpm start`

The program will begin downloading each month of the Lichess open database. Brilliant moves will be extracted from each one, before it is deleted and the next month is downloaded. Please note that each file can be 35 GB compressed and maybe 250 GB uncompressed, so you will need enough storage for both at the same time. The brilliant moves will be written to a `csv` file in the project directory.

## CSV File

The CSV files have the following columns:

- `fen` - the FEN position before the brilliant move is played
- `san` - the SAN of the brilliant move
- `site` - the link to the lichess game wherein it was played
- `pieces` - the squares on which the sacrificed pieces are, seperated by spaces
- `score` - the brilliancy score (can be decimal)

## Donate

If you'd like to support my work, you can donate ❤

https://ko-fi.com/wintrcat