// ============================================================
// دروس الفصل الثاني — اللغات الأجنبية (Français & English)
// ============================================================

window.MIDAD_LESSONS.push(
  // ==================== اللغة الفرنسية (4 دروس) ====================
  {
    id: 'fr-plaidoyer-requisitoire',
    subjectId: 'french',
    category: 'Projet 2',
    title: 'Le discours argumentatif : Le plaidoyer et le réquisitoire',
    duration: '15 د',
    importance: 'أساسي للاختبار',
    subtitle: 'فهم بنية النص الحجاجي بالفرنسية والفرق بين الدفاع عن قضية (Plaidoyer) واستنكارها (Réquisitoire).',
    objectives: [
      'Distinguer un plaidoyer d\'un réquisitoire.',
      'Repérer la thèse, les arguments, les exemples et la conclusion.',
      'Identifier le lexique mélioratif et le lexique péjoratif.'
    ],
    html: `
      <h2>1. Définition — تعريف المرافعة والاتهام</h2>
      <div class="ltr-block">
        <ul>
          <li><strong>Le plaidoyer</strong> : C'est un discours argumentatif dans lequel l'auteur <strong>défend</strong> une cause, une personne ou une idée (il est <em>pour</em>). Il emploie un <strong>lexique mélioratif</strong> (positif).</li>
          <li><strong>Le réquisitoire</strong> : C'est un discours argumentatif dans lequel l'auteur <strong>dénonce / critique</strong> un phénomène ou une injustice (il est <em>contre</em>). Il emploie un <strong>lexique péjoratif</strong> (négatif).</li>
        </ul>
      </div>

      <h2>2. Le plan du texte argumentatif (مخطط النص الحجاجي)</h2>
      <div class="table-wrap">
        <table class="data-table ltr-table">
          <thead><tr><th>Partie</th><th>Rôle</th><th>Marqueurs typiques</th></tr></thead>
          <tbody>
            <tr><td><strong>1. Introduction</strong></td><td>Présentation du thème + <strong>La thèse</strong> (l'opinion de l'auteur).</td><td>De nos jours, je pense que, à mon avis...</td></tr>
            <tr><td><strong>2. Développement</strong></td><td>Arguments + exemples concrets pour convaincre.</td><td>D'abord, ensuite, de plus, par exemple, enfin...</td></tr>
            <tr><td><strong>3. Conclusion</strong></td><td>Réaffirmation de la thèse / appel / conseil.</td><td>En conclusion, donc, c'est pourquoi...</td></tr>
          </tbody>
        </table>
      </div>

      <h2>3. Lexique mélioratif vs Lexique péjoratif</h2>
      <div class="ltr-block">
        <strong>Mélioratif (Plaidoyer) :</strong> bénéfique, utile, indispensable, merveilleux, protéger, encourager, progrès.<br/>
        <strong>Péjoratif (Réquisitoire) :</strong> nuisible, dangereux, néfaste, catastrophe, détruire, condamner, fléau.
      </div>
    `,
    takeaways: [
      'إذا دافع الكاتب عن فكرة ← النص Plaidoyer واستعمل معجماً إيجابياً (mélioratif).',
      'إذا هاجم الكاتب ظاهرة سلبية ← النص Réquisitoire واستعمل معجماً سلبياً (péjoratif).',
      'احرص دائماً في الاختبار على استخراج Thèse الكاتب من المقدمة أو الخاتمة.'
    ],
    exercise: {
      prompt: 'Classifiez les mots suivants (mélioratif / péjoratif) : « catastrophique — salutaire — fléau — admirable ».',
      solution: '• Mélioratifs (plaidoyer) : salutaire, admirable.\n• Péjoratifs (réquisitoire) : catastrophique, fléau.'
    }
  },

  {
    id: 'fr-connecteurs',
    subjectId: 'french',
    category: 'Grammaire',
    title: 'Les articulateurs logiques (روابط النص الحجاجي)',
    duration: '12 د',
    importance: 'أساسي للاختبار',
    subtitle: 'جدول كامل للروابط المنطقية (الإضافة، التعارض، السبب، النتيجة، الخاتمة) لتنظيم حججك.',
    objectives: [
      'Choisir l\'articulateur logique adapté au sens de la phrase.',
      'Maîtriser les rapports logiques de cause, conséquence et opposition.'
    ],
    html: `
      <h2>Tableau des principaux connecteurs logiques</h2>
      <div class="table-wrap">
        <table class="data-table ltr-table">
          <thead><tr><th>Rapport logique</th><th>Connecteurs fréquents</th><th>Exemple</th></tr></thead>
          <tbody>
            <tr><td><strong>Classement / Addition</strong></td><td>D'abord, ensuite, de plus, en outre, enfin.</td><td>D'abord, lire enrichit le vocabulaire.</td></tr>
            <tr><td><strong>La cause (السبب)</strong></td><td>car, parce que, puisque, grâce à (+), à cause de (-).</td><td>Il réussit <em>grâce à</em> son travail.</td></tr>
            <tr><td><strong>La conséquence (النتيجة)</strong></td><td>donc, alors, par conséquent, c'est pourquoi.</td><td>Il travaille, <em>donc</em> il réussira.</td></tr>
            <tr><td><strong>L'opposition (التعارض)</strong></td><td>mais, cependant, pourtant, toutefois, bien que (+ subj.).</td><td>Ce sport est dur, <em>pourtant</em> il est utile.</td></tr>
            <tr><td><strong>L'illustration (التمثيل)</strong></td><td>par exemple, notamment, tel que, ainsi.</td><td>Protégeons la nature, <em>par exemple</em> l'eau.</td></tr>
          </tbody>
        </table>
      </div>
      <div class="callout tip">
        <div class="callout-title">💡 انتبه في الامتحان!</div>
        استعمل <span class="ltr-inline">grâce à</span> للسبب <strong>الإيجابي</strong>، و <span class="ltr-inline">à cause de</span> للسبب <strong>السلبي</strong>.
      </div>
    `,
    takeaways: [
      'احفظ على الأقل رابطين لكل علاقة منطقية.',
      'الروابط هي ما تمنح نصك التماسك وتضاعف علامتك في التعبير الكتابي.'
    ],
    exercise: {
      prompt: 'Complétez par (donc / à cause de / grâce à / mais) : « La pollution augmente ... les voitures. »',
      solution: 'La pollution augmente à cause des voitures. (لأن النتيجة سلبية — التلوث — نستعمل à cause de).'
    }
  },

  {
    id: 'fr-modalisateurs',
    subjectId: 'french',
    category: 'Grammaire',
    title: 'Les verbes d\'opinion et les modalisateurs (أفعال الرأي والموضعة)',
    duration: '11 د',
    importance: 'مهم',
    subtitle: 'كيف يعبّر الكاتب عن موقفه ودرجة يقينه أو شكّه في النص الحجاجي.',
    objectives: [
      'Reconnaître la subjectivité de l\'auteur (les indices de présence : je, nous, verbes d\'opinion).',
      'Employer des modalisateurs de certitude et d\'incertitude.'
    ],
    html: `
      <h2>1. Les indices de la présence de l'auteur (الذاتية)</h2>
      <div class="ltr-block">
        • <strong>Pronoms personnels :</strong> je, me, mon, nous, notre.<br/>
        • <strong>Verbes d'opinion :</strong> penser que, croire que, estimer que, juger que, affirmer que, être convaincu que.<br/>
        • <strong>Expressions :</strong> à mon avis, selon moi, d'après moi, en ce qui me concerne.
      </div>

      <h2>2. Les modalisateurs (التعبير عن اليقين أو الاحتمال)</h2>
      <div class="table-wrap">
        <table class="data-table ltr-table">
          <thead><tr><th>Degré</th><th>Modalisateurs</th></tr></thead>
          <tbody>
            <tr><td><strong>Certitude (اليقين)</strong></td><td>certainement, sans aucun doute, évident, indiscutable, il est sûr que.</td></tr>
            <tr><td><strong>Doute / Probabilité (الاحتمال)</strong></td><td>peut-être, probablement, il semble que, il est possible que, sans doute.</td></tr>
          </tbody>
        </table>
      </div>
    `,
    takeaways: [
      'في النص الحجاجي يكون الكاتب حاضراً بوضوح (subjectif) عكس النص العلمي الموضوعي (objectif).',
      'أفعال الرأي والموضعة هي أفضل دليل على وجهة نظر الكاتب.'
    ],
    exercise: {
      prompt: 'Relevez la marque de subjectivité et le modalisateur : « À mon avis, la lecture est certainement le meilleur moyen de réussir. »',
      solution: '• Marque de subjectivité / opinion : « À mon avis ».\n• Modalisateur de certitude : « certainement » (+ adjectif mélioratif « meilleur »).'
    }
  },

  {
    id: 'fr-compte-rendu',
    subjectId: 'french',
    category: 'Expression écrite',
    title: 'Méthodologie du compte rendu objectif (منهجية التقرير الموضوعي)',
    duration: '14 د',
    importance: 'أساسي للاختبار',
    subtitle: 'القالب الجاهز والأنيق لكتابة Compte rendu objectif والحصول على علامة ممتازة في الوضعية الإدماجية.',
    objectives: [
      'Rédiger une accroche complète (titre, auteur, source, date, thème, visée).',
      'Résumer les idées essentielles à la 3e personne sans donner son avis.'
    ],
    html: `
      <h2>Modèle prêt à utiliser (قالب جاهز للحفظ)</h2>
      <div class="ltr-block">
        <p><strong>1. L'accroche :</strong><br/>
        Dans ce texte intitulé « <em>[Titre]</em> », extrait de <em>[Source / Livre]</em> (publié en <em>[Date]</em>), l'auteur <em>[Nom]</em> aborde le thème de <em>[Thème]</em>. Il s'agit d'un texte argumentatif à travers lequel il cherche à convaincre les lecteurs (plaidoyer / réquisitoire).</p>
        <p><strong>2. Le résumé (à la 3e personne) :</strong><br/>
        Tout d'abord, l'auteur affirme que <em>[Thèse]</em>. Ensuite, il avance plusieurs arguments : il explique que <em>[Argument 1]</em>. De plus, il souligne que <em>[Argument 2]</em>. Enfin, il conclut en insistant sur <em>[Idée finale]</em>.</p>
      </div>
      <div class="callout warn">
        <div class="callout-title">⚠️ ممنوعات الـ Compte rendu objectif</div>
        لا تستعمل الضمير <span class="ltr-inline">je</span> أبداً، لا تنسخ جملاً حرفياً من النص، ولا تعطِ رأيك الشخصي (استعمل: <em>l'auteur pense que, il ajoute que, il dénonce...</em>).
      </div>
    `,
    takeaways: [
      'الـ Compte rendu objectif يساوي ثلث النص تقريباً.',
      'يُكتب بضمير الغائب (il / l\'auteur) وفي زمن الحاضر (présent de l\'indicatif).'
    ],
    exercise: {
      prompt: 'Quels éléments doivent obligatoirement figurer dans l\'accroche d\'un compte rendu objectif ?',
      solution: '1. Le titre du texte (ou la thématique). 2. Le nom de l\'auteur. 3. La source et la date de publication. 4. Le type de texte (argumentatif : plaidoyer ou réquisitoire) et la visée communicative.'
    }
  },

  // ==================== اللغة الإنجليزية (4 دروس) ====================
  {
    id: 'en-reported-speech',
    subjectId: 'english',
    category: 'Unit 3: Our Findings Show',
    title: 'Reported Speech (Indirect Speech) — الكلام المنقول',
    duration: '16 د',
    importance: 'أساسي للاختبار',
    subtitle: 'أتقن تحويل الجمل الخبرية والأسئلة والأوامر من المباشر إلى غير المباشر (Unit 3).',
    objectives: [
      'Apply tense backshifting accurately when the reporting verb is in the past.',
      'Change pronouns, time markers, and place expressions correctly.',
      'Report statements, yes/no questions, wh-questions, and orders.'
    ],
    html: `
      <h2>1. Tense Changes (تغيّر الأزمنة عندما يكون فعل النقل في الماضي)</h2>
      <div class="table-wrap">
        <table class="data-table ltr-table">
          <thead><tr><th>Direct Speech</th><th>Reported Speech</th></tr></thead>
          <tbody>
            <tr><td>Present Simple (<em>play / plays</em>)</td><td>Past Simple (<em>played</em>)</td></tr>
            <tr><td>Present Continuous (<em>am/is/are doing</em>)</td><td>Past Continuous (<em>was/were doing</em>)</td></tr>
            <tr><td>Past Simple (<em>did</em>)</td><td>Past Perfect (<em>had done</em>)</td></tr>
            <tr><td>Will / Can / May</td><td>Would / Could / Might</td></tr>
          </tbody>
        </table>
      </div>

      <h2>2. Time & Place Shifts (الزمان والمكان)</h2>
      <div class="ltr-block">
        • <strong>today</strong> → that day &nbsp;|&nbsp; <strong>tomorrow</strong> → the next/following day<br/>
        • <strong>yesterday</strong> → the day before &nbsp;|&nbsp; <strong>now</strong> → then<br/>
        • <strong>here</strong> → there &nbsp;|&nbsp; <strong>this / these</strong> → that / those
      </div>

      <h2>3. Three Reporting Patterns (الأنواع الثلاثة)</h2>
      <div class="ltr-block">
        <ul>
          <li><strong>Statement:</strong> He said: "I like surveys." → He said <strong>(that) he liked</strong> surveys.</li>
          <li><strong>Yes/No Question:</strong> She asked: "Do you like reading?" → She asked <strong>if/whether I liked</strong> reading.</li>
          <li><strong>Wh-Question:</strong> He asked: "Where do you live?" → He asked <strong>where I lived</strong>.</li>
          <li><strong>Command / Request:</strong> The teacher told us: "Open your books." → The teacher told us <strong>to open</strong> our books. (Negative: <strong>not to</strong>).</li>
        </ul>
      </div>

      <div class="callout warn">
        <div class="callout-title">⚠️ قاعدة مهمة جداً</div>
        إذا كان فعل النقل في <strong>المضارع</strong> (مثال: <em>He says</em> / <em>He reports</em>)، فإن <strong>الزمن لا يتغير</strong>! يتغير الضمير فقط.
      </div>
    `,
    takeaways: [
      'إذا بدأ التمرين بـ said / told / asked ← طبّق تحويل الزمن للماضي.',
      'في الأسئلة المنقولة نرجّع الترتيب إلى جملة عادية (فاعل + فعل) ونحذف do/does/did وعلامة الاستفهام.',
      'في الأوامر نستعمل: to + stem (أو not to + stem للنفي).'
    ],
    exercise: {
      prompt: 'Rewrite sentence (b) so that it means the same as sentence (a):\n(a) Amine said: "I will finish my survey tomorrow."\n(b) Amine said that...',
      solution: 'Amine said that he would finish his survey the next day (or: the following day).'
    }
  },

  {
    id: 'en-unit3-vocab',
    subjectId: 'english',
    category: 'Unit 3: Our Findings Show',
    title: 'Suffixes (-ful / -less) & Pronunciation of Final -s',
    duration: '10 د',
    importance: 'مهم',
    subtitle: 'تكوين الصفات بإضافة -ful و -less، وقواعد نطق الحرف الأخير -s في الاختبارات.',
    objectives: [
      'Form adjectives using -ful and -less correctly.',
      'Classify final -s words accurately into /s/, /z/, and /iz/.'
    ],
    html: `
      <h2>1. Suffixes: -ful vs -less</h2>
      <div class="ltr-block">
        • <strong>-ful</strong> means <em>full of / with</em> (positive or possessing a quality): <strong>useful, careful, hopeful, helpful, powerful</strong>.<br/>
        • <strong>-less</strong> means <em>without</em> (lacking that quality): <strong>useless, careless, hopeless, helpless, powerless</strong>.
      </div>

      <h2>2. Pronunciation of Final -s / -es</h2>
      <div class="table-wrap">
        <table class="data-table ltr-table">
          <thead><tr><th>Sound</th><th>After these sounds</th><th>Examples</th></tr></thead>
          <tbody>
            <tr><td><strong>/s/</strong></td><td>/p/, /t/, /k/, /f/, /θ/</td><td>stops, students, books, roofs</td></tr>
            <tr><td><strong>/iz/</strong></td><td>/s/, /z/, /ʃ/, /tʃ/, /dʒ/</td><td>buses, washes, watches, bridges</td></tr>
            <tr><td><strong>/z/</strong></td><td>All other voiced sounds & vowels</td><td>reads, surveys, findings, goes</td></tr>
          </tbody>
        </table>
      </div>
    `,
    takeaways: [
      'تذكّر عبارة المساعدة للنطق /s/: (p, t, k, f, th).',
      'نهايات s, x, z, sh, ch, ge تُنطق دائماً /iz/.'
    ],
    exercise: {
      prompt: 'Classify according to final -s pronunciation: « reports — findings — quizzes — graphs ».',
      solution: '• /s/ : reports, graphs\n• /z/ : findings\n• /iz/ : quizzes'
    }
  },

  {
    id: 'en-conditionals',
    subjectId: 'english',
    category: 'Unit 4: Back to Nature',
    title: 'Conditionals (Types 0, 1, and 2) — الجمل الشرطية',
    duration: '15 د',
    importance: 'أساسي للاختبار',
    subtitle: 'أتقن صياغة الشرط الصفري والأول والثاني للحديث عن البيئة والتلوث والاحتمالات (Unit 4).',
    objectives: [
      'Differentiate between real facts (Type 0), future possibilities (Type 1), and hypothetical situations (Type 2).',
      'Use unless = if not correctly.'
    ],
    html: `
      <h2>Summary Table of Conditionals</h2>
      <div class="table-wrap">
        <table class="data-table ltr-table">
          <thead><tr><th>Type</th><th>Structure</th><th>Use & Example</th></tr></thead>
          <tbody>
            <tr><td><strong>Type 0</strong></td><td>If + Present Simple, Present Simple</td><td>Scientific truth: If you heat ice, it <em>melts</em>.</td></tr>
            <tr><td><strong>Type 1</strong></td><td>If + Present Simple, <em>will</em> + stem</td><td>Real future possibility: If we recycle waste, we <em>will protect</em> nature.</td></tr>
            <tr><td><strong>Type 2</strong></td><td>If + Past Simple, <em>would</em> + stem</td><td>Imaginary / Advice: If I <em>were</em> you, I <em>would plant</em> more trees.</td></tr>
          </tbody>
        </table>
      </div>

      <div class="callout rule">
        <div class="callout-title">💡 بديل If not ← Unless</div>
        <span class="ltr-inline"><strong>Unless</strong> = If ... not</span><br/>
        <span class="ltr-inline">If we <strong>don't stop</strong> pollution, wildlife will die.</span><br/>
        <span class="ltr-inline">→ <strong>Unless</strong> we <strong>stop</strong> pollution, wildlife will die.</span>
      </div>
    `,
    takeaways: [
      'مع If في الشرط الأول لا نستعمل will في نفس الشق (نستعمل Present Simple).',
      'في الشرط الثاني نستخدم were عادةً مع الضمير I لإعطاء النصيحة (If I were you...).'
    ],
    exercise: {
      prompt: 'Put the verbs in brackets in the right tense: « If factories (stop) dumping waste, rivers (become) cleaner. » (Type 1)',
      solution: 'If factories stop dumping waste, rivers will become cleaner.'
    }
  },

  {
    id: 'en-environment-writing',
    subjectId: 'english',
    category: 'Writing & Skills',
    title: 'Writing a Short Paragraph: Environment & Pollution',
    duration: '12 د',
    importance: 'أساسي للاختبار',
    subtitle: 'نموذج جاهز ومنظم لفقرة إنجليزية حول التلوث والبيئة لرفع علامة الوضعية الإدماجية.',
    objectives: [
      'Organize a paragraph with Topic Sentence, Supporting Sentences (linkers), and Conclusion.',
      'Use modal verbs of obligation and advice (must, should, have to).'
    ],
    html: `
      <h2>Useful Modals (الأفعال الناقصة)</h2>
      <div class="ltr-block">
        • <strong>Obligation:</strong> must / have to (<em>We must stop littering.</em>)<br/>
        • <strong>Advice:</strong> should / ought to (<em>People should recycle plastic.</em>)<br/>
        • <strong>Prohibition:</strong> mustn't (<em>Factories mustn't pollute rivers.</em>)
      </div>

      <h2>Model Paragraph (نموذج فقرة ممتازة للحفظ والتعديل)</h2>
      <div class="ltr-block">
        Pollution is one of the most dangerous problems facing our planet today. First, factories and cars release toxic gases that cause air pollution and global warming. Second, throwing plastic waste in seas harms marine life and destroys ecosystems. Therefore, we must act quickly to protect the environment. Governments should encourage renewable energies like solar power, and citizens ought to recycle waste and plant more trees. If everyone works together, Earth will become a cleaner and healthier place to live.
      </div>
    `,
    takeaways: [
      'ابدأ دائماً بجملة رئيسية (Topic Sentence) توضّح فكرة الفقرة.',
      'استعمل أدوات الربط: First, Second, Moreover, Therefore, In conclusion.'
    ],
    exercise: {
      prompt: 'Complete with (mustn\'t / should / will) : « People ___ cut down trees, and they ___ plant new ones so that nature ___ survive. »',
      solution: 'People mustn\'t cut down trees, and they should plant new ones so that nature will survive.'
    }
  }
);

