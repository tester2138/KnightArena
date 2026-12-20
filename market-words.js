// Keep control labels distinct from player names and catalogue proper names.
const marketWords=(()=>{
 const labels={
 en:'Return to city|Try in shop|Saving…|Checking…|Reload to update|Equip set|Remove|Walk to Arven|Complete & equip|Buy & equip|Piece|Set| short|Preview on your character|Cosmetic only|Collection|Back to piece|Try set|Total|Remaining|Cancel|Confirm|WORLD RANKINGS|Peak|All time|Today|This week|Lifetime KP|Battle KP|Vacant throne|My rank|Defeated|Checking receipt|Offer changed|Offer refreshed|Earn KP (Kill Points) in battle',
 es:'Volver a la ciudad|Probar en tienda|Guardando…|Consultando…|Recargar|Equipar conjunto|Quitar|Ir a Arven|Completar y equipar|Comprar y equipar|Pieza|Conjunto| por conseguir|Probar en tu personaje|Solo apariencia|Colección|Ver pieza|Probar conjunto|Total|Saldo|Cancelar|Confirmar|CLASIFICACIÓN MUNDIAL|Cima|Histórico|Hoy|Esta semana|KP totales|KP de combate|Trono vacío|Mi puesto|Derrotado|Verificando recibo|Oferta modificada|Oferta renovada|Gana KP (Kill Points) en combate',
 fr:'Retour en ville|Essayer en boutique|Enregistrement…|Vérification…|Actualiser|Équiper la tenue|Retirer|Aller voir Arven|Compléter et équiper|Acheter et équiper|Pièce|Tenue| manquants|Essayer sur le personnage|Apparence uniquement|Collection|Voir la pièce|Essayer la tenue|Total|Solde|Annuler|Confirmer|CLASSEMENT MONDIAL|Sommet|Général|Aujourd’hui|Semaine|KP cumulés|KP en combat|Trône vacant|Mon rang|Vaincu|Vérification du reçu|Offre modifiée|Offre actualisée|Gagne des KP (Kill Points) au combat',
 pt:'Voltar à cidade|Provar na loja|Salvando…|Verificando…|Recarregar|Equipar conjunto|Remover|Ir até Arven|Completar e equipar|Comprar e equipar|Peça|Conjunto| em falta|Provar no personagem|Apenas visual|Coleção|Voltar à peça|Provar conjunto|Total|Saldo|Cancelar|Confirmar|RANKING MUNDIAL|Topo|Geral|Hoje|Semana|KP acumulados|KP em combate|Trono vazio|Meu lugar|Derrotado|Verificando recibo|Oferta alterada|Oferta atualizada|Ganhe KP (Kill Points) em combate',
 zh:'返回城市|前往商店试穿|保存中…|正在核对…|刷新更新|装备套装|卸下|前往阿尔文|补齐并装备|购买并装备|单件|套装| 缺额|试穿外观|仅改变外观|收藏|返回单件|试穿套装|总计|余额|取消|确认|世界排名|巅峰|总榜|今日|本周|累计 KP|战斗 KP|王位空缺|我的排名|已被击败|正在核对收据|报价已变|报价已更新|参加战斗获取 KP (Kill Points)',
 ru:'Вернуться в город|Примерить в лавке|Сохранение…|Проверка…|Обновить|Надеть комплект|Снять|Идти к Арвену|Собрать и надеть|Купить и надеть|Предмет|Комплект| не хватает|Примерить на персонаже|Только внешний вид|Коллекция|К предмету|Примерить набор|Итого|Остаток|Отмена|Подтвердить|МИРОВОЙ РЕЙТИНГ|Вершина|Всё время|Сегодня|Неделя|Всего KP|Боевые KP|Трон свободен|Моё место|Повержен|Проверка чека|Цена изменилась|Цена обновлена|Зарабатывайте KP (Kill Points) в бою',
 id:'Kembali ke kota|Coba di toko|Menyimpan…|Memeriksa…|Muat ulang|Pakai set|Lepas|Temui Arven|Lengkapi dan pakai|Beli dan pakai|Item|Set| lagi|Coba di karaktermu|Hanya tampilan|Koleksi|Kembali ke item|Coba set|Total|Sisa|Batal|Konfirmasi|PERINGKAT DUNIA|Puncak|Semua waktu|Hari ini|Minggu ini|Total KP|KP pertempuran|Takhta kosong|Posisiku|Kalah|Memeriksa tanda terima|Harga berubah|Harga diperbarui|Raih KP (Kill Points) dalam pertempuran',
 hi:'शहर लौटें|दुकान में आज़माएँ|सहेज रहे हैं…|जाँच जारी…|फिर लोड करें|सेट पहनें|हटाएँ|आर्वेन के पास जाएँ|पूरा करके पहनें|खरीदकर पहनें|वस्तु|सेट| कम हैं|अपने पात्र पर देखें|सिर्फ़ रूप बदलेगा|संग्रह|वस्तु पर लौटें|सेट आज़माएँ|कुल|शेष|रद्द करें|पुष्टि करें|विश्व रैंकिंग|शिखर|अब तक|आज|इस हफ़्ते|कुल KP|युद्ध KP|सिंहासन खाली|मेरी रैंक|पराजित|रसीद की जाँच|कीमत बदली|नई कीमत|युद्ध में KP (Kill Points) कमाएँ',
 bn:'শহরে ফিরুন|দোকানে পরখ করুন|সংরক্ষণ হচ্ছে…|যাচাই চলছে…|আবার লোড করুন|সেট পরুন|খুলুন|আরভেনের কাছে যান|পূর্ণ করে পরুন|কিনে পরুন|জিনিস|সেট| কম|চরিত্রে পরখ করুন|শুধু চেহারা বদলাবে|সংগ্রহ|জিনিসে ফিরুন|সেট পরখ করুন|মোট|বাকি|বাতিল|নিশ্চিত করুন|বিশ্ব র‌্যাঙ্কিং|শীর্ষ|সর্বকাল|আজ|এই সপ্তাহ|মোট KP|যুদ্ধ KP|সিংহাসন খালি|আমার স্থান|পরাজিত|রসিদ যাচাই|দাম বদলেছে|নতুন দাম|যুদ্ধে KP (Kill Points) অর্জন করুন',
 ur:'شہر واپس جائیں|دکان میں آزمائیں|محفوظ ہو رہا ہے…|جانچ جاری…|دوبارہ لوڈ کریں|سیٹ پہنیں|اتاریں|آروین کے پاس جائیں|مکمل کر کے پہنیں|خرید کر پہنیں|شے|سیٹ| درکار|کردار پر آزمائیں|صرف ظاہری تبدیلی|مجموعہ|شے پر واپسی|سیٹ آزمائیں|کل|باقی|منسوخ کریں|تصدیق کریں|عالمی درجہ بندی|عروج|تمام وقت|آج|اس ہفتے|کل KP|جنگ کے KP|تخت خالی ہے|میرا درجہ|شکست|رسید کی جانچ|قیمت بدل گئی|نئی قیمت|جنگ سے KP (Kill Points) حاصل کریں'
 };
 const row=labels[kaLocale]?.split('|')||[];
 return new Map(labels.en.split('|').map((name,i)=>[name,row[i]]))
})();
const outfitNames=[
 'Forge Sentinel|Icebreaker|Keeper of Roots|Lunar Executioner|Sun Ward|Cloudsplitter|Reef Shield|Orbit Guard|Keeper of Ages|Eternal Blade',
 'Ashen Trace|Silent Frost|Thornclaw|Raven Fang|Dawn Twin|Double Flash|Abyss Hunter|Twin Tails|Thief of Seconds|Heir to Night',
 'Red Feather|Polar Scout|Grove Sentinel|Night Hunter|Eye of the Sun|Wind Hunter|Tidewatcher|Star Hunter|Time Hunter|Heir to the Horizon',
 'Ember Keeper|Moonwatcher|Sage of Spring|Seal Master|Dawn Oracle|Stormcaller|Voice of the Deep|Celestial Master|Time Weaver|Sage of Eternity'
].map(v=>v.split('|'));
const arRelics=[
 'سيف فولاذي|سيف الجمر|سيف الصقيع|سيف الشوك|سيف الهلال|سيف الفجر|مطرقة العاصفة|كاسر الأمواج|رمح الأفق|منجل العقرب|الحكم الأخير',
 'خنجران فولاذيان|خنجرا الجمر|خنجرا الصقيع|خنجرا الشوك|خنجرا الهلال|خنجرا الفجر|شرارتان|توأما المرجان|شهابان|لحظة وأبد|الليل والنهار',
 'قوس الميدان|قوس الجمر|قوس الصقيع|قوس الشوك|قوس الهلال|قوس الفجر|قوس الشمال|قوس التيار|قوس النجوم السبعة|قوس الدقائق|قوس النور الأول',
 'عصا الميدان|عصا الجمر|عصا الصقيع|عصا الشوك|عصا الهلال|عصا الفجر|عصا البرق|لؤلؤة الأعماق|عصا الفلك|الساعة الرملية|محور الأبدية'
].map(v=>v.split('|'));
const arHouses='الحارس|موقد الجمر|الصقيع|عهد الزمرد|ختم الليل|عرش الشمس|ميثاق العاصفة|المرجان الأحمر|نسيج النجوم|صدع الزمن|تاج الأزل'.split('|');

