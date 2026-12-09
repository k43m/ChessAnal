# ChessAnal

Petit tableau de bord local pour tirer des pistes d'amélioration de tes parties Chess.com.

## Lancer l'application

1. Installe Python 3.10 ou plus récent.
2. Dans un terminal ouvert dans ce dossier, lance `python -m pip install -r requirements.txt`.
3. Lance `python -m streamlit run app.py`.
4. Ouvre l'adresse locale indiquée dans le terminal et entre ton pseudo Chess.com.

L'application récupère les archives publiques du compte, sans mot de passe ni clé API. Tu peux aussi importer un fichier PGN. Les données sont traitées sur ta machine et ne sont pas envoyées à un service d'analyse.

## Entraînement des ouvertures

En haut de l'application, choisis une ouverture (Système de Londres avec les Blancs, Caro-Kann avec les Noirs, Sicilienne, Française ou Italienne), règle l'**ELO de l'adversaire** (de 600 à 2200) et choisis éventuellement une variante précise.

- **ELO < 1400** : l'adversaire joue en priorité contre une **bibliothèque locale de réponses classiques** fréquentes sous 1400 ELO (Attaque Bowdler, Hillbilly, Variante d'échange, Anti-Fried Liver, Philidor, Damiano, Symétrique, etc.), pondérées selon le niveau choisi.
- **ELO >= 1400** : l'adversaire combine théorie avancée et Stockfish calibré à l'ELO choisi (`UCI_LimitStrength` / `UCI_Elo`).
- **Meilleurs coups uniquement** : si tu te trompes, le coup n'est pas validé, le **meilleur coup manqué** est indiqué en texte et par une **flèche verte** sur l'échiquier, et tu le joues pour poursuivre la ligne.
- **Historique à retravailler** : chaque erreur est enregistrée localement (`opening_history.json` sur PC, `localStorage` sur la PWA) dans l'onglet **À retravailler**, pour rejouer directement la position ratée, rejouer la variante depuis le début ou lancer une session de révision complète.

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

Le mini-site autonome est dans `mobile/`. Une fois le dossier publié sur une adresse HTTPS, ouvre cette adresse dans Chrome sur Android puis choisis **Installer l'application** dans le menu du navigateur. Après le premier chargement, l'interface et l'entraînement sont mis en cache et s'ouvrent hors ligne. En **mode enfant**, seuls les mini-jeux sont affichés : course de pions contre le robot et récupération des étoiles avec la dame. Les ouvertures restent dans le mode classique. Les étoiles gagnées sont conservées sur l'appareil. L'évaluation Stockfish et l'analyse complète restent dans l'application Streamlit.
