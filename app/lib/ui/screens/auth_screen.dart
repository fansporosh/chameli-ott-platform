import 'package:material_ui/material_ui.dart';
import 'package:supabase_flutter/supabase_flutter.dart' show AuthException;

import '../../app_state.dart';
import '../../data/models.dart';
import '../common.dart';
import '../theme.dart';

Future<void> openAuth(BuildContext context) =>
    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const AuthScreen()));

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final _form = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _signUp = false, _busy = false;
  String? _message;
  bool _isError = true;

  @override
  void dispose() {
    for (final c in [_name, _phone, _email, _password]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy || !_form.currentState!.validate()) return;
    final app = AppScope.read(context);
    setState(() {
      _busy = true;
      _message = null;
    });
    final email = _email.text.trim();
    try {
      var signedIn = true;
      if (_signUp) {
        signedIn = await app.repo.signUp(
          email,
          _password.text,
          _name.text.trim(),
          _phone.text.trim(),
        );
      } else {
        await app.repo.signIn(email, _password.text);
      }
      if (!mounted) return;
      if (signedIn) {
        Navigator.of(context).pop();
        return;
      }
      setState(() {
        _signUp = false;
        _isError = false;
        _message = app.t(
          'আপনার ইমেইলে একটি লিংক পাঠানো হয়েছে। সেটি খুলে নিশ্চিত করার পর সাইন ইন করুন।',
          'We sent a link to your email. Open it to confirm, then sign in.',
        );
      });
    } catch (e) {
      debugPrint('Auth failed: $e');
      if (!mounted) return;
      setState(() {
        _isError = true;
        _message = switch (e) {
          AuthException(code: 'user_banned') => suspendedText(app),
          AuthException(code: 'invalid_credentials') => app.t(
            'ইমেইল বা পাসওয়ার্ড ভুল।',
            'Wrong email or password.',
          ),
          AuthException(code: 'user_already_exists') => app.t(
            'এই ইমেইলে আগেই অ্যাকাউন্ট আছে। সাইন ইন করুন।',
            'This email already has an account. Sign in instead.',
          ),
          AuthException(code: 'email_not_confirmed') => app.t(
            'আগে ইমেইলে পাঠানো লিংক খুলে নিশ্চিত করুন।',
            'Confirm your email with the link we sent first.',
          ),
          AuthException(:final message, statusCode: != null) => message,
          _ => app.t(
            'সংযোগ করা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।',
            'Could not connect. Check your internet and try again.',
          ),
        };
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    Widget field(
      TextEditingController c,
      String label,
      IconData icon, {
      TextInputType? type,
      bool secret = false,
      bool last = false,
      String? Function(String)? check,
      List<String>? hints,
    }) => Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: RemoteField(
        child: TextFormField(
          controller: c,
          keyboardType: type,
          obscureText: secret,
          autofillHints: hints,
          autofocus: app.isTv && c == (_signUp ? _name : _email),
          textInputAction: last ? TextInputAction.done : TextInputAction.next,
          onFieldSubmitted: last ? (_) => _submit() : null,
          validator: (v) => check?.call((v ?? '').trim()),
          decoration: InputDecoration(labelText: label, prefixIcon: Icon(icon)),
        ),
      ),
    );

    return Scaffold(
      appBar: app.isTv ? null : AppBar(),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 400),
            child: Form(
              key: _form,
              child: AutofillGroup(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Image.asset('assets/images/logo.png', height: 44),
                    const SizedBox(height: 20),
                    Text(
                      _signUp
                          ? app.t('অ্যাকাউন্ট তৈরি করুন', 'Create account')
                          : app.t('স্বাগতম', 'Welcome back'),
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 20),
                    if (_signUp) ...[
                      field(
                        _name,
                        app.t('পুরো নাম', 'Full name'),
                        Icons.person_outline,
                        hints: [AutofillHints.name],
                        check: (v) => v.isEmpty ? app.t('নাম লিখুন', 'Enter your name') : null,
                      ),
                      field(
                        _phone,
                        app.t('মোবাইল নম্বর (ঐচ্ছিক)', 'Phone (optional)'),
                        Icons.phone_outlined,
                        type: TextInputType.phone,
                        hints: [AutofillHints.telephoneNumber],
                      ),
                    ],
                    field(
                      _email,
                      app.t('ইমেইল ঠিকানা', 'Email address'),
                      Icons.mail_outline,
                      type: TextInputType.emailAddress,
                      hints: [AutofillHints.email],
                      check: (v) => RegExp(r'^\S+@\S+\.\S+$').hasMatch(v)
                          ? null
                          : app.t('সঠিক ইমেইল লিখুন', 'Enter a valid email'),
                    ),
                    field(
                      _password,
                      app.t('পাসওয়ার্ড', 'Password'),
                      Icons.lock_outline,
                      secret: true,
                      last: true,
                      hints: [_signUp ? AutofillHints.newPassword : AutofillHints.password],
                      check: (_) => _password.text.length < 6
                          ? app.t('অন্তত ৬ অক্ষর লিখুন', 'Use at least 6 characters')
                          : null,
                    ),
                    if (_message != null)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 14),
                        child: Text(
                          _message!,
                          textAlign: TextAlign.center,
                          style: TextStyle(color: _isError ? const Color(0xFFFCA5A5) : C.soft),
                        ),
                      ),
                    Btn(
                      label: _busy
                          ? app.t('একটু অপেক্ষা করুন…', 'Please wait…')
                          : _signUp
                          ? app.t('অ্যাকাউন্ট তৈরি করুন', 'Create account')
                          : app.t('সাইন ইন', 'Sign in'),
                      style: BtnStyle.primary,
                      expand: true,
                      onTap: _submit,
                    ),
                    const SizedBox(height: 12),
                    if (app.settings.allowSignUp || _signUp)
                      Btn(
                        label: _signUp
                            ? app.t('ইতিমধ্যে অ্যাকাউন্ট আছে? সাইন ইন', 'Have an account? Sign in')
                            : app.t('অ্যাকাউন্ট নেই? তৈরি করুন', 'New here? Create an account'),
                        expand: true,
                        onTap: () => setState(() {
                          _signUp = !_signUp;
                          _message = null;
                        }),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Adds or removes a title from the viewer's list, after signing in if needed.
Future<void> toggleWatchlist(BuildContext context, Content content) async {
  final app = AppScope.read(context);
  if (app.user == null) {
    await openAuth(context);
    if (!context.mounted || app.user == null) return;
  }
  try {
    await app.toggleWatchlist(content);
  } catch (_) {
    if (context.mounted) {
      toast(context, app.t('সেভ করা যায়নি, আবার চেষ্টা করুন।', 'Not saved. Please try again.'));
    }
  }
}
