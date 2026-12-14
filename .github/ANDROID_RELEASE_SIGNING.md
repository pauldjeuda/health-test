# Signature des APK HealthTest

Le téléchargement et l’installation depuis l’application nécessitent que chaque APK de release soit signé avec la même clé. Sans cette clé, le workflow publie uniquement un APK de diagnostic `HealthTest-debug-…apk`; il ne sera pas proposé par le bouton de mise à jour.

Dans les paramètres **Secrets and variables → Actions** du dépôt GitHub, ajouter les secrets suivants à partir de la clé Android de l’application :

- `ANDROID_KEYSTORE_BASE64` : fichier `.jks` encodé en Base64 sur une seule ligne.
- `ANDROID_KEYSTORE_PASSWORD` : mot de passe du keystore.
- `ANDROID_KEY_ALIAS` : alias de la clé de signature.
- `ANDROID_KEY_PASSWORD` : mot de passe de la clé.

Le workflow produit alors `HealthTest-latest.apk`, qui est lu par le vérificateur intégré. Ne pas remplacer la clé après publication : Android refusera une mise à jour signée avec une autre clé.
