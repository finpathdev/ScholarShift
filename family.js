'use strict';

// Enumerate endpoints, without assigning odds to any renewal outcome.
function familyCases(list,growth,choices,calc){
  const rows=list.map((o,i)=>{
    const full=calc(o,growth).total, lost=calc(o,growth,true).total;
    const variable=o.years>1 && o.scholarship>0 && lost>full;
    return {school:o.school,full,lost,variable,mode:variable?choices[i]||'ask':'keep',gap:0};
  });
  let cases=[[]];
  for(const row of rows){
    const costs=row.mode==='ask'?[row.full,row.lost]:[row.mode==='lose'?row.lost:row.full];
    cases=cases.flatMap(c=>costs.map(cost=>c.concat(cost)));
    row.low=costs[0];row.high=costs.at(-1);
  }
  for(const costs of cases){
    const best=Math.min(...costs);
    rows.forEach((r,i)=>{r.gap=Math.max(r.gap,costs[i]-best);});
  }
  const min=Math.min(...rows.map(r=>r.gap));
  const ask=rows.filter(r=>r.mode==='ask').sort((a,b)=>(b.high-b.low)-(a.high-a.low))[0];
  return {rows,count:cases.length,min,winners:rows.filter(r=>r.gap===min),ask};
}
const familyWords={
 en:[
 'Family comparison','Which choice holds up if aid changes?',
 'We check every combination of scholarships lasting as entered or ending after year one. These are possible outcomes, not predictions.',
 'Includes sample offers','Your offers','Annual tuition growth','Four-year cost','Renewal','Unsure','Lasts as entered','Ends after year one',
 'Smallest worst-case gap','In each scenario we compare each school with the cheapest one. The gap below is the most extra you could pay in any of these scenarios.',
 'Scenarios checked','Largest possible gap','Ask first','Could you confirm how many years my scholarship lasts and what GPA and course load I need to keep it?',
 'Four-year cost at stake','Copy family summary','Copied','Close','Reset choices','One offer only. Add another in Compare to see the gap.',
 'Try two new offers','Use current comparison','College','Annual cost after grants, before scholarship','Annual scholarship','Years offered (1–4)','Enter whole dollars from 0 to 999,999 and a duration of 1 to 4 years.',
 'This quick example uses flat costs. Edits stay here and do not replace your offers.','Check the terms in your award letter. These settings affect only this view.','No uncertain renewals left.','Copy the text below','Your choices here replace the scholarship loss setting in Compare.','Cost after grants and scholarships, before loans.'],
 es:[
 'Comparación familiar','¿Qué opción resiste mejor los cambios en la ayuda?',
 'Probamos todas las combinaciones en las que cada beca dura el plazo indicado o termina después del primer año. Son posibilidades, no predicciones.',
 'Incluye ejemplos','Tus ofertas','Aumento anual de la matrícula','Costo de cuatro años','Renovación','Por confirmar','Dura el plazo indicado','Termina tras el primer año',
 'Menor diferencia en el peor caso','En cada escenario comparamos cada universidad con la más barata. La diferencia indica lo máximo que podrías pagar de más en esos escenarios.',
 'Escenarios evaluados','Diferencia máxima','Pregunta primero','¿Cuántos años dura mi beca y qué promedio y carga académica necesito para conservarla?',
 'Costo en juego en cuatro años','Copiar resumen familiar','Copiado','Cerrar','Restablecer opciones','Solo hay una oferta. Agrega otra en Compare para ver la diferencia.',
 'Probar dos ofertas nuevas','Usar la comparación actual','Universidad','Costo anual después de subvenciones y antes de la beca','Beca anual','Años de beca (1–4)','Ingresa dólares enteros de 0 a 999,999 y un plazo de 1 a 4 años.',
 'Este ejemplo usa costos fijos. Los cambios no reemplazan tus ofertas.','Revisa las condiciones de tu carta. Estos ajustes solo afectan esta vista.','No quedan renovaciones por confirmar.','Copia el texto de abajo','Estas opciones sustituyen el ajuste de pérdida de beca de Compare.','Costo después de subvenciones y becas, antes de préstamos.'],
 te:[
 'కుటుంబంతో పోల్చండి','స్కాలర్‌షిప్ మారితే ఏ కాలేజీకి తక్కువ అదనపు ఖర్చు అవుతుంది?',
 'ప్రతి స్కాలర్‌షిప్ ఇచ్చిన గడువు వరకు కొనసాగినా, మొదటి ఏడాదితో ముగిసినా వచ్చే అన్ని కలయికలను పరిశీలిస్తాం. ఇవి అంచనాలు మాత్రమే.',
 'నమూనా ఆఫర్లు ఉన్నాయి','మీ ఆఫర్లు','ఏటా ట్యూషన్ ఫీజు పెరుగుదల','నాలుగేళ్ల ఖర్చు','స్కాలర్‌షిప్ పునరుద్ధరణ','ఇంకా తెలియదు','ఇచ్చిన గడువు వరకు ఉంటుంది','మొదటి ఏడాదితో ముగుస్తుంది',
 'గరిష్ఠ అదనపు ఖర్చు అతి తక్కువగా ఉన్న ఎంపిక','ప్రతి పరిస్థితిలో ప్రతి కాలేజీని అత్యంత చవకైన కాలేజీతో పోలుస్తాం. అన్ని పరిస్థితుల్లో మీరు అదనంగా చెల్లించాల్సి వచ్చే అత్యధిక మొత్తమే ఈ తేడా.',
 'పరిశీలించిన పరిస్థితులు','గరిష్ఠ అదనపు ఖర్చు','ముందుగా అడగండి','నా స్కాలర్‌షిప్ ఎన్ని సంవత్సరాలు ఉంటుంది? దాన్ని కొనసాగించడానికి ఎంత జీపీఏ, ఎన్ని క్రెడిట్లు అవసరం?',
 'నాలుగేళ్ల ఖర్చులో తేడా','సారాంశాన్ని కాపీ చేయండి','కాపీ అయింది','మూసివేయండి','ఎంపికలను రీసెట్ చేయండి','ఒకే ఆఫర్ ఉంది. తేడా చూడటానికి Compare లో మరో ఆఫర్ చేర్చండి.',
 'రెండు కొత్త ఆఫర్లను పోల్చండి','ప్రస్తుత ఆఫర్లను వాడండి','కాలేజీ','గ్రాంట్లు తీసివేసిన తర్వాత, స్కాలర్‌షిప్ తీసివేయక ముందు ఏడాది ఖర్చు','ఏడాది స్కాలర్‌షిప్','గడువు (1–4 సంవత్సరాలు)','0 నుంచి 999,999 వరకు పూర్తి డాలర్లు, 1 నుంచి 4 వరకు సంవత్సరాలు నమోదు చేయండి.',
 'ఇక్కడ ఖర్చులు ఏటా ఒకేలా ఉంటాయి. మీ అసలు ఆఫర్లు మారవు.','ఆఫర్ లేఖలోని షరతులు చూడండి. ఇక్కడి మార్పులు ఈ పోలికకు మాత్రమే వర్తిస్తాయి.','ఇక నిర్ధారించాల్సిన పునరుద్ధరణలు లేవు.','కింది సమాచారాన్ని కాపీ చేయండి','ఇక్కడ మీ ఎంపికలు Compare లోని స్కాలర్‌షిప్ కోల్పోయే సెట్టింగ్ స్థానంలో వర్తిస్తాయి.','గ్రాంట్లు, స్కాలర్‌షిప్‌లు తీసివేసిన తర్వాత, రుణాలు తీసుకోక ముందు ఖర్చు.'],
 'hi':[
 "परिवार के साथ तुलना",
 "छात्रवृत्ति बदले तो किस विकल्प में सबसे कम अतिरिक्त खर्च होगा?",
 "हम हर छात्रवृत्ति के दो नतीजों के सभी मेल देखते हैं। वह तय समय तक जारी रहती है या पहले साल के बाद बंद हो जाती है। ये संभावनाएँ हैं, भविष्यवाणियाँ नहीं।",
 "नमूना प्रस्ताव शामिल हैं",
 "आपके प्रस्ताव",
 "सालाना ट्यूशन फ़ीस में बढ़ोतरी",
 "चार साल का खर्च",
 "नवीनीकरण",
 "अभी तय नहीं",
 "तय अवधि तक जारी",
 "पहले साल के बाद बंद",
 "सबसे कम अधिकतम अंतर",
 "हर स्थिति में हम हर कॉलेज की तुलना सबसे सस्ते कॉलेज से करते हैं। सबसे बड़ा अंतर बताता है कि आपको ज़्यादा से ज़्यादा कितना अतिरिक्त भुगतान करना पड़ सकता है।",
 "जाँची गई स्थितियाँ",
 "सबसे बड़ा अंतर",
 "पहले यहाँ पूछें",
 "मेरी छात्रवृत्ति कितने साल चलेगी? इसे बनाए रखने के लिए कितना GPA और कितने क्रेडिट चाहिए?",
 "चार साल के खर्च में अंतर",
 "परिवार के लिए सारांश कॉपी करें",
 "कॉपी हो गया",
 "बंद करें",
 "विकल्प रीसेट करें",
 "सिर्फ़ एक प्रस्ताव है। अंतर देखने के लिए Compare में दूसरा जोड़ें।",
 "दो नए प्रस्ताव आज़माएँ",
 "मौजूदा तुलना देखें",
 "कॉलेज",
 "अनुदान घटाने के बाद, छात्रवृत्ति से पहले का सालाना खर्च",
 "सालाना छात्रवृत्ति",
 "अवधि (1–4 साल)",
 "0 से 999,999 तक पूरे डॉलर और 1 से 4 तक साल भरें।",
 "इस उदाहरण में खर्च स्थिर है। यहाँ के बदलावों से आपके प्रस्ताव नहीं बदलेंगे।",
 "अपने पत्र में शर्तें जाँचें। ये विकल्प सिर्फ़ इसी तुलना पर लागू हैं।",
 "सभी नवीनीकरण तय हैं।",
 "नीचे का पाठ कॉपी करें",
 "यहाँ के विकल्प Compare की छात्रवृत्ति खोने वाली सेटिंग की जगह लागू होंगे।",
 "अनुदान और छात्रवृत्ति घटाने के बाद, ऋण लेने से पहले का खर्च।"
],
 'zh-Hans':[
 "家庭费用对比",
 "如果奖学金有变，哪种选择的额外费用最少？",
 "我们列出每项奖学金按原定年限发放或在第一年后停止的所有组合。这些只是可能的情况，并非预测。",
 "含示例方案",
 "你的方案",
 "学费年涨幅",
 "四年总费用",
 "奖学金续发",
 "尚未确定",
 "按原定年限发放",
 "第一年后停止",
 "最大差额最小的学校",
 "在每种情况下，我们都将各校费用与当时最便宜的学校进行比较。最大差额表示在这些情况下你最多可能多付多少钱。",
 "已比较的情形数",
 "最大差额",
 "优先咨询",
 "请问我的奖学金可以领取几年？续领需要达到多少平均绩点（GPA）和修读多少学分？",
 "四年费用可能相差",
 "复制家庭摘要",
 "已复制",
 "关闭",
 "重置选项",
 "目前只有一个方案。请在 Compare 中添加另一个方案以查看差额。",
 "试算两个新方案",
 "使用当前对比",
 "学校",
 "扣除助学金后、扣除奖学金前的年度费用",
 "每年奖学金",
 "发放年限（1–4 年）",
 "请输入 0 至 999,999 之间的整数美元金额，年限为 1 至 4 年。",
 "此示例假设每年费用不变。这里的修改不会覆盖原有方案。",
 "请核对资助通知书中的条款。这里的设置仅适用于本次对比。",
 "所有续发情况均已确定。",
 "请复制下方文字",
 "此处的选择将取代 Compare 中的奖学金停发设置。",
 "扣除助学金和奖学金后、贷款前的费用。"
],
 'ar':[
 "مقارنة للعائلة",
 "أي خيار يقلّل التكلفة الإضافية إذا تغيّرت المنح؟",
 "ندرس كل الاحتمالات لاستمرار كل منحة طوال المدة المحددة أو توقفها بعد السنة الأولى. هذه احتمالات وليست توقعات.",
 "تشمل عروضًا تجريبية",
 "عروضك",
 "الزيادة السنوية في الرسوم الدراسية",
 "تكلفة أربع سنوات",
 "تجديد المنحة",
 "غير مؤكد",
 "تستمر للمدة المحددة",
 "تنتهي بعد السنة الأولى",
 "أقل فارق في أسوأ الحالات",
 "نقارن كل جامعة بأقل جامعة تكلفة في كل حالة. أكبر فارق هو أقصى مبلغ إضافي قد تدفعه في هذه الحالات.",
 "عدد الحالات المدروسة",
 "أكبر فارق محتمل",
 "اسأل هذه الجامعة أولًا",
 "كم سنة تستمر منحتي؟ وما المعدل التراكمي وعدد الساعات المعتمدة المطلوبان للاحتفاظ بها؟",
 "الفرق المحتمل في تكلفة أربع سنوات",
 "نسخ ملخص العائلة",
 "تم النسخ",
 "إغلاق",
 "إعادة ضبط الخيارات",
 "يوجد عرض واحد فقط. أضف عرضًا آخر في Compare لمعرفة الفارق.",
 "جرّب عرضين جديدين",
 "استخدم المقارنة الحالية",
 "الجامعة",
 "التكلفة السنوية بعد المساعدات وقبل المنحة الدراسية",
 "المنحة السنوية",
 "عدد السنوات (1–4)",
 "أدخل مبلغًا صحيحًا بالدولار من 0 إلى 999,999 ومدة من سنة إلى 4 سنوات.",
 "يفترض هذا المثال ثبات التكاليف. لن تغيّر التعديلات عروضك الأصلية.",
 "راجع شروط خطاب المنحة. تنطبق هذه الإعدادات على هذه المقارنة فقط.",
 "لا توجد حالات تجديد غير مؤكدة.",
 "انسخ النص أدناه",
 "تحل اختياراتك هنا محل إعداد فقدان المنحة في Compare.",
 "التكلفة بعد خصم المساعدات والمنح وقبل القروض."
],
 'vi':[
 "So sánh cùng gia đình",
 "Nếu học bổng thay đổi, lựa chọn nào ít tốn thêm nhất?",
 "Chúng tôi xét mọi tổ hợp khi từng học bổng được duy trì đúng thời hạn hoặc dừng sau năm đầu. Đây là các tình huống giả định, không phải dự báo.",
 "Có ví dụ minh họa",
 "Các đề nghị của bạn",
 "Mức tăng học phí hằng năm",
 "Chi phí bốn năm",
 "Gia hạn học bổng",
 "Chưa rõ",
 "Đủ thời hạn đã nhập",
 "Dừng sau năm đầu",
 "Chênh lệch thấp nhất trong trường hợp xấu nhất",
 "Trong từng tình huống, chúng tôi so sánh mỗi trường với trường có chi phí thấp nhất. Chênh lệch lớn nhất là số tiền bạn có thể phải trả thêm nhiều nhất.",
 "Số tình huống đã xét",
 "Chênh lệch lớn nhất",
 "Nên hỏi trước",
 "Học bổng của tôi kéo dài bao nhiêu năm? Tôi cần duy trì điểm trung bình và số tín chỉ bao nhiêu để giữ học bổng?",
 "Chênh lệch chi phí trong bốn năm",
 "Sao chép tóm tắt cho gia đình",
 "Đã sao chép",
 "Đóng",
 "Đặt lại lựa chọn",
 "Chỉ có một đề nghị. Hãy thêm một đề nghị nữa trong Compare để xem chênh lệch.",
 "Thử hai đề nghị mới",
 "Dùng bảng so sánh hiện tại",
 "Trường",
 "Chi phí hằng năm sau trợ cấp, trước học bổng",
 "Học bổng hằng năm",
 "Số năm cấp (1–4)",
 "Nhập số đô la nguyên từ 0 đến 999,999 và thời hạn từ 1 đến 4 năm.",
 "Ví dụ này giữ chi phí cố định. Thay đổi ở đây không thay thế đề nghị của bạn.",
 "Kiểm tra điều kiện trong thư hỗ trợ. Các lựa chọn chỉ áp dụng tại đây.",
 "Đã xác định mọi trường hợp gia hạn.",
 "Sao chép nội dung bên dưới",
 "Lựa chọn tại đây thay thế thiết lập mất học bổng trong Compare.",
 "Chi phí sau trợ cấp và học bổng, trước khi vay."
],
 'fr':[
 "Comparaison en famille",
 "Si les bourses changent, quel choix limite le surcoût ?",
 "Nous testons toutes les combinaisons possibles pour chaque bourse, maintenue pendant la durée indiquée ou interrompue après la première année. Ce sont des hypothèses, pas des prévisions.",
 "Exemples inclus",
 "Vos offres",
 "Hausse annuelle des frais de scolarité",
 "Coût sur quatre ans",
 "Renouvellement",
 "À confirmer",
 "Durée indiquée",
 "Arrêt après un an",
 "Plus faible écart dans le pire des cas",
 "Dans chaque scénario, nous comparons chaque établissement au moins cher. L’écart maximal correspond au supplément le plus élevé que vous pourriez payer dans ces scénarios.",
 "Scénarios étudiés",
 "Écart maximal",
 "À contacter en priorité",
 "Pendant combien d’années ma bourse est-elle versée ? Quelle moyenne et combien de crédits dois-je maintenir pour la conserver ?",
 "Différence de coût sur quatre ans",
 "Copier le résumé familial",
 "Copié",
 "Fermer",
 "Réinitialiser les choix",
 "Une seule offre. Ajoutez-en une autre dans Compare pour voir l’écart.",
 "Essayer deux nouvelles offres",
 "Utiliser la comparaison actuelle",
 "Établissement",
 "Coût annuel après les aides, avant la bourse",
 "Bourse annuelle",
 "Durée en années (1–4)",
 "Saisissez un montant entier de 0 à 999 999 dollars et une durée de 1 à 4 ans.",
 "Cet exemple suppose des coûts fixes. Vos offres initiales restent inchangées.",
 "Vérifiez les conditions de votre lettre d’attribution. Ces choix ne concernent que cette vue.",
 "Tous les renouvellements sont précisés.",
 "Copiez le texte ci-dessous",
 "Ces choix remplacent le réglage de perte de bourse dans Compare.",
 "Coût après aides et bourses, avant emprunt."
],
 'pt':[
 "Comparação em família",
 "Se as bolsas mudarem, qual opção limita o custo extra?",
 "Verificamos todas as combinações em que cada bolsa dura o período informado ou termina após o primeiro ano. São possibilidades, não previsões.",
 "Inclui exemplos",
 "Suas ofertas",
 "Aumento anual das mensalidades",
 "Custo em quatro anos",
 "Renovação",
 "A confirmar",
 "Dura o período informado",
 "Termina após o primeiro ano",
 "Menor diferença no pior cenário",
 "Em cada cenário, comparamos cada faculdade com a mais barata. A diferença máxima mostra quanto você pode pagar a mais no pior desses cenários.",
 "Cenários avaliados",
 "Diferença máxima",
 "Pergunte primeiro",
 "Quantos anos dura minha bolsa? Qual média e quantos créditos preciso manter para continuar recebendo a bolsa?",
 "Diferença de custo em quatro anos",
 "Copiar resumo para a família",
 "Copiado",
 "Fechar",
 "Redefinir opções",
 "Só há uma oferta. Adicione outra em Compare para ver a diferença.",
 "Testar duas novas ofertas",
 "Usar a comparação atual",
 "Faculdade",
 "Custo anual após auxílios e antes da bolsa",
 "Bolsa anual",
 "Duração em anos (1–4)",
 "Informe um valor inteiro de 0 a 999.999 dólares e uma duração de 1 a 4 anos.",
 "Este exemplo usa custos fixos. As alterações não substituem suas ofertas.",
 "Confira as condições na carta de concessão. Estas opções só afetam esta comparação.",
 "Não há renovações a confirmar.",
 "Copie o texto abaixo",
 "Estas opções substituem a configuração de perda de bolsa em Compare.",
 "Custo após auxílios e bolsas, antes de empréstimos."
],
 'ko':[
 "가족과 함께 비교하기",
 "장학금이 달라져도 추가 비용이 가장 적은 선택은 무엇일까요?",
 "각 장학금이 입력한 기간 동안 유지되거나 첫해가 끝난 뒤 중단되는 모든 조합을 살펴봅니다. 실제 결과를 예측하는 것은 아닙니다.",
 "예시 포함",
 "내 제안서",
 "연간 등록금 인상률",
 "4년간 비용",
 "장학금 갱신",
 "미확정",
 "입력한 기간 동안 유지",
 "첫해 이후 중단",
 "최악의 경우에도 비용 차이가 가장 작은 학교",
 "각 상황에서 학교별 비용을 가장 저렴한 학교와 비교합니다. 최대 차액은 이 상황들에서 가장 많이 추가로 낼 수 있는 금액입니다.",
 "검토한 경우의 수",
 "최대 차액",
 "먼저 문의할 학교",
 "장학금은 몇 년간 지급되나요? 장학금을 유지하려면 평균 평점과 수강 학점이 각각 얼마나 되어야 하나요?",
 "4년간 발생할 수 있는 비용 차이",
 "가족용 요약 복사",
 "복사됨",
 "닫기",
 "선택 초기화",
 "제안서가 하나뿐입니다. Compare에서 하나 더 추가하면 차액을 볼 수 있습니다.",
 "새 제안서 두 개 비교",
 "기존 비교 사용",
 "대학",
 "지원금을 빼고 장학금을 빼기 전의 연간 비용",
 "연간 장학금",
 "지급 기간(1~4년)",
 "금액은 0~999,999달러 사이의 정수로, 기간은 1~4년으로 입력하세요.",
 "비용이 일정하다고 가정한 예시입니다. 여기서 변경해도 기존 제안서는 그대로 유지됩니다.",
 "지원 안내문에서 조건을 확인하세요. 여기서 선택한 사항은 이 화면에만 적용됩니다.",
 "확인할 갱신 조건이 없습니다.",
 "아래 내용을 복사하세요",
 "이 화면에서 선택한 조건이 Compare의 장학금 중단 설정 대신 적용됩니다.",
 "지원금과 장학금을 뺀 후 대출을 받기 전의 비용입니다."
]
};
if(typeof module!=='undefined')module.exports={familyCases,familyWords};
else {
 const dlg=$('familyView'),lang=$('familyLang'),body=$('familyBody');
 let quick=false,choices=[],draft=[[29000,12000,4],[22000,2000,4]],summary='';
 const make=(parent,tag,content,cls)=>{
   const el=document.createElement(tag);
   if(content!==undefined)el.textContent=content;
   if(cls)el.className=cls;
   parent.append(el);return el;
 };
 try{const pref=localStorage.getItem('scholarshift:familyLanguage');if(Object.hasOwn(familyWords,pref))lang.value=pref;}catch{}
 function draw(){
   const t=familyWords[lang.value];
   dlg.lang=lang.value;
   dlg.dir=lang.value==='ar'?'rtl':'ltr';
   const usd=value=>dlg.dir==='rtl'?'\u2066'+money(value)+'\u2069':money(value);
   $('familyClose').textContent=t[20];
   $('familyTitle').textContent=t[0];
   body.replaceChildren();
   make(body,'h2',t[1]);
   make(body,'p',t[2]);
   const growth=quick?0:Number($('growth').value);
   make(body,'strong',quick?t[30]:(offers.some(o=>examples.includes(o))?t[3]:t[4])+' · '+t[5]+' '+growth+'%');
   if(!quick)make(body,'p',t[34],'fine');
   const swap=make(body,'button',quick?t[24]:t[23]);
   swap.onclick=()=>{quick=!quick;choices=[];draw();body.querySelector('button').focus();};
   const inputs=[];
   if(quick){
     const forms=make(body,'div',undefined,'familyForms');
     draft.forEach((vals,i)=>{
       const field=make(forms,'fieldset');make(field,'legend',t[25]+' '+(i+1));
       vals.forEach((v,k)=>{
         const inp=make(make(field,'label',t[26+k]),'input');
         inp.type='number';inp.min=k===2?1:0;inp.max=k===2?4:999999;inp.required=true;inp.value=v;
         inp.oninput=()=>{draft[i][k]=inp.value;update();};inputs.push(inp);
       });
     });
   }
   const result=make(body,'div');
   function update(){
     result.replaceChildren();
     if(inputs.some(input=>!input.validity.valid)){make(result,'p',t[29]).role='alert';return;}
     const list=quick?draft.map(([cost,aid,years],i)=>({school:t[25]+' '+(i+1),tuition:+cost,living:0,grant:0,scholarship:+aid,years:+years})):offers;
     const {rows,count,min,winners,ask}=familyCases(list,growth,choices,project);
     const banner=make(result,'div',undefined,'familyTop');
     banner.setAttribute('aria-live','polite');
     const title=rows.length===1?t[22]:winners.map(r=>r.school).join(' / ')+' · '+usd(min);
     make(banner,'span',t[11]);make(banner,'b',title);make(banner,'span',t[13]+' · '+count);
     make(result,'p',t[12]+' '+t[35]);
     const lines=[t[0],quick?t[30]:(offers.some(o=>examples.includes(o))?t[3]:t[4])+' · '+t[5]+' '+growth+'%',t[11],title,t[13]+' · '+count,t[12]];
     const cards=make(result,'div',undefined,'familyForms');
     rows.forEach((r,i)=>{
       const card=make(cards,'div',undefined,'familyCard');
       make(card,'strong',r.school);
       const cost=usd(r.low)+(r.low===r.high?'':' – '+usd(r.high));
       make(card,'span',t[6]);make(card,'b',cost);
       const gap=t[14]+' · '+usd(r.gap);
       make(card,'span',gap);
       const line=[r.school,t[6]+' '+cost,gap];
       if(quick)line.push(t[26]+' '+usd(+draft[i][0]),t[27]+' '+usd(+draft[i][1]),t[28]+' '+draft[i][2]);
       if(r.variable){
         const sel=make(make(card,'label',t[7]),'select');
         sel.setAttribute('aria-label',r.school+' · '+t[7]);
         sel.dataset.row=i;
         ['ask','keep','lose'].forEach((k,j)=>sel.add(new Option(t[8+j],k)));
         sel.value=r.mode;line.push(t[7]+' · '+sel.selectedOptions[0].text);
         sel.onchange=()=>{choices[i]=sel.value;update();result.querySelector('[data-row="'+i+'"]').focus({preventScroll:true});};
       }
       lines.push(line.join('\n'));
     });
     if(ask){
       const prompt=make(result,'div',undefined,'familyAsk');
       const label=t[15]+' · '+ask.school;
       const impact=t[17]+' · '+usd(ask.high-ask.low);
       make(prompt,'strong',label);make(prompt,'p',t[16]);make(prompt,'b',impact);
       lines.push(label,t[16],impact);
       if(lang.value!=='en'){const english=make(prompt,'p',familyWords.en[16]);english.lang='en';english.dir='ltr';lines.push(familyWords.en[16]);}
     }else make(result,'p',t[32]);
     make(result,'p',t[31],'fine');
     summary=lines.join('\n\n');
     const copy=make(result,'button',t[18],'primary');
     copy.onclick=async()=>{
       try{await navigator.clipboard.writeText(summary);copy.textContent=t[19];}
       catch{const area=make(result,'textarea');area.readOnly=true;area.value=summary;area.setAttribute('aria-label',t[33]);area.select();copy.textContent=t[33];}
     };
     make(result,'button',t[21]).onclick=()=>{choices=[];update();result.querySelector('select,button').focus();};
   }
   update();
 }
 const home=$('homeLanguage'),start=$('familyStart');
 home.replaceChildren(...Array.from(lang.options,o=>o.cloneNode(true)));
 function syncLanguage(){
   home.value=lang.value;
   start.lang=home.lang=lang.value;
   start.dir=lang.value==='ar'?'rtl':'ltr';
   start.textContent=familyWords[lang.value][0]+(lang.value==='ar'?' ↖':' ↗');
 }
 syncLanguage();
 lang.onchange=()=>{
   try{localStorage.setItem('scholarshift:familyLanguage',lang.value);}catch{}
   syncLanguage();
   if(dlg.open){draw();dlg.scrollTop=0;}
 };
 home.onchange=()=>{lang.value=home.value;lang.onchange();};
 document.querySelectorAll('[data-family]').forEach(btn=>btn.onclick=()=>{
   choices=[];quick=false;draw();dlg.showModal();dlg.scrollTop=0;
 });
 $('familyClose').onclick=()=>dlg.close();
}
