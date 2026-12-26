import 'package:material_ui/material_ui.dart';

import '../../app_state.dart';
import '../../config.dart';
import '../../data/models.dart';
import '../cards.dart';
import '../common.dart';
import '../theme.dart';
import 'auth_screen.dart';
import 'plans_screen.dart';

class AccountView extends StatelessWidget {
  const AccountView({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final user = app.user;
    final end = app.profile?.end?.toLocal();
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 640),
        child: ListView(
          padding: EdgeInsets.fromLTRB(gutter(context), 8, gutter(context), 32),
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: C.surface, borderRadius: BorderRadius.circular(16)),
              child: Row(
                spacing: 14,
                children: [
                  const CircleAvatar(
                    radius: 28,
                    backgroundColor: C.raised,
                    child: Jasmine(size: 32),
                  ),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          user == null
                              ? app.t('সাইন ইন করা নেই', 'Not signed in')
                              : app.profile?.fullName ?? user.email,
                          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700),
                        ),
                        Text(
                          user == null
                              ? app.t(
                                  'তালিকা ও দেখার অগ্রগতি রাখতে সাইন ইন করুন',
                                  'Sign in to keep your list and progress',
                                )
                              : app.isSubscribed
                              ? app.t(
                                  'প্রিমিয়াম, মেয়াদ ${app.n('${end!.day}/${end.month}/${end.year}')} পর্যন্ত',
                                  'Premium until ${end.day}/${end.month}/${end.year}',
                                )
                              : app.t('ফ্রি অ্যাকাউন্ট', 'Free account'),
                          style: const TextStyle(color: C.muted),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Row(
              spacing: 10,
              children: [
                const Icon(Icons.language, color: C.muted),
                Expanded(
                  child: Text(app.t('ভাষা', 'Language'), style: const TextStyle(fontSize: 16)),
                ),
                for (final (bangla, label) in const [(true, 'বাংলা'), (false, 'English')])
                  SizedBox(
                    height: 40,
                    child: Pill(
                      label: label,
                      selected: app.bangla == bangla,
                      onTap: () => app.bangla = bangla,
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 12),
            if (user == null)
              Btn(
                label: app.t('সাইন ইন / অ্যাকাউন্ট তৈরি', 'Sign in / create account'),
                style: BtnStyle.primary,
                icon: Icons.login,
                expand: true,
                onTap: () => openAuth(context),
              )
            else ...[
              _Item(
                Icons.bookmark_outline,
                app.t('আমার তালিকা', 'My list'),
                () => push(context, const WatchlistScreen()),
              ),
              _Item(
                Icons.history,
                app.t('দেখার ইতিহাস', 'Watch history'),
                () => push(context, const HistoryScreen()),
              ),
              _Item(
                Icons.edit_outlined,
                app.t('প্রোফাইল পরিবর্তন', 'Edit profile'),
                () => push(context, const EditProfileScreen()),
              ),
            ],
            _Item(
              Icons.workspace_premium_outlined,
              app.t('প্ল্যান', 'Plans'),
              () => push(context, const PlansScreen()),
            ),
            for (final (type, bn, en) in const [
              ('terms', 'সেবার শর্তাবলী', 'Terms of service'),
              ('privacy', 'গোপনীয়তা নীতি', 'Privacy policy'),
              ('content-guide', 'কন্টেন্ট গাইডলাইন', 'Content guidelines'),
            ])
              _Item(
                Icons.description_outlined,
                app.t(bn, en),
                () => push(context, LegalScreen(type: type, title: app.t(bn, en))),
              ),
            if (Config.isLocal)
              _Item(
                Icons.dns_outlined,
                app.t('সার্ভারের ঠিকানা', 'Server address'),
                () => push(context, const ServerScreen()),
              ),
            if (user != null)
              _Item(Icons.logout, app.t('সাইন আউট', 'Sign out'), () async {
                try {
                  await app.repo.signOut();
                } catch (e) {
                  debugPrint('Sign out failed: $e');
                  if (context.mounted) {
                    toast(context, app.t('সাইন আউট করা যায়নি।', 'Could not sign out.'));
                  }
                }
              }),
          ],
        ),
      ),
    );
  }
}

