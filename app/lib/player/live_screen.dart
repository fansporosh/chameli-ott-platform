import 'package:material_ui/material_ui.dart';

import '../app_state.dart';
import '../data/models.dart';
import '../ui/common.dart';
import '../ui/theme.dart';
import 'video_stage.dart';

/// Public HLS test stream. The website plays the same one, with the same label,
/// for channels that have no stream address yet.
const testStreamUrl = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';

class LiveScreen extends StatefulWidget {
  const LiveScreen({super.key, required this.channels, required this.index});
  final List<Channel> channels;
  final int index;

  @override
  State<LiveScreen> createState() => _LiveScreenState();
}

class _LiveScreenState extends State<LiveScreen> {
  late int _index = widget.index;

  void _go(int step) => setState(() => _index = (_index + step) % widget.channels.length);

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final channel = widget.channels[_index];
    final many = widget.channels.length > 1;
    return PlayerFrame(
      child: VideoStage(
        key: ValueKey(channel.id),
        url: channel.streamUrl ?? testStreamUrl,
        live: true,
        title: app.t(channel.nameBn, channel.name),
        badge: channel.streamUrl == null
            ? Tag(app.t('পরীক্ষামূলক ভিডিও', 'Test video'), color: C.gold, textColor: Colors.black)
            : Tag(app.t('লাইভ', 'LIVE'), color: C.live),
        onUp: many ? () => _go(1) : null,
        onDown: many ? () => _go(-1) : null,
        remoteHint: many ? app.t('▲ ▼ চেপে চ্যানেল বদলান', 'Press ▲ ▼ to change channel') : null,
        footer: many
            ? SizedBox(
                height: 62,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: widget.channels.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 8),
                  itemBuilder: (_, i) => SizedBox(
                    width: 92,
                    child: Pressable(
                      label: app.t(widget.channels[i].nameBn, widget.channels[i].name),
                      onTap: () => setState(() => _index = i),
                      builder: (_, focused) => Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: i == _index ? C.brand : C.raised,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        foregroundDecoration: focusRing(focused, 10),
                        child: ChannelLogo(widget.channels[i]),
                      ),
                    ),
                  ),
                ),
              )
            : null,
      ),
    );
  }
}
