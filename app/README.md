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

Before a store release:

- Release builds are signed with the debug key. Add a signing config in `android/app/build.gradle.kts`.
- `applicationId` is `com.chameli.chameli`. It cannot change after the first release.
- Both stores ask for a way to delete an account from inside the app, which does not exist yet.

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
