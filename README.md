# ChessAnal

Petit tableau de bord local pour tirer des pistes d'amélioration de tes parties Chess.com.

## Lancer l'application

1. Installe Python 3.10 ou plus récent.
2. Dans un terminal ouvert dans ce dossier, lance `python -m pip install -r requirements.txt`.
3. Lance `python -m streamlit run app.py`.
4. Ouvre l'adresse locale indiquée dans le terminal et entre ton pseudo Chess.com.

L'application récupère les archives publiques du compte, sans mot de passe ni clé API. Tu peux aussi importer un fichier PGN. Les données sont traitées sur ta machine et ne sont pas envoyées à un service d'analyse.

## Entraînement des ouvertures

En haut de l'application, choisis une ouverture (Système de Londres avec les Blancs, Caro-Kann avec les Noirs, Sicilienne, Française ou Italienne), le nombre de tes coups à noter, puis commence. Sur le plateau, touche une pièce puis sa case d'arrivée ; sur ordinateur, tu peux aussi la faire glisser. Stockfish répond automatiquement. Une fois le nombre de coups atteint, l'application affiche ta note moyenne et tu peux poursuivre la partie contre Stockfish.

La note compare chaque coup joué au meilleur coup trouvé par Stockfish à la profondeur choisie. Elle mesure la perte d'avantage estimée et ne vérifie pas seulement si tu as suivi une unique ligne théorique. Les réponses de Stockfish peuvent donc faire varier la ligne d'une séance à l'autre.

## Analyse des coups avec Stockfish

Les tendances générales (résultats par couleur, cadence et ouverture) ne nécessitent aucun moteur. Si le dossier `stockfish-windows-x86-64-universal` est présent à côté de `app.py`, son exécutable est prérempli dans la barre latérale. Sinon, installe Stockfish séparément puis indique le chemin de son exécutable. Commence par 5 parties et une profondeur de 12 ; augmente ensuite si ton ordinateur le permet.

Les résultats dépendent de la profondeur d'analyse et ne remplacent pas une revue humaine. L'API publique Chess.com ne nécessite pas d'identifiants, mais le profil et les parties doivent être publics.

## Utiliser l'application depuis Android

ChessAnal est une application web locale, pas un APK Android. Pour l'ouvrir sur ton téléphone :

1. Connecte le PC et le téléphone au même réseau Wi-Fi.
2. Sur le PC, lance `run_android.bat`.
3. Dans PowerShell, exécute `ipconfig` et relève l'adresse IPv4 du PC.
4. Dans Chrome sur Android, ouvre `http://ADRESSE-IP-DU-PC:8501` (remplace par l'adresse trouvée, par exemple `http://192.168.1.25:8501`).

Le PC doit rester allumé et l'application doit rester lancée pendant l'utilisation. Si Windows demande l'autorisation du pare-feu, autorise Python sur le réseau privé. Cette configuration rend le site accessible aux appareils de ton réseau local ; elle ne publie pas l'application sur Internet.

Le dépôt Git n'inclut pas l'exécutable Stockfish Windows. Pour utiliser l'entraînement avec Stockfish sur un PC cloné, ajoute l'exécutable dans `stockfish-windows-x86-64-universal/stockfish/` ou renseigne son chemin dans la barre latérale. Le mode réseau local permet aussi d'ouvrir l'application Streamlit sur un téléphone via le navigateur, avec le moteur du PC.

## PWA installable sur Android

Le mini-site autonome est dans `mobile/`. Une fois le dossier publié sur une adresse HTTPS, ouvre cette adresse dans Chrome sur Android puis choisis **Installer l'application** dans le menu du navigateur. Après le premier chargement, l'interface et l'entraînement sont mis en cache et s'ouvrent hors ligne. Le bouton **Mode enfant** active une présentation colorée, des consignes simplifiées et des étoiles conservées sur l'appareil. Les mini-jeux incluent une course de pions contre le robot et une chasse aux étoiles avec la dame. L'entraînement mobile note le suivi des lignes de référence ; les réponses libres de l'adversaire sont des coups légaux aléatoires. L'évaluation Stockfish et l'analyse complète restent dans l'application Streamlit.
