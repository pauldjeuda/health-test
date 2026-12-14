# Signature des APK HealthTest

Le téléchargement et l’installation depuis l’application nécessitent que chaque APK de release soit signé avec la même clé. Sans cette clé, le workflow publie uniquement un APK de diagnostic `HealthTest-debug-…apk`; il ne sera pas proposé par le bouton de mise à jour.

La release `v1.0.7` a été publiée en mode debug. Si une clé de release est ajoutée après cette version, Android ne pourra pas installer l’APK signé par-dessus une installation debug existante : il faudra d’abord désinstaller cette ancienne installation, ce qui efface ses données locales.

Dans les paramètres **Secrets and variables → Actions** du dépôt GitHub, ajouter les secrets suivants à partir de la clé Android de l’application :

- `ANDROID_KEYSTORE_BASE64` : fichier `.jks` encodé en Base64 sur une seule ligne.
- `ANDROID_KEYSTORE_PASSWORD` : mot de passe du keystore.
- `ANDROID_KEY_ALIAS` : alias de la clé de signature.
- `ANDROID_KEY_PASSWORD` : mot de passe de la clé.

Le workflow produit alors `HealthTest-latest.apk`, qui est lu par le vérificateur intégré. Ne pas remplacer la clé après publication : Android refusera une mise à jour signée avec une autre clé.

## Connexion Google Android

Dans Firebase Console, ajoutez l’empreinte SHA-1 du même certificat de signature à l’application Android `com.healthtest.mobile`, vérifiez que le fournisseur Google est activé, puis téléchargez le nouveau `google-services.json` dans `android/app/`. Cette empreinte doit correspondre à la clé utilisée pour signer l’APK distribué.
