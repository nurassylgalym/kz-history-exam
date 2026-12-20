"use strict";
const UI = {
ru: {
 brand:"История Казахстана", nav_home:"Карта", nav_notes:"Конспекты", nav_tests:"Тесты", nav_exam:"Экзамен", nav_settings:"Настройки",
 made:'Сделал <a href="https://t.me/hatakeoff" target="_blank" rel="noopener">tg: @hatakeoff</a>',
 hero_title:"Карта времени", hero_sub:"Двигайте ползунок: на карте появятся государства и культуры того времени, а справа — вопросы экзамена, которые к нему относятся.",
 year:"Год", bc:"до н.э.", ad:"", on_map:"На карте", happening:"Что происходило", none_map:"На карте нет областей для этого года. Конспекты добавляются по мере готовности.", none_q:"Нет вопросов",
 world:"Весь мир", focus:"К теме", borders:"Современные границы", approx:"Контуры государств схематичны: это ориентир, а не точная граница. Серым показаны другие государства той эпохи, цветом — страны из вопроса.",
 topics:"Темы курса", q_count:"{n} вопр.", ready:"готово", progress:"Выучено: {a} из {b}",
 sec_time:"Историческое время", sec_territory:"Территория", sec_economy:"Хозяйство", sec_society:"Социальная структура", sec_politics:"Внутренняя и внешняя политика", sec_culture:"Духовная и материальная культура",
 culture_mat:"Материальная", culture_spi:"Духовная", summary:"Коротко: 10 предложений", map:"Карта", learned:"Выучил", unlearn:"Убрать отметку", test_topic:"Тест по теме", practice:"Потренировать ответ",
 no_content:"Конспект этого вопроса ещё готовится. Он появится на сайте в ближайшее время.", fallback:"Перевод на этот язык ещё готовится, показан русский текст.", disc:"Расхождение в источниках", years:"Годы", back_notes:"Все конспекты", same_as:"Конспект общий с вопросом {n}: он охватывает и этот вопрос.",
 tests:"Тесты", tests_lead:"Выберите тему или пройдите общий тест. Ошибки сохраняются в этом браузере.", test_all:"Общий тест по всем темам", test_all_d:"20 случайных вопросов", test_wrong:"Мои ошибки", test_wrong_d:"{n} вопр. для повторения", test_topic_d:"{n} вопр.", no_bank:"тесты скоро",
 q_of:"Вопрос {n} из {m}", next:"Дальше", finish:"Завершить", result:"Результат", correct:"Верно", wrong:"Неверно", right_ans:"Правильный ответ", retry:"Пройти ещё раз", to_tests:"К списку тестов", wrong_list:"Ошибки", all_right:"Без ошибок. Так держать.", empty_bank:"Для этой темы пока нет тестовых вопросов.",
 exam:"Виртуальный экзамен", exam_lead:"Билет из трёх случайных вопросов. Отвечайте так, как на настоящем экзамене: по шести пунктам методологии. Затем сайт проверит ответ.",
 exam_pool:"Только вопросы с готовым конспектом", exam_timer:"Таймер 3 часа", exam_start:"Взять билет", exam_ready:"Вопросов с конспектом: {a} из {b}",
 exam_check_ai:"Проверка: Gemini", exam_check_off:"Проверка: по ключевым фактам (ИИ-проверка не подключена).",
 ticket:"Билет", your_answer:"Ваш ответ", words:"слов", submit:"Сдать на проверку", checking:"Проверяю…", time_left:"Осталось", time_up:"Время вышло",
 score:"Оценка", of40:"≈ {n} из 40 баллов", covered:"Что раскрыто", missing:"Чего не хватает", errors:"Ошибки в ответе", advice:"Совет", open_ref:"Открыть конспект", new_ticket:"Новый билет", plan_hint:"Структура ответа: 1 время, 2 территория, 3 хозяйство, 4 общество, 5 политика, 6 культура.",
 err_key:"Сервер проверки отказал в доступе, показана проверка по ключевым фактам.", err_rate:"Лимит ИИ-проверок исчерпан, показана проверка по ключевым фактам.", err_net:"Не удалось связаться с ИИ-проверкой, показана проверка по ключевым фактам.", offline_note:"Проверка по ключевым фактам ищет даты, имена и термины из конспекта. Смысл она не оценивает.", no_ref:"Для этого вопроса нет эталонного конспекта, оценка только от Gemini.", need_key:"Для вопроса без конспекта нужна ИИ-проверка, а она сейчас не подключена.", empty_ans:"Ответ пустой.",
 settings:"Настройки", ai_h:"Проверка ответов ИИ", ai_d:"Экзаменационные ответы проверяет Gemini на сервере сайта, свой ключ вводить не нужно. Текст ответа отправляется в Google для оценки.", ai_check:"Проверить связь", ai_ok:"ИИ-проверка работает. Модель: {m}", ai_off:"ИИ-проверка не подключена: работает проверка по ключевым фактам.", ai_fail:"Сервер проверки не отвечает.", saved:"Сохранено", reset:"Сбросить прогресс и ошибки", reset_ok:"Сброшено",
 map_off:"Карта не загрузилась. Проверьте интернет."
},
kk: {
 brand:"Қазақстан тарихы", nav_home:"Карта", nav_notes:"Конспектілер", nav_tests:"Тесттер", nav_exam:"Емтихан", nav_settings:"Баптаулар",
 made:'Жасаған: <a href="https://t.me/hatakeoff" target="_blank" rel="noopener">tg: @hatakeoff</a>',
 hero_title:"Уақыт картасы", hero_sub:"Жүгірткіні жылжытыңыз: картада сол кезеңнің мемлекеттері мен мәдениеттері, ал жанында соларға қатысты емтихан сұрақтары көрінеді.",
 year:"Жыл", bc:"б.з.д.", ad:"", on_map:"Картада", happening:"Не болды", none_map:"Бұл жылға картада аймақ жоқ. Конспектілер дайын болған сайын қосылады.", none_q:"Сұрақ жоқ",
 world:"Бүкіл әлем", focus:"Тақырыпқа", borders:"Қазіргі шекаралар", approx:"Мемлекеттердің контурлары шамамен көрсетілген: бұл бағдар, нақты шекара емес. Сұрақтағы елдер түспен, сол заманның басқа мемлекеттері сұрмен көрсетілген.",
 topics:"Курс тақырыптары", q_count:"{n} сұр.", ready:"дайын", progress:"Үйренілді: {a} / {b}",
 sec_time:"Тарихи уақыт", sec_territory:"Аумақ", sec_economy:"Шаруашылық", sec_society:"Әлеуметтік құрылым", sec_politics:"Ішкі және сыртқы саясат", sec_culture:"Рухани және материалдық мәдениет",
 culture_mat:"Материалдық", culture_spi:"Рухани", summary:"Қысқаша: 10 сөйлем", map:"Карта", learned:"Үйрендім", unlearn:"Белгіні алып тастау", test_topic:"Тақырып бойынша тест", practice:"Жауапты жаттықтыру",
 no_content:"Бұл сұрақтың конспектісі әлі дайындалуда. Жақын арада сайтқа қосылады.", fallback:"Бұл тілге аударма әлі дайындалуда, орыс мәтіні көрсетілген.", disc:"Дереккөздердегі айырмашылық", years:"Жылдар", back_notes:"Барлық конспектілер", same_as:"Конспект {n}-сұрақпен ортақ: ол осы сұрақты да қамтиды.",
 tests:"Тесттер", tests_lead:"Тақырыпты таңдаңыз немесе жалпы тестті өтіңіз. Қателер осы браузерде сақталады.", test_all:"Барлық тақырып бойынша жалпы тест", test_all_d:"20 кездейсоқ сұрақ", test_wrong:"Менің қателерім", test_wrong_d:"қайталауға {n} сұрақ", test_topic_d:"{n} сұр.", no_bank:"тесттер жақында",
 q_of:"{m} сұрақтың {n}-і", next:"Келесі", finish:"Аяқтау", result:"Нәтиже", correct:"Дұрыс", wrong:"Қате", right_ans:"Дұрыс жауап", retry:"Қайта өту", to_tests:"Тесттер тізіміне", wrong_list:"Қателер", all_right:"Қатесіз. Осылай жалғастырыңыз.", empty_bank:"Бұл тақырып бойынша әзірге тест сұрақтары жоқ.",
 exam:"Виртуалды емтихан", exam_lead:"Үш кездейсоқ сұрақтан тұратын билет. Нағыз емтихандағыдай, әдістеменің алты тармағы бойынша жауап беріңіз. Содан кейін сайт жауапты тексереді.",
 exam_pool:"Тек конспектісі дайын сұрақтар", exam_timer:"3 сағаттық таймер", exam_start:"Билет алу", exam_ready:"Конспектісі бар сұрақтар: {a} / {b}",
 exam_check_ai:"Тексеру: Gemini", exam_check_off:"Тексеру: негізгі фактілер бойынша (ЖИ тексеруі қосылмаған).",
 ticket:"Билет", your_answer:"Сіздің жауабыңыз", words:"сөз", submit:"Тексеруге тапсыру", checking:"Тексеріп жатырмын…", time_left:"Қалды", time_up:"Уақыт бітті",
 score:"Баға", of40:"≈ 40 баллдың {n}-і", covered:"Ашылғандар", missing:"Жетіспейтіндер", errors:"Жауаптағы қателер", advice:"Кеңес", open_ref:"Конспектіні ашу", new_ticket:"Жаңа билет", plan_hint:"Жауап құрылымы: 1 уақыт, 2 аумақ, 3 шаруашылық, 4 қоғам, 5 саясат, 6 мәдениет.",
 err_key:"Тексеру сервері рұқсат бермеді, негізгі фактілер бойынша тексеру көрсетілді.", err_rate:"ЖИ тексеру лимиті таусылды, негізгі фактілер бойынша тексеру көрсетілді.", err_net:"ЖИ тексерумен байланыса алмадым, негізгі фактілер бойынша тексеру көрсетілді.", offline_note:"Негізгі фактілер бойынша тексеру конспекттегі даталарды, есімдерді және терминдерді іздейді. Мағынаны бағаламайды.", no_ref:"Бұл сұраққа үлгі конспект жоқ, баға тек Gemini-ден.", need_key:"Конспектісіз сұраққа ЖИ тексеруі керек, ол қазір қосылмаған.", empty_ans:"Жауап бос.",
 settings:"Баптаулар", ai_h:"Жауаптарды ЖИ тексеруі", ai_d:"Емтихан жауаптарын сайттың серверінде Gemini тексереді, өз кілтіңізді енгізудің қажеті жоқ. Жауап мәтіні бағалау үшін Google-ға жіберіледі.", ai_check:"Байланысты тексеру", ai_ok:"ЖИ тексеруі жұмыс істейді. Модель: {m}", ai_off:"ЖИ тексеруі қосылмаған: негізгі фактілер бойынша тексеру жұмыс істейді.", ai_fail:"Тексеру сервері жауап бермейді.", saved:"Сақталды", reset:"Прогресті және қателерді тазалау", reset_ok:"Тазаланды",
 map_off:"Карта жүктелмеді. Интернетті тексеріңіз."
},
en: {
 brand:"History of Kazakhstan", nav_home:"Map", nav_notes:"Notes", nav_tests:"Tests", nav_exam:"Exam", nav_settings:"Settings",
 made:'Made by <a href="https://t.me/hatakeoff" target="_blank" rel="noopener">tg: @hatakeoff</a>',
 hero_title:"Map of time", hero_sub:"Move the slider: states and cultures of that period appear on the map, and the exam questions that belong to it are listed beside it.",
 year:"Year", bc:"BC", ad:"", on_map:"On the map", happening:"What was going on", none_map:"No areas on the map for this year. Notes are added as they are finished.", none_q:"No questions",
 world:"Whole world", focus:"Back to topic", borders:"Modern borders", approx:"State outlines are schematic: a guide, not exact borders. Grey shows other states of the era, colour shows the states in the question.",
 topics:"Course topics", q_count:"{n} q.", ready:"ready", progress:"Learned: {a} of {b}",
 sec_time:"Historical time", sec_territory:"Territory", sec_economy:"Economy", sec_society:"Social structure", sec_politics:"Domestic and foreign policy", sec_culture:"Spiritual and material culture",
 culture_mat:"Material", culture_spi:"Spiritual", summary:"In short: 10 sentences", map:"Map", learned:"Learned", unlearn:"Remove mark", test_topic:"Topic test", practice:"Practise the answer",
 no_content:"Notes for this question are still being prepared. They will appear here soon.", fallback:"The translation into this language is still in progress, so the Russian text is shown.", disc:"Sources disagree", years:"Years", back_notes:"All notes", same_as:"The notes are shared with question {n} and cover this one too.",
 tests:"Tests", tests_lead:"Pick a topic or take the general test. Mistakes are saved in this browser.", test_all:"General test on all topics", test_all_d:"20 random questions", test_wrong:"My mistakes", test_wrong_d:"{n} questions to review", test_topic_d:"{n} q.", no_bank:"tests soon",
 q_of:"Question {n} of {m}", next:"Next", finish:"Finish", result:"Result", correct:"Correct", wrong:"Wrong", right_ans:"Correct answer", retry:"Try again", to_tests:"Back to tests", wrong_list:"Mistakes", all_right:"No mistakes. Keep it up.", empty_bank:"There are no test questions for this topic yet.",
 exam:"Virtual exam", exam_lead:"A ticket of three random questions. Answer as you would in the real exam, following the six-point method. Then the site checks your answer.",
 exam_pool:"Only questions with finished notes", exam_timer:"3-hour timer", exam_start:"Draw a ticket", exam_ready:"Questions with notes: {a} of {b}",
 exam_check_ai:"Marking: Gemini", exam_check_off:"Marking: by key facts (AI marking is not connected).",
 ticket:"Ticket", your_answer:"Your answer", words:"words", submit:"Submit for marking", checking:"Marking…", time_left:"Left", time_up:"Time is up",
 score:"Score", of40:"≈ {n} out of 40 points", covered:"Covered", missing:"Missing", errors:"Mistakes in the answer", advice:"Advice", open_ref:"Open the notes", new_ticket:"New ticket", plan_hint:"Answer structure: 1 time, 2 territory, 3 economy, 4 society, 5 politics, 6 culture.",
 err_key:"The marking server refused access, showing the key-facts check.", err_rate:"The AI marking limit is used up, showing the key-facts check.", err_net:"Could not reach AI marking, showing the key-facts check.", offline_note:"The key-facts check looks for dates, names and terms from the notes. It does not judge meaning.", no_ref:"There are no reference notes for this question, so the mark comes from Gemini only.", need_key:"A question without notes needs AI marking, which is not connected right now.", empty_ans:"The answer is empty.",
 settings:"Settings", ai_h:"AI marking", ai_d:"Exam answers are marked by Gemini on the site's server, so you do not need your own key. The text of your answer is sent to Google for marking.", ai_check:"Test the connection", ai_ok:"AI marking works. Model: {m}", ai_off:"AI marking is not connected: the key-facts check is used.", ai_fail:"The marking server does not respond.", saved:"Saved", reset:"Reset progress and mistakes", reset_ok:"Reset",
 map_off:"The map did not load. Check your connection."
}
};
const LANGS = [["ru","RU"],["kk","ҚАЗ"],["en","EN"]];
const LANG_NAME = {ru:"русском", kk:"казахском", en:"английском"};
const ERAS = [
 [-4000,{ru:"Каменный и бронзовый века",kk:"Тас және қола дәуірлері",en:"Stone and Bronze Ages"},-1500],
 [-800,{ru:"Саки, усуни, хунну",kk:"Сақтар, үйсіндер, ғұндар",en:"Sakas, Usuns, Xiongnu"},-100],
 [552,{ru:"Тюркские государства",kk:"Түркі мемлекеттері",en:"Turkic states"},700],
 [1219,{ru:"Монгольская эпоха",kk:"Монғол дәуірі",en:"Mongol era"},1250],
 [1465,{ru:"Казахское ханство",kk:"Қазақ хандығы",en:"Kazakh Khanate"},1600],
 [1731,{ru:"Российская империя",kk:"Ресей империясы",en:"Russian Empire"},1850],
 [1917,{ru:"Советский период",kk:"Кеңестік кезең",en:"Soviet period"},1950],
 [1991,{ru:"Независимость",kk:"Тәуелсіздік",en:"Independence"},2010]
];