// ==================== اختبارات اللغات الأجنبية ====================
window.MIDAD_QUIZZES.push(
  {
    subjectId: 'french',
    question: 'Un texte dans lequel l\'auteur dénonce un phénomène négatif s\'appelle :',
    options: ['Un plaidoyer', 'Un réquisitoire', 'Un portrait', 'Un récit fantastique'],
    answer: 1,
    explanation: 'Le réquisitoire sert à dénoncer ou critiquer (lexique péjoratif), alors que le plaidoyer défend.'
  },
  {
    subjectId: 'french',
    question: 'Quel connecteur exprime une cause positive ?',
    options: ['À cause de', 'Grâce à', 'Pourtant', 'Par conséquent'],
    answer: 1,
    explanation: '« Grâce à » introduit une cause positive, tandis que « à cause de » introduit une cause négative.'
  },
  {
    subjectId: 'french',
    question: 'Dans un compte rendu objectif, on emploie :',
    options: ['La 1ère personne (je)', 'La 3ème personne (il / l\'auteur)', 'Son avis personnel', 'Un dialogue imaginaire'],
    answer: 1,
    explanation: 'Le compte rendu objectif est neutre et rédigé à la 3ème personne.'
  },
  {
    subjectId: 'french',
    question: 'Lequel de ces mots appartient au lexique mélioratif ?',
    options: ['Nuisible', 'Fléau', 'Indispensable', 'Catastrophique'],
    answer: 2,
    explanation: '« Indispensable » est positif (mélioratif) et convient à un plaidoyer.'
  },
  {
    subjectId: 'english',
    question: 'Choose the right reported sentence: He said, "I am happy today."',
    options: ['He said he is happy today.', 'He said that he was happy that day.', 'He said he was happy tomorrow.', 'He asked if he was happy.'],
    answer: 1,
    explanation: 'am → was and today → that day.'
  },
  {
    subjectId: 'english',
    question: 'If we recycle more paper, we ___ many trees.',
    options: ['saved', 'will save', 'would save', 'saving'],
    answer: 1,
    explanation: 'First Conditional: If + Present Simple, will + stem.'
  },
  {
    subjectId: 'english',
    question: 'The adjective meaning "without care" is:',
    options: ['careful', 'careless', 'caring', 'careness'],
    answer: 1,
    explanation: 'The suffix -less means "without".'
  },
  {
    subjectId: 'english',
    question: 'How is the final -s pronounced in "washes"?',
    options: ['/s/', '/z/', '/iz/', '/t/'],
    answer: 2,
    explanation: 'After -sh, -ch, -s, -x, -z, -ge, final -s/-es is pronounced /iz/.'
  }
);