class _Item extends StatelessWidget {
  const _Item(this.icon, this.label, this.onTap);
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(top: 8),
    child: Pressable(
      label: label,
      scale: 1.01,
      onTap: onTap,
      builder: (_, focused) => ExcludeSemantics(
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
          decoration: BoxDecoration(color: C.surface, borderRadius: BorderRadius.circular(12)),
          foregroundDecoration: focused ? focusRing(true, 12) : null,
          child: Row(
            spacing: 14,
            children: [
              Icon(icon, color: C.soft),
              Expanded(child: Text(label, style: const TextStyle(fontSize: 16))),
              const Icon(Icons.chevron_right, color: C.muted),
            ],
          ),
        ),
      ),
    ),
  );
}

class WatchlistView extends StatelessWidget {
  const WatchlistView({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    if (app.user == null) {
      return Message(
        icon: Icons.bookmark_outline,
        title: app.t('আপনার তালিকা দেখতে সাইন ইন করুন', 'Sign in to see your list'),
        action: Btn(
          label: app.t('সাইন ইন', 'Sign in'),
          style: BtnStyle.primary,
          onTap: () => openAuth(context),
        ),
      );
    }
    return ContentGrid(
      items: app.watchlist,
      empty: Message(
        icon: Icons.bookmark_add_outlined,
        title: app.t('তালিকা এখনো খালি', 'Your list is empty'),
        body: app.t(
          'যেকোনো কন্টেন্টে “আমার তালিকা” চাপলে তা এখানে থাকবে।',
          'Press “My list” on any title to keep it here.',
        ),
      ),
    );
  }
}

class WatchlistScreen extends StatelessWidget {
  const WatchlistScreen({super.key});

  @override
  Widget build(BuildContext context) =>
      PageFrame(title: context.app.t('আমার তালিকা', 'My list'), child: const WatchlistView());
}

class HistoryScreen extends StatelessWidget {
  const HistoryScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final titles = <String, Content>{for (final h in app.history.reversed) h.content.id: h.content}
        .values
        .toList()
        .reversed
        .toList();
    return PageFrame(
      title: app.t('দেখার ইতিহাস', 'Watch history'),
      child: ContentGrid(
        items: titles,
        empty: Message(
          icon: Icons.history,
          title: app.t('এখনো কিছু দেখা হয়নি', 'Nothing watched yet'),
        ),
      ),
    );
  }
}

