import 'package:material_ui/material_ui.dart';

import '../../app_state.dart';
import '../../data/labels.dart';
import '../../data/models.dart';
import '../common.dart';
import '../theme.dart';

/// Shows the plans and prices. Nothing is sold in the app: Google Play and the
/// App Store ask for their own billing for that, and allow no link to another.
class PlansScreen extends StatelessWidget {
  const PlansScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return PageFrame(
      title: app.t('প্ল্যান', 'Plans'),
      child: Loader<List<Plan>>(
        load: app.repo.plans,
        builder: (context, plans, _) => SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(gutter(context), 8, gutter(context), 32),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: C.gold.withValues(alpha: .12),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  app.t(
                    'অ্যাপ থেকে প্যাকেজ কেনা যায় না। আপনার অ্যাকাউন্টে প্যাকেজ থাকলে সাইন ইন করলেই অ্যাপে চালু হবে।',
                    'Plans cannot be bought in the app. If your account has one, it works here as soon as you sign in.',
                  ),
                  style: const TextStyle(color: C.gold),
                ),
              ),
              const SizedBox(height: 16),
              LayoutBuilder(
                builder: (context, box) {
                  final columns = box.maxWidth > 640 ? plans.length.clamp(1, 3) : 1;
                  final width = (box.maxWidth - 14 * (columns - 1)) / columns;
                  return Wrap(
                    spacing: 14,
                    runSpacing: 14,
                    children: [for (final p in plans) SizedBox(width: width, child: _PlanCard(p))],
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _PlanCard extends StatelessWidget {
  const _PlanCard(this.plan);
  final Plan plan;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final price = app.price;
    final current = app.isSubscribed && app.profile?.plan == plan.slug;
    // Focusable on TV so the remote can scroll through the cards.
    return Pressable(
      scale: 1.02,
      onTap: app.isTv ? () {} : null,
      builder: (context, focused) => Container(
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(color: C.surface, borderRadius: BorderRadius.circular(16)),
        foregroundDecoration: focusRing(focused, 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    app.planText(plan.name),
                    style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700),
                  ),
                ),
                if (current)
                  Tag(app.t('আপনার প্ল্যান', 'Your plan'), color: const Color(0xFF2F7D54))
                else if (plan.isPopular)
                  Tag(app.t('জনপ্রিয়', 'Popular')),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              plan.monthly == 0
                  ? app.t('ফ্রি', 'Free')
                  : app.t('${price(plan.monthly)} / মাস', '${price(plan.monthly)} / month'),
              style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700, color: C.white),
            ),
            if (plan.monthly > 0 && plan.yearly != null)
              Text(
                app.t('অথবা ${price(plan.yearly!)} / বছর', 'or ${price(plan.yearly!)} / year'),
                style: const TextStyle(color: C.muted),
              ),
            const SizedBox(height: 12),
            for (final f in plan.features)
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 8,
                  children: [
                    const Icon(Icons.check, size: 18, color: Color(0xFF6FBF8E)),
                    Expanded(
                      child: Text(
                        app.planText(f),
                        style: const TextStyle(color: C.soft, fontSize: 14),
                      ),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}
