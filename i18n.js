/* اللغة: عربي / English. الاختيار يتحفظ في الجهاز. */
(function () {
  var L = "ar"; try { L = localStorage.getItem("alf_lang") || "ar"; } catch (e) {}
  if (L !== "en") L = "ar";
  var H = document.documentElement; H.lang = L; H.dir = L === "en" ? "ltr" : "rtl"; H.classList.toggle("en", L === "en");
  window.ALF_LANG = L;

  var D = {
    "الفايز": "ALFAYZ", "سجّل اسمك ورقم جوالك، وطلبك يوصل لنا على طول وهنتواصل معاك خلال دقائق.": "Leave your name and mobile number. Your request reaches us right away and we'll contact you within minutes.", "الرئيسية": "Home", "أعمالنا": "Our Work", "العروض": "Offers", "تواصل معنا": "Contact Us", "القائمة": "Menu",
    "إنتاج إعلامي وتصوير احترافي في الرياض": "Media production & professional filming in Riyadh",
    "إنتاج إعلامي": "Media production",
    "نصوّر قصتك": "We film your story", "بجودة سينمائية": "in cinematic quality",
    "برامج، إعلانات، حفلات وفعاليات، عقارات، ومونتاج وجرافيك. من الفكرة إلى النسخة النهائية في مكان واحد.": "Shows, commercials, events, real estate, editing and graphics. From the idea to the final cut, all in one place.",
    "ونصمم أيضاً مواقع إلكترونية وتطبيقات جوال احترافية.": "We also design professional websites and mobile apps.",
    "ابدأ مشروعك": "Start your project", "شاهد أعمالنا": "See our work", "من أعمالنا": "From our work", "إيقاف": "Pause", "تشغيل": "Play",
    "العمل السابق (يسار)": "Previous work", "العمل التالي (يمين)": "Next work", "شريط الأعمال": "Works strip",
    "تابعنا": "Follow us", "حساباتنا": "Our accounts", "إنستجرام": "Instagram", "تيك توك": "TikTok", "يوتيوب": "YouTube", "فيسبوك": "Facebook", "سناب شات": "Snapchat", "جوجل": "Google",
    "أرقام": "Numbers", "مشروع منجز": "Projects done", "عميل": "Clients", "خدمات متخصصة": "Services", "سنوات خبرة": "Years of experience",
    "العروض والأخبار": "Offers & news", "آخر عروضنا.": "Our latest offers.", "كل العروض": "All offers",
    "خدماتنا": "Our Services", "اضغط على أي خدمة لتشاهد أعمالها.": "Tap any service to see its work.", "كل الأعمال": "All work",
    "تصوير البرامج": "TV & Podcast Production", "تصوير برامج تلفزيونية وبودكاست بعدة كاميرات وإضاءة وصوت احترافي.": "Multi-camera TV shows and podcasts with professional lighting and sound.",
    "الإعلانات": "Commercials", "أفكار وتصوير إعلانات تجارية قصيرة تعزز الحضور وتزيد المبيعات.": "Ideas and filming for short commercials that build presence and boost sales.",
    "التسويق والإسبونسر": "Marketing & Sponsorship", "حملات محتوى وتسويق بالرعاية تربط علامتك بالجمهور المناسب.": "Content and sponsored campaigns that connect your brand with the right audience.",
    "الحفلات والفعاليات": "Events & Celebrations", "تغطية كاملة للحفلات والمؤتمرات والمعارض، تصوير وبث ولقطات سريعة.": "Full coverage of parties, conferences and exhibitions: filming, live streaming and quick edits.", "تغطية كاملة للحفلات والمؤتمرات والمعارض، تصوير ولقطات سريعة.": "Full coverage of parties, conferences and exhibitions: filming and quick clips.",
    "المونتاج": "Video Editing", "مونتاج وتصحيح ألوان ومؤثرات وصوت لإخراج فيديو بمستوى سينمائي.": "Editing, color grading, effects and sound for a cinematic finish.",
    "الجرافيك": "Graphic Design", "هوية بصرية وتصاميم سوشيال ميديا وموشن جرافيك.": "Brand identity, social media designs and motion graphics.",
    "تصوير العقارات": "Real Estate Filming", "تصوير داخلي وخارجي وبالطائرة للمنازل والمشاريع لإبراز أفضل ما فيها.": "Interior, exterior and drone filming that shows homes and projects at their best.",
    "تصميم المواقع الإلكترونية": "Website Design", "مواقع سريعة وأنيقة تعمل على الجوال والكمبيوتر، مع لوحة تحكم سهلة لإدارة المحتوى.": "Fast, elegant websites for mobile and desktop, with an easy control panel.",
    "تصميم التطبيقات": "App Design", "تطبيقات جوال وتطبيقات ويب بتصميم عصري وتجربة استخدام سهلة، جاهزة للنشر والتحميل.": "Mobile and web apps with a modern design and easy experience, ready to publish.",
    "شاهد الأعمال ←": "See work →", "شاهد المنصات والأعمال ←": "See platforms & work →", "اطلب الخدمة ←": "Request service →",
    "حملات إعلانية على جوجل": "Google ad campaigns", "حملات إعلانية على سناب شات": "Snapchat ad campaigns", "حملات إعلانية على تيك توك": "TikTok ad campaigns", "حملات إعلانية على فيسبوك": "Facebook ad campaigns", "حملات إعلانية على يوتيوب": "YouTube ad campaigns",
    "عملاؤنا": "Our Clients", "شركاء النجاح الذين وثقوا بنا.": "Partners who trusted us.",
    "من نحن": "About Us",
    "الفايز فريق من المصورين والمونتيرين والمصممين في الرياض. نؤمن أن الصورة الجيدة تبيع أكثر من ألف كلمة، ونعمل مع الشركات والمنصات والأفراد لتحويل أفكارهم إلى محتوى مرئي يترك أثراً.": "ALFAYZ is a team of filmmakers, editors and designers in Riyadh. We believe a good picture sells more than a thousand words, and we work with companies, platforms and individuals to turn their ideas into visual content that leaves a mark.",
    "من تصوير البرامج والإعلانات، إلى تغطية الحفلات والفعاليات وتصوير العقارات، نجمع الجودة والسرعة والالتزام بالمواعيد.": "From shows and commercials to events and real estate, we combine quality, speed and on-time delivery.",
    "معدات تصوير وإضاءة احترافية": "Professional camera and lighting gear", "فريق متخصص في كل مرحلة من الإنتاج": "A specialist team for every stage of production", "تسليم في الموعد وبجودة عالية": "On-time, high-quality delivery",
    "جاهز تبدأ مشروعك؟": "Ready to start your project?", "كلمنا الآن ونرتب لك موعد وعرض سعر بدون التزام.": "Talk to us now and we'll set a meeting and a free quote.",
    "واتساب": "WhatsApp", "اتصل بنا": "Call us", "اتصال": "Call", "البريد": "Email", "العنوان": "Address", "أوقات العمل": "Working hours",
    "أرسل تفاصيل مشروعك وسنرد عليك بأقرب وقت.": "Send us your project details and we'll reply soon.",
    "الاسم": "Name", "رقم الجوال": "Mobile number", "الخدمة المطلوبة": "Service needed", "أخرى": "Other", "تفاصيل المشروع": "Project details", "إرسال الطلب": "Send request",
    "الرياض، المملكة العربية السعودية": "Riyadh, Saudi Arabia", "يومياً من 9 ص إلى 9 م": "Daily, 9 AM to 9 PM",
    "روابط سريعة": "Quick links", "بوابة العملاء": "Client portal", ". جميع الحقوق محفوظة.": ". All rights reserved.",
    "نجمع إحصاءات زيارات مجهولة (الدولة والمدينة) لتحسين الموقع، ولا نحفظ بياناتك الشخصية.": "We collect anonymous visit stats (country and city) to improve the site, and we don't keep your personal data.",
    "💬 الدردشة": "💬 Chat", "المساعد": "Assistant", "المساعد الآلي": "Assistant", "💬 تحدث مع موظف": "💬 Talk to a person", "الخدمات": "Services", "الأسعار": "Prices", "التواصل": "Contact",
    "ابدأ المحادثة": "Start chat", "→ رجوع للمساعد": "← Back to assistant", "إرسال": "Send", "اسمك": "Your name", "رقم جوالك": "Your mobile", "اكتب رسالتك...": "Type your message...", "اكتب سؤالك...": "Type your question...",
    "المواقع والتطبيقات": "Websites & Apps", "كل الصفحات": "All pages", "شعار الفايز": "ALFAYZ logo", "إغلاق": "Close",
    "معرض الأعمال": "Portfolio", "اختر الخدمة لتشاهد أعمالها، واضغط على أي عمل لمشاهدته بالحجم الكامل.": "Pick a service to see its work, and tap any piece to view it full size.",
    "الكل": "All", "كل ما تحتاجه من التصوير حتى التسويق، في مكان واحد.": "Everything you need, from filming to marketing, in one place.", "لا توجد أعمال في هذه الخدمة بعد.": "No work in this service yet.",
    "عجبك شغلنا؟": "Like our work?", "ابدأ مشروعك معنا": "Start your project with us", "عروض وأخبار": "Offers & news", "آخر عروضنا وأخبارنا. تظهر هنا العروض السارية فقط.": "Our latest offers and news. Only current offers show here.",
    "لا توجد عروض حالياً. تابعنا لتصلك أحدث العروض، أو تواصل معنا واطلب عرض سعر لمشروعك.": "No offers right now. Follow us for the latest, or contact us for a quote.", "اطلب عرض سعر": "Get a quote",
    "اضغط هنا لفتح الموقع ↗": "Tap to open the website ↗", "اضغط هنا للتحميل ↗": "Tap to download ↗", "🌐 موقع": "🌐 Website", "📱 تطبيق": "📱 App",
    "اضغط على اللوجو لفتح الموقع": "Tap the logo to open the website", "اضغط على اللوجو لتحميل التطبيق": "Tap the logo to download the app", "تحميل": "Download", "كل المنصات": "All platforms",
    "تشغيل الفيديو": "Play video", "جارٍ تحميل الفيديو...": "Loading video...", "جارٍ الإرسال...": "Sending...", "تم الإرسال. سنتواصل معك قريباً.": "Sent. We'll contact you soon.",
    "تعذر الإرسال. تواصل معنا عبر واتساب.": "Couldn't send. Please contact us on WhatsApp.", "تأكد من الاسم ورقم الجوال.": "Please check your name and mobile number.",
    "أهلاً وسهلاً 👋 كيف أقدر أساعدك؟": "Welcome 👋 How can I help?", "هذي خدماتنا، اختر اللي يهمك:": "Here are our services, pick one:",
    "الأسعار تختلف حسب الخدمة وحجم الشغل. تسأل عن أي خدمة؟": "Prices depend on the service and the size of the work. Which service are you asking about?",
    "عذراً، ما فهمت قصدك تماماً 🙏 تقدر تتكلم مع الدعم الفني مباشرة، أو تختار من هنا:": "Sorry, I didn't quite get that 🙏 You can talk to our support team directly, or pick from here:",
    "العفو 🌟 لو احتجت أي شيء أنا هنا.": "You're welcome 🌟 I'm here if you need anything.", "آخر عروضنا موجودة في صفحة العروض.": "Our latest offers are on the Offers page.",
    "تقدر تشاهد أعمالنا مقسمة حسب كل خدمة.": "You can see our work sorted by service.", "تقدر تكلمنا مباشرة على واتساب.": "You can talk to us directly on WhatsApp.",
    "🎬 شاهد أعمالنا": "🎬 See our work", "💬 واتساب": "💬 WhatsApp", "💬 أو واتساب": "💬 Or WhatsApp", "💰 الأسعار": "💰 Prices", "📍 تواصل معنا": "📍 Contact us", "📝 اطلب الخدمة": "📝 Request service", "📝 اطلب عرض سعر": "📝 Get a quote",
    "📞 اتصال": "📞 Call", "📢 شاهد العروض": "📢 See offers", "🔐 بوابة العملاء": "🔐 Client portal", "🛠 الخدمات": "🛠 Services", "🧑‍💼 تحدث مع الدعم الفني": "🧑‍💼 Talk to support",
    "🌐 شاهد مواقع صممناها": "🌐 Websites we designed", "📱 شاهد تطبيقات صممناها": "📱 Apps we designed",
    "أهلاً بك في الفايز 👋 اسألني عن الخدمات أو الأسعار أو التواصل.": "Welcome to ALFAYZ 👋 Ask me about our services, prices or how to reach us.",
    "لم أفهم سؤالك تماماً. تواصل معنا مباشرة على واتساب ليساعدك فريقنا.": "I didn't quite get your question. Contact us on WhatsApp and our team will help.",
    "عرض": "Offer",
    "نقدم: تصوير البرامج، الإعلانات، التسويق والإسبونسر، تغطية الحفلات والفعاليات، المونتاج، الجرافيك، تصوير العقارات، وتصميم المواقع الإلكترونية والتطبيقات.": "We offer: TV & podcast production, commercials, marketing & sponsorship, event coverage, video editing, graphic design, real estate filming, and website & app design.",
    "تختلف الأسعار حسب نوع المشروع ومدته. أرسل لنا تفاصيل مشروعك من نموذج التواصل أو واتساب وسنرسل لك عرض سعر خلال وقت قصير.": "Prices depend on the type and length of the project. Send us your details through the contact form or WhatsApp and we'll send you a quote shortly.",
    "نصوّر العقارات من الداخل والخارج وبالطائرة المسيّرة (حسب الأنظمة)، مع مونتاج جاهز للنشر على المنصات.": "We film properties inside and out, and by drone (where allowed), with edits ready to post on social platforms.",
    "نغطي الحفلات والفعاليات والمؤتمرات بفريق تصوير متعدد الكاميرات مع مونتاج سريع للقطات الترويجية.": "We cover parties, events and conferences with a multi-camera team and quick promo edits.",
    "نقدم مونتاج احترافي مع تصحيح ألوان وصوت ومؤثرات، سواء لمواد صوّرناها أو صوّرتها أنت.": "We offer professional editing with color, sound and effects, for footage we shot or you shot.",
    "نصمم هويات بصرية وتصاميم سوشيال ميديا وموشن جرافيك.": "We design brand identities, social media posts and motion graphics.",
    "ندير حملات محتوى تسويقي ورعاية تربط علامتك بجمهورك، ونصوّر الإعلانات الخاصة بها.": "We run marketing and sponsorship campaigns that connect your brand with your audience, and we film the ads for them.",
    "نصمم مواقع إلكترونية وتطبيقات جوال بتصميم عصري وتجربة سهلة، ويمكنك مشاهدة نماذج من أعمالنا في قسم «مواقع وتطبيقات» في الصفحة الرئيسية.": "We design websites and mobile apps with a modern look and easy experience. You can see examples on our Our Work page.",
    "مدة التسليم تعتمد على حجم المشروع. المشاريع الصغيرة خلال أيام، والكبيرة نتفق معك على جدول واضح قبل البدء.": "Delivery time depends on the project size. Small projects take days, and for big ones we agree on a clear schedule first.",
    "مدة التسليم حسب حجم المشروع: الصغير خلال أيام، والكبير نتفق معك على جدول واضح قبل نبدأ.": "Delivery depends on project size: small ones take days, and for big ones we agree on a clear schedule before we start.",
    "أكيد 🙏 بحوّلك للدعم الفني يكلمك مباشرة هنا. سجل اسمك ورقمك وبيردون عليك في أقرب وقت.": "Sure 🙏 I'll connect you with our support team right here. Leave your name and number and they'll reply soon.",
    "لو عندك مشروع معنا تقدر تتابعه من بوابة العملاء بالكود اللي وصلك.": "If you have a project with us, follow it in the client portal with the code you received.",
    "تمام 👌 الموقع لشركة ولا متجر ولا صفحة لإعلان؟": "Great 👌 Is the website for a company, an online store, or a landing page for an ad?",
    "تمام 👌 التطبيق للجوال (أندرويد وآيفون) ولا تطبيق ويب ولا لوحة تحكم؟": "Great 👌 Is the app for phones (Android & iPhone), a web app, or a control panel?",
    "موقع لشركة": "Company website", "متجر إلكتروني": "Online store", "صفحة هبوط لإعلان": "Ad landing page", "أندرويد وآيفون": "Android & iPhone", "تطبيق ويب": "Web app", "لوحة تحكم لشركتك": "Control panel for your company",
    "موقع تعريفي لشركتك بالخدمات والأعمال ووسائل التواصل، مع لوحة تحكم سهلة.": "A company website with your services, work and contact details, plus an easy control panel.",
    "متجر بمنتجاتك وسلة ودفع إلكتروني، يشتغل على الجوال والكمبيوتر.": "A store with your products, a cart and online payment, on mobile and desktop.",
    "صفحة واحدة سريعة لحملة إعلانية، هدفها تجيب لك طلبات وعملاء.": "One fast page for an ad campaign, built to bring you orders and customers.",
    "تطبيق واحد يشتغل على الأندرويد والآيفون، جاهز للرفع على المتاجر.": "One app for Android and iPhone, ready for the app stores.",
    "تطبيق يفتح من المتصفح ويتثبت على الشاشة الرئيسية بدون متجر.": "An app that opens in the browser and installs on the home screen, no store needed.",
    "نظام داخلي لإدارة الموظفين أو العملاء أو المشاريع.": "An internal system to manage staff, clients or projects.",
    "أبغى أتكلم مع الدعم الفني": "I'd like to talk to support", "محادثة مباشرة": "Live chat", "🤖 المساعد": "🤖 Assistant",
    "اكتب اسمك ورقم جوالك، وطلبك يوصل للدعم الفني على طول ويرد عليك هنا. ولو قفلت الصفحة نتواصل معك على رقمك.": "Enter your name and mobile number and your request goes straight to our support team, who will reply here. If you close the page, we'll contact you on your number.",
    "اكتب رقم جوال صحيح عشان نقدر نتواصل معك.": "Please enter a valid mobile number so we can reach you.", "تعذر الإرسال، حاول بعد قليل أو تواصل واتساب.": "Couldn't send. Try again shortly or contact us on WhatsApp.",
    "انتظر قليلاً قبل إرسال طلب آخر.": "Please wait a moment before sending another request.",
    "تيك توك مسمحش بتشغيل الفيديو ده هنا، افتحه من الزرار تحت.": "TikTok doesn't allow this video to play here. Open it with the button below.",
    "تطبيق": "App", "موقع إلكتروني": "Website", "مخفية": "Hidden", "فيلا": "Villa", "فيلا دوبلكس": "Duplex villa", "عمارة سكنية": "Residential building",
    "الفايز | تصوير وإنتاج إعلامي": "ALFAYZ | Filming & Media Production", "الفايز | إنتاج إعلامي وتصوير احترافي في الرياض": "ALFAYZ | Media Production & Filming in Riyadh", "أعمالنا | الفايز": "Our Work | ALFAYZ", "العروض | الفايز": "Offers | ALFAYZ"
  };
  var R = [
    [/^سعر (.+) يختلف حسب حجم الشغل ومدته\. أرسل لنا التفاصيل ونرد عليك بعرض سعر واضح بدون التزام\.$/, function (m) { return "The price of " + tr(m[1]) + " depends on the size and length of the work. Send us the details and we'll reply with a clear, no-obligation quote."; }],
    [/^(.+) السعر حسب المطلوب، أرسل لنا التفاصيل ونرد عليك بعرض سعر\.$/, function (m) { return tr(m[1]) + " The price depends on what you need. Send us the details and we'll reply with a quote."; }],
    [/^أوقات العمل: (.+?)\.?$/, function (m) { return "Working hours: " + tr(m[1]) + "."; }],
    [/^عنواننا: (.+?)\.?$/, function (m) { return "Our address: " + tr(m[1]) + "."; }],
    [/^واتساب واتصال: (.+)$/, function (m) { return "WhatsApp & calls: " + m[1].replace(" – البريد: ", " – Email: "); }],
    [/^تقدر تكلمنا على (.+?)(?: أو على (.+?))?\.$/, function (m) { return "You can reach us at " + m[1] + (m[2] ? " or " + m[2] : "") + "."; }],
    [/^أهلاً (.+) 👋 وصل طلبك، وهنتواصل معاك خلال دقائق\. تقدر تكتب أي تفاصيل زيادة هنا\.$/, function (m) { return "Hi " + m[1] + " 👋 We got your request and will contact you within minutes. Feel free to add any details here."; }],
    [/^وصل طلبك ✅ (?:يا (.+)، )?هنتواصل معاك خلال دقائق\.$/, function (m) { return "Request received ✅ " + (m[1] ? m[1] + ", w" : "W") + "e'll contact you within minutes."; }],
    [/^أهلاً (.+) 👋 وصل طلبك للدعم الفني، وبيردون عليك هنا في أقرب وقت\. تقدر تكتب أي تفاصيل زيادة\.$/, function (m) { return "Hi " + m[1] + " 👋 Your request reached our support team, and they'll reply here soon. Feel free to add any details."; }],
    [/^(\d+) عمل$/, function (m) { return m[1] + (m[1] === "1" ? " work" : " works"); }],
    [/^(\S+) ([^:]{2,60}): (.+)$/, function (m) { var a = tr(m[2]), b = tr(m[3]); return a !== m[2] || b !== m[3] ? m[1] + " " + a + ": " + b : m[0]; }],
    [/^(\S+) (.{2,60})$/, function (m) { var a = tr(m[2]); return a !== m[2] && !/[\u0600-\u06FF]/.test(m[1]) ? m[1] + " " + a : m[0]; }],
    [/^فتح في (.+) ↗$/, function (m) { return "Open in " + tr(m[1]) + " ↗"; }],
    [/^🎬 شاهد أعمال (.+)$/, function (m) { return "🎬 See " + tr(m[1]) + " work"; }],
    [/^فتح موقع (.+)$/, function (m) { return "Open " + m[1] + " website"; }],
    [/^تحميل تطبيق (.+)$/, function (m) { return "Download the " + m[1] + " app"; }],
    [/^© ?(\d{4}) الفايز\. جميع الحقوق محفوظة\.$/, function (m) { return "© " + m[1] + " ALFAYZ. All rights reserved."; }]
  ];
  function tr(s) {
    var k = s.trim(); if (!k) return s;
    if (Object.prototype.hasOwnProperty.call(D, k)) return s.replace(k, D[k]);
    for (var i = 0; i < R.length; i++) { var m = k.match(R[i][0]); if (m) return s.replace(k, R[i][1](m)); }
    return s;
  }
  window.ALF_T = function (s) { return L === "en" ? tr(s) : s; };
  // إضافة ترجمات من لوحة الإدارة (الأسماء بالإنجليزي)، وإعادة ترجمة الصفحة
  window.ALF_I18N = { lang: L, add: function (m) {
    if (!m || typeof m !== "object") return; var n = 0;
    Object.keys(m).forEach(function (k) { var v = m[k], kk = String(k).trim(); if (kk && typeof v === "string" && v.trim() && kk !== "__proto__") { D[kk] = v.trim(); n++; } });
    if (n && L === "en" && document.body) { walk(document.body); }
  } };
  var AR = /[\u0600-\u06FF]/, ATTR = ["aria-label", "placeholder", "title", "alt"];
  function walk(root) {
    if (root.nodeType === 3) { if (AR.test(root.nodeValue)) { var v = tr(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; } return; }
    if (root.nodeType !== 1 || root.tagName === "SCRIPT" || root.tagName === "STYLE" || root.tagName === "TEXTAREA") return;
    ATTR.forEach(function (a) { var v = root.getAttribute && root.getAttribute(a); if (v && AR.test(v)) { var t = tr(v); if (t !== v) root.setAttribute(a, t); } });
    if (root.tagName === "OPTION" && AR.test(root.textContent)) { var o = tr(root.textContent); if (o !== root.textContent) root.textContent = o; }
    for (var c = root.firstChild; c; c = c.nextSibling) walk(c);
  }
  function addSwitch() {
    var top = document.querySelector(".top"); if (!top || top.querySelector(".lang-sw")) return;
    var b = document.createElement("button"); b.className = "lang-sw"; b.type = "button";
    b.textContent = L === "en" ? "عربي" : "EN"; b.setAttribute("aria-label", L === "en" ? "التحويل للعربي" : "Switch to English");
    b.addEventListener("click", function () { try { localStorage.setItem("alf_lang", L === "en" ? "ar" : "en"); } catch (e) {} location.reload(); });
    var burger = top.querySelector(".burger"); top.insertBefore(b, burger || null);
  }
  function start() {
    addSwitch(); if (L !== "en") return;
    walk(document.body); document.title = tr(document.title);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === "characterData") walk(m.target);
        else if (m.type === "attributes") walk(m.target);
        else m.addedNodes.forEach(walk);
      });
      var t = tr(document.title); if (t !== document.title) document.title = t;
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
