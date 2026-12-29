'use strict';
// Arabic interface. The third column of the shared dictionary.
const arabic={
  town:'ثول، المملكة العربية السعودية',subtitle:'الحرم الأكاديمي',explore:'استكشف الحرم الجامعي',
  jump:'انتقل إلى',all:'جميع المواقع (38)',project:'جولة مستقلة ثلاثية الأبعاد من إعداد إيفان إيلين',
  guide:'طريقة الاستكشاف',settings:'الإعدادات',menu:'القائمة',about:'عن النموذج',places:'استكشف الحرم الجامعي',map:'خريطة الحرم',
  place:'اختر وجهة',back:'رجوع',home:'الشاشة الرئيسية',retry:'حاول مرة أخرى',
  locale:'اللغة',sound:'الصوت مفعّل',muted:'الصوت مغلق',
  toEvening:'إضاءة المساء',toDay:'ضوء النهار',day:'النهار',night:'المساء',
  walkmode:'اهبط وامشِ',flymode:'حلّق',walking:'مشيًا',flying:'تحليق حر',
  jumpUp:'قفز',rise:'إلى الأعلى',down:'إلى الأسفل',show:'إظهار عناصر التحكم',photo:'إخفاء عناصر التحكم',
  waiting:'جارٍ تحميل الجزء التالي…',
  water:'واجهة المكتبة البحرية',reading:'قاعة القراءة',park:'الحدائق',diner:'KAUST Diner',stage:'المسرح',plant:'البيت الزجاجي',lecture:'قاعة المحاضرات',roof:'منظر جوي',
  prepare:'جارٍ التجهيز',loadScene:'جارٍ تحميل الحرم الجامعي',arrive:'جارٍ فتح المشهد',
  gameHint:'استخدم WASD للحركة واسحب للنظر حولك. انقر على المشهد للتحكم بالنظر بالفأرة.',
  touchHint:'حرّك العصا اليسرى للمشي، واسحب بإبهامك الأيمن للنظر حولك.',
  hintFly:'يمكنك التحليق عبر الجدران والزجاج. المسافة للصعود، وQ للنزول، وF للهبوط أو الإقلاع.',
  hintLift:'اضغط E لاستدعاء المصعد. ادخل المقصورة واضغط E مرة أخرى لاختيار الطابق.',
  intro:'WASD للحركة · F للتحليق أو المشي · Esc للقائمة',
  touchIntro:'تحرّك بالعصا. المس الطائرة للتحليق.',
  touchFly:'حلّق عبر الزجاج والجدران. المس رمز الشخص للهبوط.',
  lift:'أقرب مصعد',use:'تفاعل',level:'اختر الطابق',
  here:'أنت هنا',pin:'ضع علامة',pinned:'علامة على الخريطة',remove:'إزالة العلامة',startHere:'ابدأ من هنا',travel:'انتقل إلى هنا',recenter:'توسيط',
  everything:'الكل',indoors:'مشيًا',outdoors:'تحليق',lifts:'المصاعد',
  find:'ابحث عن مكان أو رقم غرفة',
  noMatch:'لا توجد نتائج. جرّب رقم مبنى أو غرفة.',
  finding:'جارٍ البحث في الغرف…',notAvailable:'دليل الغرف غير متاح. أعد فتح الخريطة للمحاولة مرة أخرى.',
  room:'غرفة',building:'مبنى',floor:'طابق',campus:'الحرم',
  settingsTitle:'جولتك',detail:'الرسومات',quality:['خفيفة','متوازنة','عالية'],
  adaptive:'دقة تلقائية',steady:'كاميرا ثابتة',sensitivity:'حساسية النظر',
  fullscreen:'ملء الشاشة',shrink:'إنهاء ملء الشاشة',audio:'أصوات المكان',
  paused:'استكشف KAUST',resume:'متابعة',reset:'العودة إلى المكتبة',
  route:'الطريق إلى KAUST Diner',close:'إغلاق',
  mapsStart:'اختر مكانًا لبدء الجولة. تعرض الخريطة مخطط كل طابق.',
  buildingStart:'ابدأ بالقرب من هنا',
  mapsHint:'اختر مكانًا للانتقال إليه، أو انقر على الخريطة لوضع علامة.',
  direct:'المسافة المباشرة',walkPath:'مسار المشي',m:'م',mb:'م.ب',
  secure:'افتح الجولة عبر HTTPS أو على localhost. يشغّل ملف التشغيل معاينة محلية على هذا الجهاز.',
  upgrade:'لا يدعم هذا المتصفح ميزة مطلوبة. جرّب إصدارًا حديثًا من Chrome أو Edge أو Firefox أو Safari.',
  gpu:'تقنية WebGL 2 غير متاحة. تحقق من تسريع العتاد أو جرّب متصفحًا محدّثًا.',
  engine:'تعذّر تشغيل المشهد ثلاثي الأبعاد. تحقق من الاتصال وأعد تحميل الصفحة.',
  arrival:'تعذّر تحميل المكتبة. أعد تحميل الصفحة لبدء الجولة من جديد.',
  network:'تعذّر تحميل جزء من الحرم الجامعي. تحقق من الاتصال وحاول مرة أخرى. موقعك محفوظ في هذه الصفحة.',
  error:'توقفت الجولة',reload:'إعادة التحميل',disabled:'غير متاح هنا',
  mobileHelp:'تحرّك بالعصا واسحب للنظر حولك. ادفع العصا خارج الحلقة للإسراع. الأبواب العادية مفتوحة دائمًا.',
  mobileFly:'المس الطائرة للتحليق عبر الجدران والزجاج. استخدم الأسهم لتغيير الارتفاع. المس رمز الشخص للهبوط على الطابق الذي تحتك.',
  liftHelp:'أثناء المشي، وجّه النظر إلى المصعد واضغط زر الاستدعاء. ادخل واختر الطابق. ينزل بك مصعد الجناح الزجاجي إلى KAUST Diner.',
  dataTitle:'عن هذا النموذج',
  data:'استكشف الحرم الأكاديمي لجامعة الملك عبدالله للعلوم والتقنية في ثول. أعدّ إيفان إيلين هذا النموذج المستقل اعتمادًا على مخططات وصور وخرائط متاحة للعموم.',
  disclaimer:'توزيع الغرف والأثاث في النموذج تقريبي. للسفر أو الدخول أو الإرشادات في الموقع، استخدم المعلومات الرسمية لجامعة KAUST.',
  notes:'ملاحظات المشروع',licenses:'التراخيص',graphicsHelp:'تزيد الإعدادات الأعلى وضوح الانعكاسات والتفاصيل البعيدة. تساعد الدقة التلقائية على سلاسة الحركة.',
  ifOffline:'عاد الاتصال',jumpBtn:'قفز',descend:'نزول',crouch:'انحناء',mouse:'انقر للنظر حولك · Esc لتحرير المؤشر',
  drag:'اسحب للنظر حولك',view:'افتح المكان',pinNeeded:'ابدأ الجولة لوضع علامة',
  sizes:'نموذج الحرم',landmark:'على الواجهة البحرية',change:'تغيير',stats:'الأداء',hintQ:'Q أو Ctrl',found:'وصلت'
};
for(const k in arabic)dict[k][2]=arabic[k];
['الحركة','الجري أو التحليق أسرع','استدعاء المصعد أو اختيار الطابق','القفز أو الصعود أثناء التحليق','النزول أثناء التحليق','التحليق عبر الجدران أو الهبوط والمشي',
 'الانحناء في الأماكن الضيقة','الخريطة والأماكن والغرف','أقرب مصعد أو لوحة المقصورة','الطريق إلى KAUST Diner','إخفاء عناصر التحكم أو إظهارها','التبديل بين النهار والمساء','تحرير المؤشر أو فتح القائمة'
].forEach((s,i)=>keysHelp[i][3]=s);
const arabicPlaces={
  start:['مدخل المكتبة','B12 · الساحة الرئيسية'],reading:['قاعة القراءة','B12 · مكتبة الجامعة'],water:['واجهة المكتبة البحرية','الممشى الغربي'],
  panorama:['فوق الخليج','منظر شامل للحرم'],librarylift:['مصعد المكتبة','B12 · L2 · الساحة الرئيسية'],dinerlift:['مصعد KAUST Diner','B13 · L2 · الجناح الزجاجي'],
  lowercourt:['فناء المكتبة','B12 · L0 · المدخل السفلي'],pavilion:['الجناح الزجاجي','B13 · KAUST Diner'],museum:['متحف العلوم','B19 · القاعة الرئيسية'],
  stage:['المسرح الرئيسي','B20 · قاعة المسرح'],plant:['البيت الزجاجي','B06 · علوم النبات'],atrium:['البهو الشمالي','B04 · الجزري'],
  labs2:['مختبر أبحاث','B04 · الجزري'],mosque:['مسجد الحرم الجامعي','B15 · قاعة الصلاة'],admin:['الإدارة','B16 · المبنى الرئيسي'],
  entry:['الدرج الكبير','المدخل الشرقي'],pools:['الحدائق المائية','الممشى الشمالي'],diner:['KAUST Diner','B13 · قاعة الطعام'],
  desk:['مركز الطلاب','B18 · الاستقبال'],khwarizmi:['الخوارزمي','B01 · مبنى أكاديمي'],offices:['مكاتب الباحثين','B02 · ابن الهيثم'],
  lecture:['قاعة المحاضرات','B03 · ابن سينا'],mecha:['الروبوتات','B05 · الكندي'],class2:['قاعة دراسية','B09 · مبنى العلوم الهندسية'],
  bayn:['المختبر الشمالي الكبير','B07N · قاعة أبحاث'],it:['تقنية المعلومات','B14 · تقنية المعلومات'],books:['رفوف المكتبة','B12 · مكتبة الجامعة'],
  terrace:['شرفة السطح','B13 · فوق KAUST Diner'],park:['حدائق الواجهة البحرية','نخيل الساحل'],nlab:['الألواح الشمسية','الأسطح الشمالية'],
  bridge:['جسر المشاة','منظر من الشرق'],roof:['الحرم الأكاديمي','منظر جوي'],bays:['المختبر الجنوبي الكبير','B07S · قاعة أبحاث'],
  supportwork:['الورشة','B17 · خدمات الحرم'],vehicle:['المواقف الشمالية','B21N · الطابق الأرضي'],pgd:['المواقف الجنوبية','B21S · الطابق الثاني'],
  librarylow:['مصعد المكتبة','B12 · L0 · المدخل السفلي'],dinerlow:['مصعد KAUST Diner','B13 · L0 · قاعة الطعام']
};
// Names that arrive from the game, keyed by their English form.
const arabicNames={
  'Library entrance':'مدخل المكتبة','Academic campus':'الحرم الأكاديمي','West promenade':'الممشى الغربي','North walk':'الممشى الشمالي','South walk':'الممشى الجنوبي',
  'Grand staircase':'الدرج الكبير','East entrance':'المدخل الشرقي','Central plaza':'الساحة المركزية','Open':'افتح','Close':'أغلق','Choose a floor':'اختر الطابق',
  'Open doors':'افتح الأبواب','Open lift':'افتح المصعد','Call lift':'استدعِ المصعد','Lower exit':'المخرج السفلي','Main entrance':'المدخل الرئيسي','To the plaza':'إلى الساحة',
  'Lower entrance':'المدخل السفلي','Plaza and reading hall':'الساحة وقاعة القراءة','Upper library':'الطابق العلوي للمكتبة','Glass pavilion':'الجناح الزجاجي',
  'Exit opposite':'المخرج من الجهة المقابلة','Ground level':'الطابق الأرضي','Plaza':'الساحة','Top floor':'الطابق العلوي',
  'Follow the gold line on your map':'اتبع الخط الذهبي على الخريطة','Step inside and select your floor':'ادخل واختر الطابق','Step farther into the lift':'ادخل أكثر إلى المصعد',
  'Doors reopening. Move clear of the doorway.':'تُفتح الأبواب من جديد. ابتعد عن المدخل.','Land on a floor to find a lift':'اهبط على أحد الطوابق للعثور على مصعد',
  'Edge of the academic campus':'حدود الحرم الأكاديمي','Move a little to find space to land':'تحرّك قليلًا لتجد مكانًا للهبوط','Flying above water':'تحليق فوق الماء',
  'You have arrived':'وصلت إلى وجهتك','Route to KAUST Diner':'الطريق إلى KAUST Diner','Direction to KAUST Diner shown as a straight line':'يظهر الاتجاه إلى KAUST Diner كخط مستقيم',
  'Approach KAUST Diner on L2 or L0':'يمكن الوصول إلى KAUST Diner من L2 أو L0','KAUST Diner pavilion · Take the lift to L0':'جناح KAUST Diner · خذ المصعد إلى L0',
  'Al-Khawarizmi':'الخوارزمي','Ibn Al-Haytham':'ابن الهيثم','Ibn Sina':'ابن سينا','Al-Jazri':'الجزري','Al-Kindi':'الكندي','Greenhouse':'البيت الزجاجي',
  'High Bay Laboratory · North':'المختبر الكبير · الشمالي','High Bay Laboratory · South':'المختبر الكبير · الجنوبي','Engineering Science Hall':'مبنى العلوم الهندسية',
  'University Library':'مكتبة الجامعة','Campus Diner':'KAUST Diner','Information Technology':'تقنية المعلومات','Campus Mosque':'مسجد الحرم الجامعي','Administration':'الإدارة',
  'Student Center':'مركز الطلاب','Museum and Conference Center':'المتحف ومركز المؤتمرات','Auditorium':'قاعة المسرح','North Central Garage':'المواقف الشمالية',
  'South Central Garage':'المواقف الجنوبية','Campus Support Services':'خدمات الحرم الجامعي'
};
function arabicName(s){
  const e=english(s);
  return arabicNames[e]||e.replace(/^Go to /,'إلى الطابق ').replace(/^Floor /,'الطابق ').replace(/^Lift /,'المصعد ').replace(/^Open /,'افتح ').replace(/^Close /,'أغلق ').replace('cabinet','الخزانة').replace('recess','التجويف').replace('window','النافذة');
}
// Code, name, label of the button and column of the dictionary, in menu order.
const LANGUAGES=[['en','English','EN',0],['ar','العربية','ع',2],['ru','Русский','RU',1]];
