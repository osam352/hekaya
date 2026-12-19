/* حكاية — باكدج الرفع على يوتيوب + مكان جاهز للرفع المستقبلي
 *
 * ملاحظة مهمة: التطبيق ده ثابت بالكامل، ومفيش فيه أي رفع ولا أي مفتاح.
 * اللي هنا بيجهّز الملفات بس (عنوان، وصف، وسوم، غلاف) وينزّلها على جهاز المستخدم.
 *
 * لو حبينا نضيف رفع تلقائي بعدين، الطريق الوحيد الصح هو YouTube Data API v3:
 *   1. مشروع على Google Cloud + تفعيل YouTube Data API v3.
 *   2. OAuth 2.0 (مش API key) بصلاحية youtube.upload — الـAPI key لوحده مش بيعمل رفع.
 *   3. رفع resumable: POST https://www.googleapis.com/upload/youtube/v3/videos
 *      بالـaccess_token بتاع صاحب القناة، مع title/description/tags/privacyStatus.
 *   4. موافقة OAuth لازم تتاخد من صاحب القناة نفسه، والتوكن بيتجدد (refresh token).
 *   5. الحصة المجانية اليومية حوالي 1600 وحدة، والرفع الواحد بياخد 1600 وحدة تقريبًا
 *      (يعني فيديو واحد في اليوم على الحصة الافتراضية).
 * عشان كده الرفع مش مبني هنا، ومفيش أي مفتاح ولا محاولة اتصال بأي API.
 */
(() => {
  'use strict';

  function hashtags(topic, child) {
    const base = ['#حكاية', '#قصص_أطفال', '#قصص_قبل_النوم', '#عامية_مصرية'];
    if (topic) base.push('#' + String(topic).replace(/\s+/g, '_'));
    return base.join(' ');
  }

  function build(story) {
    const name = story.child || 'طفلك';
    const topic = story.topic || '';
    const yt = story.yt || {};
    const title = (yt.title || (story.title + ' | حكاية قبل النوم')).slice(0, 100);
    const summary = (story.story || '').split(/(?<=[.!؟])\s+/).slice(0, 2).join(' ').slice(0, 260);
    const desc = [
      yt.description || (summary + (story.moral ? '\n\nالعبرة: ' + story.moral : '')),
      '',
      'قصة قصيرة بالعامية المصرية لبطلها ' + name + (topic ? '، عن ' + topic : '') + '.',
      'من تطبيق حكاية: قصص قبل النوم باسم طفلك، بصوت دافئ.',
      '',
      (yt.hashtags || hashtags(topic, name))
    ].join('\n');
    const tags = (yt.tags && yt.tags.length ? yt.tags : [name, 'قصص أطفال', 'قصص قبل النوم', 'حكاية', 'عامية مصرية', topic].filter(Boolean));
    const thumbText = (yt.thumbnail_text || story.title || '').slice(0, 40);
    return { title, description: desc, tags, thumbnailText: thumbText, topic, child: name };
  }

  function asText(pkg) {
    return [
      '=== باكدج رفع «حكاية» على يوتيوب ===',
      '',
      '١) عنوان الفيديو:',
      pkg.title,
      '',
      '٢) الوصف:',
      pkg.description,
      '',
      '٣) الوسوم (Tags):',
      pkg.tags.join(', '),
      '',
      '٤) نص صورة الغلاف:',
      pkg.thumbnailText,
      '',
      '٥) الملفات:',
      '- الفيديو: نزّله من زرار «نزّل الفيديو» فوق (mp4).',
      '- الغلاف: نزّله من زرار «نزّل الغلاف» (1280×720).',
      '',
      'خطوات الرفع اليدوي:',
      '1. يوتيوب استوديو → إنشاء → رفع فيديو → اختار الملف.',
      '2. الصق العنوان والوصف والوسوم من فوق.',
      '3. ارفع صورة الغلاف.',
      '4. اختار «محتوى للأطفال؟» حسب المحتوى، وحدد الجمهور المناسب.',
      '5. انشر.',
      '',
      'ملحوظة: الرفع هنا يدوي بالكامل. التطبيق مش بيرفع أي حاجة على يوتيوب ولا بيكلم أي API.'
    ].join('\n');
  }

  /* مكان الرفع المستقبلي — مش منفّذ عن قصد */
  async function publish() {
    throw new Error('الرفع التلقائي مش مبني في النسخة دي. الباكدج بينزّل على الجهاز والرفع يدوي.');
  }

  window.HekayaUpload = { build, asText, publish };
})();
