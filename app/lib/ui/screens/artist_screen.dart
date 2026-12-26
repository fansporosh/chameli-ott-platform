import 'package:material_ui/material_ui.dart';

import '../../app_state.dart';
import '../../data/labels.dart';
import '../../data/models.dart';
import '../cards.dart';
import '../common.dart';
import '../theme.dart';

/// Portrait, name and role of someone on a title. Opens their page.
class PersonCard extends StatelessWidget {
  const PersonCard(this.credited, {super.key, this.focusNode});
  final CreditedPerson credited;
  final FocusNode? focusNode;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final person = credited.person;
    final name = app.personName(person);
    final role = app.creditText(credited.credits);
    return Pressable(
      label: [name, if (role.isNotEmpty) role].join(', '),
      focusNode: focusNode,
      onTap: person.id == null ? null : () => push(context, ArtistScreen(person)),
      builder: (_, focused) => ExcludeSemantics(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: Container(
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(borderRadius: BorderRadius.circular(10)),
                foregroundDecoration: focusRing(focused, 10),
                child: _Portrait(person),
              ),
            ),
            SizedBox(
              height: cardTextHeight(context),
              child: Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 15,
                        height: 1.25,
                        fontWeight: FontWeight.w600,
                        color: C.white,
                      ),
                    ),
                    Text(
                      role,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 14, height: 1.3, color: C.muted),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Portrait extends StatelessWidget {
  const _Portrait(this.person);
  final Person person;

  @override
  Widget build(BuildContext context) =>
      Art(url: person.imageUrl, title: context.app.personName(person));
}

/// Everything one artist worked on, with a filter by kind.
class ArtistScreen extends StatefulWidget {
  const ArtistScreen(this.person, {super.key});
  final Person person;

  @override
  State<ArtistScreen> createState() => _ArtistScreenState();
}

class _ArtistScreenState extends State<ArtistScreen> {
  String? _type;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final person = widget.person;
    return PageFrame(
      title: app.t('শিল্পী', 'Artist'),
      child: Loader<List<Work>>(
        load: () => app.repo.works(person.id!),
        builder: (context, works, _) {
          final types = {for (final w in works) w.content.type};
          final roles = {for (final w in works) w.content.id: app.creditText(w.credits)};
          return ContentGrid(
            items: [
              for (final w in works)
                if (_type == null || w.content.type == _type) w.content,
            ],
            noteOf: (c) => roles[c.id]!,
            header: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _header(app, person, {
                  for (final w in works)
                    for (final c in w.credits) app.jobName(c.job),
                }),
                if (types.length > 1)
                  PillBar(
                    padding: gutter(context),
                    pills: [
                      Pill(
                        label: app.t('সব', 'All'),
                        selected: _type == null,
                        onTap: () => setState(() => _type = null),
                      ),
                      for (final t in types)
                        Pill(
                          label: app.typeName(t),
                          selected: _type == t,
                          onTap: () => setState(() => _type = t),
                        ),
                    ],
                  ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _header(AppState app, Person person, Set<String> jobs) {
    final large = app.isTv || isWide(context);
    final bio = app.personBio(person);
    final bioText = bio == null
        ? null
        : Text(bio, style: const TextStyle(color: C.soft, fontSize: 16, height: 1.5));
    return Padding(
      padding: EdgeInsets.fromLTRB(gutter(context), 4, gutter(context), 18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 14,
        children: [
          Row(
            spacing: large ? 24 : 16,
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: SizedBox(
                  width: large ? 144 : 120,
                  height: large ? 180 : 150,
                  child: _Portrait(person),
                ),
              ),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 6,
                  children: [
                    Text(app.personName(person), style: display(large ? 50 : 38)),
                    if (jobs.isNotEmpty)
                      Text(
                        jobs.join(', '),
                        style: const TextStyle(color: C.muted, fontSize: 16, height: 1.35),
                      ),
                    if (large && bioText != null)
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 560),
                        child: bioText,
                      ),
                  ],
                ),
              ),
            ],
          ),
          if (!large) ?bioText,
        ],
      ),
    );
  }
}
