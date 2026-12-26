# Chameli app

Flutter app for Chameli OTT: phones and tablets (Android, iOS) and Android TV, from one codebase. It uses the same Supabase project as the website.

## Run

1. Install [Flutter](https://docs.flutter.dev/get-started/install) 3.50 or newer.
2. Copy `env.example.json` to `env.json` and fill it in. Use the same values as the website's `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Never put the service role key here. `SITE_URL` is the website's address; channel logos load from it.
3. Start the app:

```sh
flutter run --dart-define-from-file=env.json
```

The app picks the TV layout by itself on Android TV. To see it elsewhere, add `--dart-define=FORCE_TV=true`, or open the web build with `?tv=1`.

## Build

```sh
flutter build apk --dart-define-from-file=env.json        # phones and Android TV
flutter build appbundle --dart-define-from-file=env.json  # Play Store
flutter build ipa --dart-define-from-file=env.json        # iOS, needs a Mac
```

To try the app against a server on your own network, use that computer's address, such as `http://192.168.0.5:54321` and `http://192.168.0.5:5173`. Only such a build allows plain http and has a "Server address" page under Account, for when the computer's address changes. An address entered there is used for both Supabase and the site.

### Play Store release

1. Put the signing key in place: the `.jks` file and `key.properties` go in `android/`. Neither may be committed. `key.properties` holds `storeFile` (path from `android/`), `storePassword`, `keyAlias` and `keyPassword`.
2. Put the online `https://` addresses in `env.json`.
3. Raise the number after `+` in `version` in `pubspec.yaml`. Every upload needs a higher one.
4. Run `flutter build appbundle --dart-define-from-file=env.json` and upload `build/app/outputs/bundle/release/app-release.aab`.

The build stops if the key is missing or the address is not https. Without the key, `flutter build apk` signs with the debug key, for testing.

- `applicationId` is `tv.chameli.app`. It cannot change after the first release.
- Deleting an account from the app needs migration 017.
- Nothing is sold in the app, because the stores ask for their own billing for that. Plans bought on the website work after signing in.

## Remote control

| Key | Browsing | Player |
| --- | --- | --- |
| Arrows | Move; left at the edge opens the menu | Left and right skip 10 seconds |
| Up, down | Move | Change channel; down plays the next episode |
| Select | Open | Play or pause |
| Back | Menu, then exit | Leave the player |

## Code

- `lib/data`: models, the home page sections and category rules, and every Supabase query (`repository.dart`).
- `lib/player`: video, live TV and episode playback.
- `lib/ui/mobile`, `lib/ui/tv`: the two layouts. `lib/ui/screens` is shared by both.

## Test

```sh
flutter analyze
flutter test
```

`test/live` runs the queries against a local Supabase. The command is at the top of the file.
