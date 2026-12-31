Dead Grid Real: one realistic street, as an iPhone app.
game/ is what is played, ios/ the shell around it, files.json the list the app checks for updates.
After a change in game/: python3 real/list.py NEXT_NUMBER, then push. Phones take it by themselves.
The app itself is built only when ios/ or the workflow changes. Credits: game/CREDITS.txt
