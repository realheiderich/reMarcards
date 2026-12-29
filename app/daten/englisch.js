.pragma library

// Deutsch -> Englisch: ganze Texte, darunter Muster für Texte mit Zahlen und Namen. Vollständigkeit prüft tests/sprache.test.js.
var WORTE = {
    // Start, neues Spiel, Meldungen
    "Weiterspielen": "Resume", "Runde beenden": "End round", "Beenden": "End", "Nein": "No", "Ja": "Yes", "Lernen": "Learn",
    "Zudecken testen": "Test covering", "Seite fehlt": "Page missing", "Beginnen": "Start", "Weiter": "Continue", "Fertig": "Done", "Zurück": "Back",
    "Mensch": "Human", "Frei": "Empty", "Leicht": "Easy", "Mittel": "Medium", "Stark": "Strong",
    "Start fehlgeschlagen. App neu öffnen.": "Start failed. Reopen the app.",
    "Computer ausgefallen. App neu öffnen.": "Computer player failed. Reopen the app.",
    "Speichern fehlgeschlagen": "Saving failed",
    "Offiziersskat": "Officers’ Skat", "Sechsundsechzig": "Sixty-Six", "Doppelkopf": "Doppelkopf", "Grundlagen": "Basics",
    "Mit Neunen": "With nines", "Zweite Herz-Zehn sticht die erste": "Second ten of hearts beats the first",
    "Sieben weitergeben": "Pass sevens on", "Bube auf Bube": "Jack on jack",

    // Karten
    "Kreuz": "Clubs", "Pik": "Spades", "Herz": "Hearts", "Karo": "Diamonds",
    "König": "King", "Zehn": "Ten", "Damen": "Queens", "Buben": "Jacks", "Trumpf": "Trump",

    // Am Tisch
    "halten": "hold", "Tauschen": "Exchange", "Zudecken": "Close stock", "Melden": "Claim 66", "66 melden": "Claim 66", "zu": "closed", "Talon": "Stock",
    "Blatt": "My cards", "Passe": "Pass", "passt": "passed", "Reizen": "Bidding", "Skat aufnehmen": "Pick up skat", "Aufgeben": "Give up",
    "Ansagen": "Announce", "Ansage": "Announce", "Schwarz": "Schwarz", "schwarz": "schwarz",
    "Schneider angesagt": "Schneider announced", "Schwarz angesagt": "Schwarz announced", "angesagt": "announced",
    "braucht Schwarz": "needs schwarz", "braucht Schneider": "needs schneider",
    "Vorbehalt": "Reservation", "Gesund": "Healthy", "gesund": "healthy", "allein": "alone", "Hochzeit": "Marriage", "Normalspiel": "Normal game",
    "Kreuz-Solo": "Clubs solo", "Pik-Solo": "Spades solo", "Herz-Solo": "Hearts solo", "Karo-Solo": "Diamonds solo",
    "Damensolo": "Queens solo", "Bubensolo": "Jacks solo", "Fleischlos": "Meatless", "Stilles Solo": "Silent solo",

    // Abrechnung
    "Unentschieden": "Draw", "Niemand gewinnt": "Nobody wins", "Die Partie endet unentschieden": "The match is a draw", "Eingepasst": "All passed",
    "Augen": "Card points", "Punkte": "Points", "Wertung": "Rating", "Summe": "Total", "Gewonnen": "Won",
    "Gegner höchstens 30 Augen": "Opponent has 30 card points or fewer", "Gegner ohne Stich": "Opponent took no trick",
    "falsch gemeldet": "wrong claim", "zugedeckt, nicht geschafft": "closed, but fell short", "gleich viel": "tie", "mehr Augen": "more card points",
    "gemeldet": "claimed", "aufgegeben": "gave up",
    "Unter 90 und tiefer": "Under 90 and lower", "Gegen die Kreuz-Damen": "Against the queens of clubs", "Dagegen gehalten": "Beat a bid",
    "Fuchs": "Fox", "Karlchen": "Charlie",

    // Lektionen: allgemein
    "Richtig": "Correct", "Falsch": "Wrong", "Lösung": "Solution", "Spielen": "Play",
    "Erst die offene Runde beenden.": "End the open round first.", "Von 100 Spielen gewonnen": "Games won out of 100",
    "Du": "You", "Dir": "You", "Ablage": "Discard pile", "Niemand": "Nobody", "Gefallen": "Played", "Zuletzt gelegt": "Last played",
    "Deine Stiche": "Your tricks", "Gedrückt": "Discarded", "Noch nicht gefallen": "Not played yet", "Trumpfkarte": "Trump card", "Ben hat": "Ben holds",

    // Lektionen: Grundlagen
    "Karten und Augen": "Cards and card points",
    "Von hoch nach tief: Ass, Zehn, König, Dame, 9, 8, 7. Die Buben haben eine Sonderrolle.":
        "From high to low: ace, ten, king, queen, 9, 8, 7. The jacks play a special role.",
    "Augen: Ass 11, Zehn 10, König 4, Dame 3, Bube 2. 9, 8, 7 zählen nichts. Alle 32 Karten haben zusammen 120 Augen.":
        "Card points: ace 11, ten 10, king 4, queen 3, jack 2. 9, 8 and 7 count nothing. All 32 cards add up to 120.",
    "Wie viele Augen liegen in diesem Stich?": "How many card points are in this trick?",
    "Zehn 10, König 4.": "Ten 10, king 4.",
    "Beide sind Kreuz. Welche Karte ist höher?": "Both are clubs. Which card is higher?",
    "Die Zehn steht gleich unter dem Ass.": "The ten ranks just below the ace.",
    "Stich und Bedienen": "Tricks and following suit",
    "Jeder legt eine Karte: ein Stich. Die höchste Karte der zuerst gelegten Farbe gewinnt ihn.":
        "Everyone plays one card: a trick. The highest card of the suit led wins it.",
    "Ohne Trumpf: Ben hat zuerst gelegt. Wem gehört der Stich?": "No trump: Ben led. Who wins the trick?",
    "Pik ist nicht die zuerst gelegte Farbe.": "Spades is not the suit led.",
    "Du musst bedienen: die gleiche Farbe legen, wenn du eine hast. Hast du keine, darfst du jede Karte legen.":
        "You must follow suit: play the same suit if you have it. If you have none, you may play any card.",
    "Ohne Trumpf. Bediene und hol dir den Stich.": "No trump. Follow suit and win the trick.",
    "Du hast Herz. Welches Herz ist höher als der König?": "You have hearts. Which heart is higher than the king?",
    "Eine Farbe ist Trumpf, hier Herz. Trumpf schlägt jede andere Farbe. Bedienen geht trotzdem vor.":
        "One suit is trump, here hearts. Trump beats every other suit. You must still follow suit first.",
    "Herz ist Trumpf, du hast kein Pik. Hol dir das Ass.": "Hearts are trump and you have no spades. Win the ace.",
    "Nur ein Trumpf schlägt das Pik-Ass.": "Only a trump beats the ace of spades.",
    "Der Stich ist verloren. Gib so wenig Augen her wie möglich.": "The trick is lost. Give away as few card points as possible.",
    "Du musst Pik bedienen. Welches Pik zählt nichts?": "You must follow with a spade. Which spade counts nothing?",
    "Die vier Buben": "The four jacks",
    "In Offiziersskat und Skat sind die Buben die höchsten Trümpfe: Kreuz, Pik, Herz, Karo. Mit der Trumpffarbe sind es elf Trümpfe.":
        "In Officers’ Skat and Skat the jacks are the highest trumps: clubs, spades, hearts, diamonds. With the trump suit that makes eleven trumps.",
    "Herz ist Trumpf. Wer gewinnt den Stich?": "Hearts are trump. Which card wins the trick?",
    "Herz-Ass": "Ace of hearts", "Karo-Bube": "Jack of diamonds", "Jeder Bube steht über dem Ass.": "Every jack ranks above the ace.",
    "Herz ist Trumpf, Karo-Ass liegt. Ein Bube gehört nie zu seiner Farbe. Was darfst du legen?":
        "Hearts are trump, the ace of diamonds was led. A jack never belongs to its own suit. What may you play?",
    "Der Karo-Bube ist Trumpf, kein Karo. Du hast aber Karo.": "The jack of diamonds is a trump, not a diamond. But you do have a diamond.",
    "Bis 61 zählen": "Counting to 61",
    "Im Offiziersskat brauchst du 61 von 120 Augen zum Gewinnen. Zähle nach jedem Stich mit.":
        "In Officers’ Skat you need 61 of 120 card points to win. Keep count after every trick.",
    "Du hattest 35 Augen und holst diesen Stich. Wie viele fehlen dir noch bis 61?":
        "You had 35 card points and win this trick. How many more do you need to reach 61?",
    "Erst den Stich dazuzählen: 35 + 4 + 11.": "Add the trick first: 35 + 4 + 11.",
    "Mau-Mau: Sieben, Acht, Bube": "Mau-Mau: seven, eight, jack",
    "Lege Farbe oder Wert passend. Der Bube passt fast immer und wünscht eine Farbe.":
        "Match the suit or the rank. A jack fits almost always and lets you name a suit.",
    "Zu dritt: Vor dir liegen zwei Siebenen, du hast keine. Wie viele Karten ziehst du?":
        "Three players: two sevens were played before you and you have none. How many cards do you draw?",
    "Jede Sieben zählt 2, und sie addieren sich.": "Each seven counts 2, and they add up.",
    "Zu zweit: Die Acht lässt den anderen aussetzen. Werde alle Karten los, bevor er drankommt.":
        "Two players: an eight makes the other player skip a turn. Get rid of all your cards before their turn.",
    "Nach der letzten Acht muss das Kreuz-Ass noch passen.": "After the last eight, the ace of clubs must still fit.",
    "Du hast den Buben gelegt. Ben hat 3 Karten. Wünsch dir die Farbe, die er am seltensten hat.":
        "You played the jack. Ben has 3 cards. Name the suit he is least likely to have.",
    "Bei zufälliger Verteilung": "If cards are dealt at random",
    "Von welcher Farbe liegt und hältst du schon das meiste?": "Which suit have you already seen the most of, on the table and in your hand?",
    "Faustregel: Heb den Buben auf und wünsch deine Farbe. Aber lieber Bube legen als ziehen.":
        "Rule of thumb: save the jack and name your own suit. But rather play a jack than draw.",
    "Spiel eine Partie gegen den Computer.": "Play a match against the computer.",

    // Lektionen: Offiziersskat
    "Auslage und Aufdecken": "Layout and turning cards",
    "Je 8 Stapel: oben offen, darunter verdeckt. Auch du kennst deine verdeckten Karten nicht.":
        "8 piles each: one card face up, one face down below it. You don’t know your own face-down cards either.",
    "Nach dem Stich drehen sich die frei gewordenen Karten um, bei beiden zugleich.":
        "After the trick, the uncovered cards turn over, for both players at once.",
    "Herz ist Trumpf, du hast kein Kreuz offen. Hol dir das Kreuz-Ass. Verdeckte Karten zählen nicht.":
        "Hearts are trump and you have no club face up. Win the ace of clubs. Face-down cards don’t count.",
    "Ohne offenes Kreuz darfst du alles legen. Was schlägt das Ass?": "Without a face-up club you may play anything. What beats the ace?",
    "Trumpf holen, Zehnen retten": "Draw trumps, save tens",
    "Faustregel: Erst dem Gegner die Trümpfe nehmen, dann die Asse spielen. Sonst sticht er sie.":
        "Rule of thumb: first draw your opponent’s trumps, then play your aces. Otherwise they get trumped.",
    "Herz ist Trumpf, alles liegt offen, es steht 55 : 50. Welche Karte gewinnt?":
        "Hearts are trump, all cards are face up, the score is 55 : 50. Which card wins?",
    "Was macht Ben, wenn du das Pik-Ass spielst?": "What does Ben do if you play the ace of spades?",
    "Aufdecken mit Absicht": "Turning cards on purpose",
    "Was nirgends zu sehen war, liegt noch verdeckt. Zähl diese Karten mit.": "Whatever hasn’t been seen is still face down. Keep track of those cards.",
    "Nur Pik-Ass und Pik-9 fehlen noch. Wie oft liegt das Ass unter deiner Pik-8?":
        "Only the ace and the 9 of spades are missing. How often is the ace under your 8 of spades?",
    "Zwei Karten, zwei Plätze.": "Two cards, two places.",
    "Du führst 55 : 44. Unter zwei Karten liegen Pik-Ass und Pik-9. Höchste Gewinnchance?":
        "You lead 55 : 44. The ace and the 9 of spades lie under two cards. Which card gives the best chance to win?",
    "Nur eine Karte deckt bei dir etwas auf.": "Only one of your cards uncovers something.",
    "Zu Ende rechnen": "Calculating the ending",
    "Faustregel: Gib billige Stiche ab, wenn du danach die teuren sicherer holst.":
        "Rule of thumb: give up cheap tricks if that makes the valuable ones safer.",
    "Alles offen, Herz ist Trumpf, 39 : 47. Nur eine Karte gewinnt. Welche?": "All face up, hearts are trump, 39 : 47. Only one card wins. Which one?",
    "Ben muss Kreuz bedienen. Wer soll danach ausspielen?": "Ben must follow with a club. Who should lead next?",
    "Spiel eine ganze Partie gegen den Computer.": "Play a full match against the computer.",

    // Lektionen: Sechsundsechzig
    "Ziehen ohne Bedienen": "Drawing, no need to follow",
    "Zu zweit mit 24 Karten. Von hoch nach tief: Ass, Zehn, König, Dame, Bube, 9. Der Bube ist hier eine kleine Karte.":
        "Two players, 24 cards. From high to low: ace, ten, king, queen, jack, 9. Here the jack is a low card.",
    "Ass 11, Zehn 10, König 4, Dame 3, Bube 2 Augen, zusammen 120. Wer zuerst 66 hat und das meldet, gewinnt.":
        "Ace 11, ten 10, king 4, queen 3, jack 2 card points, 120 in all. The first to reach 66 and claim it wins.",
    "Jeder hat 6 Karten, der Rest ist der Talon. Die offene Karte zeigt den Trumpf. Nach jedem Stich zieht jeder eine, der Gewinner zuerst.":
        "Each player has 6 cards, the rest is the stock. The face-up card shows the trump suit. After each trick both draw one, the winner first.",
    "Herz ist Trumpf. Solange der Talon offen liegt, musst du nicht bedienen. Hol dir das Kreuz-Ass.":
        "Hearts are trump. While the stock is open you don’t have to follow suit. Win the ace of clubs.",
    "Nur ein Trumpf schlägt das Ass.": "Only a trump beats the ace.",
    "Ben legt den Herz-König, Herz ist Trumpf. Hol dir den Stich.": "Ben plays the king of hearts, hearts are trump. Win the trick.",
    "Der Bube steht hier unter dem König.": "Here the jack ranks below the king.",
    "König und Dame einer Farbe sagst du beim Ausspielen an: 20, in Trumpf 40. Welche Karten gehören zum 40er?":
        "You announce the king and queen of a suit when leading: 20, or 40 in trumps. Which cards make the 40?",
    "Trumpf ist Herz.": "Hearts are trump.",
    "Mit der Trumpf-9 und einem eigenen Stich darfst du beim Ausspielen die offene Trumpfkarte eintauschen.":
        "With the 9 of trumps and at least one trick of your own, you may swap it for the face-up trump card when leading.",
    "Mitzählen und melden": "Counting and claiming",
    "Zähl nach jedem Stich mit. Die App hilft nicht. Angesagtes zählt erst mit einem Stich. Meldest du falsch, kriegt der andere 2 oder 3 Punkte.":
        "Keep count after every trick. The app won’t help. Announced pairs only count once you have a trick. A wrong claim gives the other player 2 or 3 points.",
    "Das sind deine Stiche. Wie viele Augen hast du?": "These are your tricks. How many card points do you have?",
    "30 Augen und 40 angesagt. Du holst diesen Stich. Wie viel hast du?": "30 card points and 40 announced. You win this trick. How much do you have?",
    "30 und 40, dazu Bube und Ass.": "30 and 40, plus jack and ace.",
    "Du hast 52 Augen und holst diesen Stich. Darfst du 66 melden?": "You have 52 card points and win this trick. May you claim 66?",
    "Zehn und Ass sind 21 Augen.": "Ten and ace make 21 card points.",
    "Du meldest richtig. Ben hat 20 Augen. Wie viele Punkte bekommst du? (Ohne Stich 3, unter 33 sind es 2, sonst 1.)":
        "Your claim is right. Ben has 20 card points. How many points do you get? (3 if he has no trick, 2 if he is under 33, otherwise 1.)",
    "Ben hat einen Stich, aber keine 33.": "Ben has a trick, but not 33.",
    "Meldet niemand, bringt der letzte Stich 10 Augen extra, und wer mehr hat, gewinnt. Eine Partie geht bis 7 Punkte.":
        "If nobody claims, the last trick is worth 10 extra and the higher total wins. A match goes to 7 points.",
    "Der Talon ist leer, alles andere ist gefallen. Welche Karten hat Ben?": "The stock is empty and everything else has been played. Which cards does Ben hold?",
    "Pik-9, Karo-Ass": "9 of spades,\nA of diamonds", "Pik-Ass, Karo-9": "A of spades,\n9 of diamonds", "Herz-9, Karo-Ass": "9 of hearts,\nA of diamonds",
    "Welche Karten fehlen oben und in deiner Hand?": "Which cards are missing above and in your hand?",
    "Ohne Talon, Zudecken": "No stock, closing",
    "Zudecken: Niemand zieht mehr, der letzte Stich zählt nichts extra. Schaffst du keine 66, bekommt der andere 2 oder 3 Punkte.":
        "Closing the stock: nobody draws any more and the last trick earns no extra. If you don’t reach 66, the other player gets 2 or 3 points.",
    "Ist der Talon leer oder zugedeckt, gilt: in der Farbe höher, sonst die Farbe, sonst Trumpf, sonst beliebig.":
        "Once the stock is empty or closed: play higher in suit, else follow suit, else trump, else anything.",
    "Der Talon ist leer, Herz ist Trumpf. Was darfst du legen?": "The stock is empty, hearts are trump. What may you play?",
    "Du hast Kreuz, aber keines schlägt die Zehn.": "You have clubs, but none beats the ten.",
    "Talon leer, Herz ist Trumpf, 43 : 54, du spielst aus. Nur eine Karte gewinnt.": "Stock empty, hearts are trump, 43 : 54, you lead. Only one card wins.",
    "Ben hat kein Kreuz. Was muss er dann tun?": "Ben has no clubs. What does he have to do then?",
    "Du hast zugedeckt, 45 : 30, und spielst aus. Reichen deine Karten sicher für 66?":
        "You closed the stock at 45 : 30 and lead. Are your cards certain to reach 66?",
    "Sicher": "Certain", "Nicht sicher": "Not certain",
    "Ass und Zehn in Trumpf stechen alles.": "The ace and ten of trumps beat everything.",
    "Dieselben Karten, aber du hast nur 44. Reicht es jetzt sicher?": "The same cards, but you only have 44. Is it still certain?",
    "44 + 11 + 10 sind 65. Muss Ben Augen dazugeben?": "44 + 11 + 10 is 65. Does Ben have to add card points?",
    "Zugedeckt, 58 : 39, du spielst aus. Welche Karte gewinnt bei jeder Verteilung?":
        "Stock closed, 58 : 39, you lead. Which card wins however the cards lie?",
    "Welche Karte kann Ben nicht schlagen?": "Which card can’t Ben beat?",

    // Lektionen: Skat
    "Einer gegen zwei": "One against two",
    "Einer spielt allein gegen zwei. Je 10 Karten, 2 liegen im Skat. Allein brauchst du 61 von 120 Augen.":
        "One player, the declarer, plays alone against two. 10 cards each, 2 lie in the skat. The declarer needs 61 of 120 card points.",
    "Farbspiel: Die vier Buben sind die höchsten Trümpfe, danach folgt die Trumpffarbe ab Ass.":
        "Suit game: the four jacks are the highest trumps, followed by the trump suit from the ace down.",
    "Trumpf bei Herz": "Trumps in a hearts game",
    "Beim Grand sind nur die Buben Trumpf. Wie viele Trümpfe gibt es?": "In a grand only the jacks are trumps. How many trumps are there?",
    "Von jeder Farbe einer.": "One of each suit.",
    "Null: kein Trumpf, und du darfst keinen Stich machen. Die Zehn steht unter dem Buben.":
        "Null: no trumps, and you must not win a single trick. The ten ranks below the jack.",
    "Null, von hoch nach niedrig": "Null, from high to low",
    "Spitzen: Trümpfe ab dem Kreuz-Buben ohne Lücke. Hast du sie, heißt es „mit“, fehlen sie, „ohne“. Wie ist es hier bei Herz?":
        "Matadors: trumps from the jack of clubs down without a gap. If you hold them you play “with”, if they are missing “without”. What is it here in hearts?",
    "Kreuz-, Pik-, Herz-Bube: Wo ist die erste Lücke?": "Jack of clubs, spades, hearts: where is the first gap?",
    "Mit 2, Spiel 3. Herz zählt 10. Was ist das Spiel wert?": "With 2, game 3. Hearts count 10. What is the game worth?",
    "Spitzen plus 1, mal Farbwert.": "Matadors plus 1, times the suit value.",
    "Karo 9, Herz 10, Pik 11, Kreuz 12, Grand 24, Null immer 23. Schneider (bis 30 Augen) und Schwarz (kein Stich) erhöhen je um 1.":
        "Diamonds 9, hearts 10, spades 11, clubs 12, grand 24, null always 23. Schneider (30 card points or fewer) and schwarz (no trick) each add 1.",
    "Reizen und Drücken": "Bidding and discarding",
    "Links vom Geber sitzt Vorhand und spielt als Erster aus. Dann kommt Mittelhand, zuletzt der Geber: Hinterhand.":
        "Forehand sits to the dealer’s left and leads first. Then comes middlehand, and last the dealer: rearhand.",
    "Mittelhand bietet 18, 20, 22 und so weiter, Vorhand hält oder passt. Wer bleibt, reizt mit Hinterhand. Der Letzte spielt allein.":
        "Middlehand bids 18, 20, 22 and so on, forehand holds or passes. Whoever remains bids against rearhand. The last one left is the declarer.",
    "Du darfst bis zum Wert deines Spiels reizen. Herz ist dein Trumpf: Was ist dein höchstes Gebot?":
        "You may bid up to the value of your game. Hearts are your trumps: what is your highest bid?",
    "Mit 2, Spiel 3, Herz 10.": "With 2, game 3, hearts 10.",
    "Du hast bis 27 gereizt und spielst Karo. Reicht es, wenn du ohne Schneider gewinnst?":
        "You bid up to 27 and play diamonds. Is it enough if you win without schneider?",
    "Nein, überreizt": "No, overbid", "Mit 1, Spiel 2, mal 9. Schneider zählte eins mehr.": "With 1, game 2, times 9. Schneider would count one more.",
    "Du drückst Pik-Zehn und Kreuz-König. Wie viele Augen hast du damit schon?":
        "You discard the ten of spades and the king of clubs. How many card points does that give you?",
    "Zehn zählt 10, König 4.": "A ten counts 10, a king 4.",
    "14 Augen liegen im Skat. Wie viele brauchst du noch aus Stichen?": "14 card points lie in the skat. How many more do you need from tricks?",
    "Du brauchst 61.": "You need 61.",
    "Du spielst „Hand“, also ohne den Skat anzusehen, und spielst als Erster aus. Was gewinnt häufiger?":
        "You play “hand”, that is without looking at the skat, and lead first. Which wins more often?",
    "Von 100 Blättern, offen gerechnet": "Out of 100 deals, calculated with open cards",
    "Sicher gewinnen": "Winning for certain",
    "Zähl die Trümpfe mit. In einem Farbspiel sind es 11: vier Buben und sieben Karten der Farbe.":
        "Count the trumps. A suit game has 11: four jacks and seven cards of the suit.",
    "Karo ist Trumpf, du spielst allein. Du hast 22 Augen samt Skat, die anderen 43. Welche Karte gewinnt sicher?":
        "Diamonds are trump and you are the declarer. You have 22 card points including the skat, the others 43. Which card is certain to win?",
    "Jeder deiner Trümpfe kann später noch fehlen.": "Any of your trumps may be missed later.",
    "Dein Partner Anna spielt das Pik-Ass aus, Ben spielt allein. Gehört der Stich sicher Anna?":
        "Your partner Anna leads the ace of spades, Ben is the declarer. Is Anna certain to win the trick?",
    "Was, wenn Ben kein Pik hat?": "What if Ben has no spades?",
    "Alle Trümpfe sind gefallen. Gehört der Stich jetzt sicher Anna?": "All trumps have been played. Is Anna certain to win the trick now?",
    "Kann noch etwas das Ass schlagen?": "Can anything still beat the ace?",
    "Faustregel: Gehört der Stich sicher deinem Partner, gib viele Augen dazu.":
        "Rule of thumb: if your partner is certain to win the trick, add as many card points as you can.",
    "Spiel ein ganzes Spiel gegen den Computer.": "Play a full game against the computer.",

    // Lektionen: Doppelkopf
    "Alles doppelt, 26 Trümpfe": "Everything twice, 26 trumps",
    "Jede Karte gibt es zweimal, zusammen 240 Augen: Ass 11, Zehn 10, König 4, Dame 3, Bube 2, Neun 0.":
        "Every card exists twice, 240 card points in all: ace 11, ten 10, king 4, queen 3, jack 2, nine 0.",
    "Trumpf sind Herz-Zehn, alle Damen, alle Buben und das übrige Karo: 26 von 48 Karten.":
        "Trumps are the tens of hearts, all queens, all jacks and the remaining diamonds: 26 of 48 cards.",
    "Trumpf, von hoch nach niedrig": "Trumps, from high to low",
    "Anna spielt das Herz-Ass. Bediene.": "Anna plays the ace of hearts. Follow suit.",
    "Die Herz-Zehn ist Trumpf, sie bedient kein Herz.": "The ten of hearts is a trump, it does not follow hearts.",
    "Anna spielt die Karo-Neun. Welche Karte darfst du legen?": "Anna plays the nine of diamonds. Which card may you play?",
    "Die Karo-Neun ist Trumpf. Trumpf musst du mit Trumpf bedienen.": "The nine of diamonds is a trump. You must follow trump with trump.",
    "Zweimal Kreuz-Ass: Wem gehört der Stich?": "Two aces of clubs: who wins the trick?",
    "Von zwei gleichen Karten ist die zuerst gelegte höher.": "Of two identical cards, the one played first is higher.",
    "Zweimal Herz-Zehn: Wem gehört der Stich?": "Two tens of hearts: who wins the trick?",
    "Auch hier gilt: Die erste ist höher.": "Same here: the first one is higher.",
    "Re oder Kontra": "Re or Kontra",
    "Wer eine Kreuz-Dame hat, spielt Re, die beiden anderen Kontra. Zu Beginn weiß keiner, wer zu ihm gehört.":
        "Whoever holds a queen of clubs plays Re, the other two play Kontra. At the start nobody knows who their partner is.",
    "Du hast keine Kreuz-Dame, Anna spielt eine. Was steht fest?": "You have no queen of clubs, Anna plays one. What is certain?",
    "Anna ist Re": "Anna is Re", "Anna und Ben": "Anna and Ben", "Anna ist allein": "Anna is alone",
    "Die zweite Kreuz-Dame kann überall sein, auch noch einmal bei Anna.": "The second queen of clubs can be anywhere, even with Anna again.",
    "Mit beiden Kreuz-Damen: Hochzeit. Dein Partner wird, wer als Erster außer dir einen Stich macht.":
        "Both queens of clubs: marriage. Your partner is the first player other than you to win a trick.",
    "Hochzeit: Du machst den ersten Stich, Ben den zweiten. Wer spielt mit dir?": "Marriage: you win the first trick, Ben the second. Who is your partner?",
    "Es zählt der erste Stich, den nicht du machst.": "What counts is the first trick you don’t win.",
    "Hochzeit: Du machst die ersten drei Stiche selbst. Und jetzt?": "Marriage: you win the first three tricks yourself. What now?",
    "Du bist allein": "You are alone", "Stich 4 zählt": "Trick 4 counts", "Gesucht wird nur drei Stiche lang.": "The search only lasts three tricks.",
    "Zuerst meldet jeder „gesund“ oder Vorbehalt: Hochzeit oder Solo, einer gegen drei. Gesund mit beiden Kreuz-Damen heißt: still allein.":
        "First everyone declares “healthy” or a reservation: marriage or solo, one against three. Healthy with both queens of clubs means a silent solo.",
    "Wer an den Sieg glaubt, sagt Re oder Kontra: 2 Punkte mehr für die Sieger. Zurück geht nicht.":
        "If you expect to win, announce Re or Kontra: 2 more points for the winners. You can’t take it back.",
    "Danach „keine 90“: Die anderen bleiben darunter, sonst gewinnst du nicht. Weiter mit keine 60, keine 30, schwarz (kein Stich für sie).":
        "Then “no 90”: the others stay below that, or you don’t win. Next come no 60, no 30 and schwarz (no trick for them).",
    "Wie viele Karten brauchst du mindestens, um Re zu sagen?": "What is the fewest cards you must still hold to announce Re?",
    "Du darfst schon eine Karte gelegt haben.": "You may already have played one card.",
    "Deine Partei hat Re gesagt. Du hast 9 Karten. Darfst du noch „keine 90“ sagen?":
        "Your side has announced Re. You hold 9 cards. May you still announce “no 90”?",
    "Jede Stufe verlangt eine Karte weniger als die davor: 11, 10, 9 …": "Each level needs one card fewer than the one before: 11, 10, 9 …",
    "Die anderen haben Re gesagt. Du hast 10 Karten. Darfst du noch Kontra sagen?":
        "The others have announced Re. You hold 10 cards. May you still announce Kontra?",
    "Zum Erwidern reicht eine Karte weniger.": "To reply, one card fewer is enough.",
    "Re sagt an und holt nur 110 Augen. Was bekommt jeder Kontra-Spieler?": "Re announces but only gets 110 card points. What does each Kontra player get?",
    "Gewonnen 1, die Ansage 2 und noch 1, weil Kontra gegen die Kreuz-Damen gewinnt.":
        "1 for winning, 2 for the announcement and 1 more because Kontra beat the queens of clubs.",
    "Computer gegen Computer: Wie oft gewinnt Re, wenn nur Re angesagt hat, und wie oft ohne jede Ansage?":
        "Computer against computer: how often does Re win if only Re announced, and how often with no announcement at all?",
    "Mit Re": "Re announced", "Ohne Ansage": "None",
    "Was ein Spiel zählt": "What a game is worth",
    "Re braucht 121 Augen, Kontra reichen 120. Gewonnen zählt 1. Verlierer unter 90, unter 60, unter 30, ohne Stich: je 1 dazu.":
        "Re needs 121 card points, 120 are enough for Kontra. Winning counts 1. Losers under 90, under 60, under 30, without a trick: 1 more each.",
    "Nichts angesagt, Re 121 : 119. Was bekommt jeder Re-Spieler?": "No announcements, Re 121 : 119. What does each Re player get?",
    "121 reichen Re, mehr ist nicht erreicht.": "121 is enough for Re, nothing more was achieved.",
    "Nichts angesagt, 120 : 120. Wer gewinnt, mit wie viel?": "No announcements, 120 : 120. Who wins, and by how much?",
    "Wer gegen die Kreuz-Damen gewinnt, bekommt 1 dazu.": "Winning against the queens of clubs earns 1 more.",
    "Je 1 Punkt: Fuchs (Karo-Ass der Gegner gefangen), Doppelkopf (Stich ab 40), Karlchen (Kreuz-Bube macht den letzten).":
        "1 point each: Fox (you caught an opponent’s ace of diamonds), Doppelkopf (a trick worth 40 or more), Charlie (a jack of clubs wins the last trick).",
    "Doppelkopf: 42 Augen": "Doppelkopf: 42 card points",
    "Ist dieser Stich ein Doppelkopf?": "Is this trick a Doppelkopf?",
    "Zähl die Augen: Es müssen 40 sein.": "Count the card points: there must be 40.",
    "Re 130 : 110. Kontra fängt zwei Füchse und macht Karlchen. Was bekommt jeder Re-Spieler?":
        "Re 130 : 110. Kontra catches two foxes and makes Charlie. What does each Re player get?",
    "Sonderpunkte beider Parteien werden verrechnet.": "Bonus points of both sides are offset against each other.",
    "Ein Spiel gegen drei Computer.": "A game against three computers."
};

