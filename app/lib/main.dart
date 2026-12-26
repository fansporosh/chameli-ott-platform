import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart' hide LocalStorage;

import 'app_state.dart';
import 'config.dart';
import 'data/repository.dart';
import 'ui/common.dart';
import 'ui/mobile/mobile_shell.dart';
import 'ui/theme.dart';
import 'ui/tv/tv_shell.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  LicenseRegistry.addLicense(() async* {
    yield LicenseEntryWithLineBreaks([
      'Anek Bangla',
    ], await rootBundle.loadString('assets/fonts/OFL.txt'));
  });
  if (!Config.isComplete) {
    runApp(const SetupNeeded());
    return;
  }
  await start();
}

Future<void> start() async {
  final (isTv, prefs) = await (detectTv(), SharedPreferences.getInstance()).wait;
  if (Config.isLocal) Config.server = prefs.getString('server');
  await Supabase.initialize(url: Config.supabaseUrl, publishableKey: Config.supabaseAnonKey);
  runApp(
    ChameliApp(
      key: UniqueKey(),
      state: AppState(
        repo: SupabaseRepository(Supabase.instance.client),
        isTv: isTv,
        prefs: prefs,
        onServerChanged: (address) async {
          await prefs.setString('server', address);
          await Supabase.instance.dispose();
          await start();
        },
      ),
    ),
  );
}

/// Asks Android whether this is a TV. In a browser, `?tv=1` opens the TV layout.
Future<bool> detectTv() async {
  if (Config.forceTv) return true;
  if (kIsWeb) return Uri.base.queryParameters['tv'] == '1';
  if (defaultTargetPlatform != TargetPlatform.android) return false;
  try {
    return await const MethodChannel('chameli/device').invokeMethod<bool>('isTv') ?? false;
  } on PlatformException {
    return false;
  }
}

class ChameliApp extends StatelessWidget {
  const ChameliApp({super.key, required this.state});
  final AppState state;

  @override
  Widget build(BuildContext context) => AppScope(
    state: state,
    child: MaterialApp(
      title: 'Chameli',
      debugShowCheckedModeBanner: false,
      theme: chameliTheme(),
      shortcuts: state.isTv ? {...WidgetsApp.defaultShortcuts, ...tvShortcuts} : null,
      home: state.isTv ? const TvShell() : const MobileShell(),
    ),
  );
}

/// Shown when the app was built without its server settings.
class SetupNeeded extends StatelessWidget {
  const SetupNeeded({super.key});

  @override
  Widget build(BuildContext context) => MaterialApp(
    debugShowCheckedModeBanner: false,
    theme: chameliTheme(),
    home: const Scaffold(
      body: Message(
        icon: Icons.settings_outlined,
        title: 'Server settings are missing',
        body: 'Build the app with --dart-define-from-file=env.json. See app/README.md.',
      ),
    ),
  );
}
