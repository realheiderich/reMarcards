# reMarcards – card games for the reMarkable Paper Pro Move

[Deutsch](README.de.md)

Officers’ Skat, Mau-Mau, Sixty-Six, Skat and Doppelkopf on one tablet: pass it around or play against the computer. Includes 20 short lessons. Works offline, in English and German.

Free and without warranty. Not a reMarkable product and not affiliated with reMarkable.

**Status: runs on the Paper Pro Move with software 3.29.1.**

| Game | Seats | Computer |
| --- | --- | --- |
| Officers’ Skat | 2 | Easy, Medium, Strong |
| Mau-Mau | 2 to 4 | one level |
| Sixty-Six | 2 | Easy, Medium, Strong |
| Skat | 3 | Easy, Medium, Strong |
| Doppelkopf | 4 | Easy, Medium, Strong |

The app starts in German on a German tablet, otherwise in English. Switch at the bottom of the start page.

## One-time setup
**Developer mode erases the tablet and weakens its protection.** Sync everything with the cloud first.

1. Check the software version: Settings → General → Software. You need 3.28 or 3.29. Turn off automatic updates, and again after step 2.
2. Developer mode: tap the version → Advanced → Developer Mode.
3. Connect the tablet to your Mac by cable. The password is under Settings → General → Help → About → Copyrights and licenses → GPLv3 Compliance.
4. `ssh root@10.11.99.1`, install [Vellum](https://github.com/vellum-dev/vellum-cli) there following its instructions (the tablet needs Wi-Fi), then:
   ```
   vellum add appload tripletap
   echo | /home/root/xovi/rebuild_hashtable
   /home/root/xovi/start
   ```

## Tools on the Mac
You need Python 3, Node and the Xcode command line tools.
```
python3 -m venv .werkzeuge/venv
.werkzeuge/venv/bin/pip install PySide6_Essentials ziglang
```

## Install the app
Close the app on the tablet, then:
```
werkzeuge/bauen.sh
werkzeuge/aufspielen.sh
```
The first script builds the package, the second copies it to the tablet. Both print German messages. Then tap “Reload” and “reMarcards” in AppLoad.

## Afterwards
| When | What to do |
| --- | --- |
| The tablet was restarted | Press the power button briefly three times (or `ssh root@10.11.99.1 /home/root/xovi/start`) |
| Before an update | Run `vellum check-os <version>` on the tablet: only update if AppLoad supports it |
| After an update | Delete `.werkzeuge/tablet-schluessel`, then run `rebuild_hashtable` and `start` on the tablet as above |
| Back to the original | Restart |

Back up your games: `werkzeuge/sichern.sh` saves them to `~/Documents/Karten-Sicherung`, `werkzeuge/zurueckspielen.sh <folder>` restores them. The backup also contains the hidden cards of the current round.

## Development
```
.werkzeuge/venv/bin/python werkzeuge/vorschau.py --sprache en   # app on the Mac
python3 werkzeuge/alle_tests.py                                 # about 7 minutes
node werkzeuge/pruefe_lektionen.js
```
Code, comments and the design notes ([BAUENTWURF.md](BAUENTWURF.md), rules and sources in [spiele/](spiele/)) are in German. All English text is in [app/daten/englisch.js](app/daten/englisch.js). `werkzeuge/karten.py` redraws the card images (needs Pillow).

## License
[GPL v3](LICENSE).