class EditProfileScreen extends StatefulWidget {
  const EditProfileScreen({super.key});

  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<EditProfileScreen> {
  late final TextEditingController _name, _phone;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    final profile = AppScope.read(context).profile;
    _name = TextEditingController(text: profile?.fullName);
    _phone = TextEditingController(text: profile?.phone);
  }

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_busy) return;
    final app = AppScope.read(context);
    setState(() => _busy = true);
    try {
      await app.repo.updateProfile(_name.text.trim(), _phone.text.trim());
      await app.refreshAccount();
      if (mounted) Navigator.of(context).pop();
    } catch (e) {
      debugPrint('Profile not saved: $e');
      if (!mounted) return;
      setState(() => _busy = false);
      toast(context, app.t('সেভ করা যায়নি, আবার চেষ্টা করুন।', 'Not saved. Please try again.'));
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return PageFrame(
      title: app.t('প্রোফাইল পরিবর্তন', 'Edit profile'),
      child: Align(
        alignment: Alignment.topCenter,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 480),
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              RemoteField(
                child: TextField(
                  controller: _name,
                  autofocus: app.isTv,
                  decoration: InputDecoration(labelText: app.t('পুরো নাম', 'Full name')),
                ),
              ),
              const SizedBox(height: 14),
              RemoteField(
                child: TextField(
                  controller: _phone,
                  keyboardType: TextInputType.phone,
                  decoration: InputDecoration(labelText: app.t('মোবাইল নম্বর', 'Phone')),
                ),
              ),
              const SizedBox(height: 20),
              Btn(
                label: _busy ? app.t('সেভ হচ্ছে…', 'Saving…') : app.t('সেভ করুন', 'Save'),
                style: BtnStyle.primary,
                expand: true,
                onTap: _save,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Changes which computer on the wifi the app reads from.
class ServerScreen extends StatefulWidget {
  const ServerScreen({super.key});

  @override
  State<ServerScreen> createState() => _ServerScreenState();
}

class _ServerScreenState extends State<ServerScreen> {
  final _address = TextEditingController(text: Config.supabaseUrl);
  bool _busy = false;

  @override
  void dispose() {
    _address.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_busy) return;
    final app = AppScope.read(context);
    final address = Config.parseServer(_address.text);
    if (address == null) {
      toast(context, app.t('ঠিকানাটি ঠিক নয়।', 'That address is not valid.'));
      return;
    }
    setState(() => _busy = true);
    await app.onServerChanged?.call(address);
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return PageFrame(
      title: app.t('সার্ভারের ঠিকানা', 'Server address'),
      child: Align(
        alignment: Alignment.topCenter,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 480),
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Text(
                app.t(
                  'যে কম্পিউটারে Chameli চলছে, একই ওয়াইফাইয়ে তার ঠিকানা লিখুন।',
                  'Enter the address of the computer running Chameli on this wifi.',
                ),
                style: const TextStyle(color: C.soft, fontSize: 16, height: 1.5),
              ),
              const SizedBox(height: 16),
              RemoteField(
                child: TextField(
                  controller: _address,
                  autofocus: app.isTv,
                  autocorrect: false,
                  keyboardType: TextInputType.url,
                  decoration: InputDecoration(labelText: app.t('ঠিকানা', 'Address')),
                ),
              ),
              const SizedBox(height: 20),
              Btn(
                label: app.t('সেভ করুন', 'Save'),
                style: BtnStyle.primary,
                expand: true,
                onTap: _save,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Shows a legal page that admins edit on the website.
class LegalScreen extends StatelessWidget {
  const LegalScreen({super.key, required this.type, required this.title});
  final String type, title;

  @override
  Widget build(BuildContext context) => PageFrame(
    title: title,
    child: Loader<LegalPage?>(
      load: () => context.app.repo.legalPage(type),
      builder: (context, page, _) {
        final lines = (page?.body ?? '').split('\n').where((l) => l.trim().isNotEmpty).toList();
        if (lines.isEmpty) return const EmptySection();
        return ListView.builder(
          padding: EdgeInsets.fromLTRB(gutter(context), 8, gutter(context), 32),
          itemCount: lines.length,
          itemBuilder: (context, i) {
            final line = lines[i].trim();
            final heading = RegExp(r'^#+\s*').matchAsPrefix(line);
            final text = heading != null
                ? line.substring(heading.end)
                : line.replaceFirst(RegExp(r'^[-*]\s+'), '•  ');
            final child = Padding(
              padding: EdgeInsets.only(top: heading == null ? 4 : 14),
              child: Text(
                text.replaceAll('**', ''),
                style: heading == null
                    ? const TextStyle(color: C.soft, fontSize: 15, height: 1.55)
                    : const TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
              ),
            );
            // A remote scrolls by moving focus, so each line can take it.
            return context.app.isTv
                ? Focus(
                    autofocus: i == 0,
                    onFocusChange: (on) {
                      if (on) {
                        Scrollable.ensureVisible(context, alignment: .5);
                      }
                    },
                    child: child,
                  )
                : child;
          },
        );
      },
    ),
  );
}