// ==================== بطاقات الحفظ ====================
window.MIDAD_FLASHCARDS.push(
  { subjectId: 'french', front: 'Plaidoyer vs Réquisitoire', back: 'Plaidoyer = défendre (mélioratif). Réquisitoire = dénoncer / attaquer (péjoratif).' },
  { subjectId: 'french', front: 'Grâce à vs À cause de', back: 'Grâce à = cause positive. À cause de = cause négative.' },
  { subjectId: 'french', front: 'Connecteurs de conséquence', back: 'donc, alors, par conséquent, c\'est pourquoi, ainsi.' },
  { subjectId: 'french', front: 'Règle du Compte Rendu Objectif', back: 'Accroche (titre, auteur, source, thème) + résumé fidèle à la 3ème personne sans opinion.' },
  { subjectId: 'english', front: 'Reported Speech: tomorrow → ?', back: 'the next day / the following day (yesterday → the day before).' },
  { subjectId: 'english', front: 'Suffixes: -ful / -less', back: '-ful = with (useful). -less = without (useless).' },
  { subjectId: 'english', front: 'First Conditional Rule', back: 'If + Present Simple, will + stem (real future possibility).' },
  { subjectId: 'english', front: 'Second Conditional Rule', back: 'If + Past Simple, would + stem (imaginary situation / advice: If I were you...).' },
  { subjectId: 'english', front: 'Unless = ?', back: 'If ... not. Example: Unless we stop pollution = If we don\'t stop pollution.' }
);
