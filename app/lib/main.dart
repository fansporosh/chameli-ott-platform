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

class ChameliApp extends StatefulWidget {
  const ChameliApp({super.key, required this.state});
  final AppState state;

  @override
  State<ChameliApp> createState() => _ChameliAppState();
}

class _ChameliAppState extends State<ChameliApp> {
  final _navigator = GlobalKey<NavigatorState>();
  late final AppLifecycleListener _lifecycle;
  bool _suspended = false;

  @override
  void initState() {
    super.initState();
    widget.state.addListener(_onState);
    // Someone coming back should see maintenance or a suspension at once.
    _lifecycle = AppLifecycleListener(
      onResume: () {
        widget.state.refreshSettings();
        widget.state.reportDevice();
      },
    );
  }

  @override
  void dispose() {
    widget.state.removeListener(_onState);
    _lifecycle.dispose();
    super.dispose();
  }

  void _onState() {
    final suspended = widget.state.suspended;
    if (suspended == _suspended) return;
    _suspended = suspended;
    final context = _navigator.currentContext;
    if (suspended && context != null) showNotice(context, suspendedText);
  }

  @override
  Widget build(BuildContext context) => AppScope(
    state: widget.state,
    child: MaterialApp(
      navigatorKey: _navigator,
      title: 'Chameli',
      debugShowCheckedModeBanner: false,
      theme: chameliTheme(),
      shortcuts: widget.state.isTv ? {...WidgetsApp.defaultShortcuts, ...tvShortcuts} : null,
      builder: (context, page) => context.app.closed ? const MaintenancePage() : page!,
      home: widget.state.isTv ? const TvShell() : const MobileShell(),
    ),
  );
}

/// Replaces the whole app while an admin has maintenance mode on.
class MaintenancePage extends StatelessWidget {
  const MaintenancePage({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return Scaffold(
      body: Message(
        icon: Icons.build_outlined,
        title: app.t('একটু পরেই ফিরছি', 'We will be right back'),
        body: [
          app.t('অ্যাপে রক্ষণাবেক্ষণের কাজ চলছে।', 'The app is down for maintenance.'),
          app.settings.contact,
        ].where((s) => s.isNotEmpty).join('\n'),
        action: Btn(
          label: app.t('আবার চেষ্টা করুন', 'Try again'),
          icon: Icons.refresh,
          style: BtnStyle.primary,
          autofocus: true,
          onTap: app.refreshSettings,
        ),
      ),
    );
  }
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