const arParts=[
 'درع الميدان|بلا أجنحة|بلا عباءة|بلا تاج|بلا هالة','حارس النحاس|السنونو|الراية الحمراء|شرارة|النار الأولى','ترس الجليد|صقر الثلج|ضباب الشمال|تاج القمر|الشفق القطبي','درع الجذور|روح الغابة|اللبلاب|الغار|النفس العتيق','ستار الليل|الغراب|الغسق|الكسوف|المدار البنفسجي','الإمبراطور|العنقاء|السلالة|نجم النهار|أول الفجر','الرعد|قاطع الشراع|الوابل|إكليل البرق|عين العاصفة','حصن المرجان|المد والجزر|تيار الأعماق|إكليل اللؤلؤ|المد الأحمر','أطلس السماء|درب التبانة|خريطة الليل|نجم القطب|سبعة أضواء','برج الساعة|الأفقان|العصر المنسي|عقربا الساعة|الثانية الأخيرة','درع الأزل|الفجر الأبدي|السلالة الأولى|إكليل الأزل|الشمس الصامتة'
].map(v=>v.split('|'));
const arTitles='مبتدئ|جندي|فارس|فارس مخضرم|طليعة|رقيب|ملازم|نقيب|رائد|عقيد|عميد|لواء|قائد عام|مشير|أسطورة الحصن|حارس النجوم|فاتح السماء|الفارس الأبدي|سيف العرش|الخالد'.split('|');
const arOffices='|الملك|الوزير|قائد الجيش|أمير الأمراء|كبير الحرس|حامل الراية|أمير الفرسان|سيد القلعة|أمير الثغور|فارس الديوان'.split('|');