// $1, $2 werden selbst wieder übersetzt. Die Reihenfolge zählt.
var MUSTER = [
    [/^(.+): ((?:Re|Kontra)(?: \d+, Kontra \d+)?)$/, "$1: $2"],
    [/^(.+) gewinnt die Partie$/, "$1 wins the match"],
    [/^(.+) gewinnt$/, "$1 wins"],
    [/^(.+) verliert$/, "$1 loses"],
    [/^(.+) allein$/, "$1 alone"],
    [/^Spieler (\d+)$/, "Player $1"],
    [/^Spiel (\d+)$/, "Game $1"],
    [/^Spiel (\d+) von (\d+)$/, "Game $1 of $2"],
    [/^Gewinnchance (.+)$/, "Chance to win $1"],
    [/^(\d+) von (\d+)$/, "$1 of $2"],
    [/^Augen (\d+)$/, "Card points $1"],
    [/^Stiche (\d+)$/, "Tricks $1"],
    [/^1 Stich$/, "1 trick"],
    [/^(\d+) Stiche$/, "$1 tricks"],
    [/^(\d+) St\.$/, "$1 tr."],
    [/^Reiz (\d+)$/, "Bid $1"],
    [/^Reiz (\d+): überreizt$/, "Bid $1: overbid"],
    [/^höchstens (\d+)$/, "at most $1"],
    [/^verloren, doppelt: 2 × (\d+)$/, "lost, doubled: 2 × $1"],
    [/^mit (\d+)$/, "with $1"],
    [/^ohne (\d+)$/, "without $1"],
    [/^angesagt (\d+)$/, "announced $1"],
    [/^Ja (\d+)$/, "Yes $1"],
    [/^Spielen (\d+)$/, "Play $1"],
    [/^keine (\d+)$/, "no $1"],
    [/^Ansagen (\d+)$/, "Pairs $1"],
    [/^Letzter Stich (\d+)$/, "Last trick $1"],
    [/^Stand (\d+)$/, "Total $1"],
    [/^Unter (.+)$/, "Under $1"],
    [/^Abgesagt: (.+)$/, "Bid: $1"],
    [/^Absagen × (\d+)$/, "Bids × $1"],
    [/^(\d+) gegen (.+)$/, "$1 against $2"],
    [/^(.+) und (.+)$/, "$1 and $2"],
    [/^(.+) × (\d+)$/, "$1 × $2"]
];
