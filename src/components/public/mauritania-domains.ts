/** Colours of the international chronostratigraphic chart (CCGM / ICS) */
export const AGE = {
  quaternary: '#F9F97F',
  neogene: '#FFE619',
  paleogene: '#FD9A52',
  cretaceous: '#7FC64E',
  jurassic: '#34B2C9',
  devonian: '#CB8C37',
  ordovician: '#009270',
  cambrian: '#7FA056',
  neoproterozoic: '#FEB342',
  // Lighter subdivisions of the chart (Orosirian, Mesoarchean, Neoarchean) keep the shield quiet
  paleoproterozoic: '#F76898',
  mesoarchean: '#F768A9',
  neoarchean: '#F99BC1',
}

/** Domains of the cross-section, from west to east. `query` is the search behind the link. */
export const DOMAINS = [
  {
    id: 'coastal',
    fr: 'Bassin côtier',
    ar: 'الحوض الساحلي',
    ageFr: 'Mésozoïque et Cénozoïque',
    ageAr: 'حقبة الحياة الوسطى والحديثة',
    colors: [AGE.neogene, AGE.paleogene, AGE.cretaceous, AGE.jurassic],
    textFr:
      'Des sédiments déposés depuis l’ouverture de l’Atlantique. Leur épaisseur augmente vers l’océan, et les plus récents recouvrent les plus anciens.',
    textAr: 'رسوبيات تراكمت منذ انفتاح المحيط الأطلسي. يزداد سمكها نحو المحيط، وتغطي الأحدث منها الأقدم.',
    query: 'sédimentaire',
    linkFr: 'Documents sur la sédimentologie',
    linkAr: 'مستندات حول الرسوبيات',
  },
  {
    id: 'mauritanides',
    fr: 'Mauritanides',
    ar: 'سلسلة الموريتانيد',
    ageFr: 'Nappes charriées vers l’est',
    ageAr: 'أغطية مزحوفة نحو الشرق',
    colors: [AGE.neoproterozoic, '#E58B2A', AGE.cambrian],
    textFr:
      'Une chaîne de montagnes ancienne et érodée. Des nappes empilées y ont été poussées vers l’est, par-dessus la bordure du craton. Akjoujt et son cuivre s’y trouvent.',
    textAr: 'سلسلة جبلية قديمة متآكلة. دُفعت فيها أغطية متراكبة نحو الشرق فوق حافة الكراتون. وفيها تقع أكجوجت ونحاسها.',
    query: 'Akjoujt',
    linkFr: 'Documents sur Akjoujt',
    linkAr: 'مستندات حول أكجوجت',
  },
  {
    id: 'taoudeni',
    fr: 'Bassin de Taoudéni',
    ar: 'حوض تاودني',
    ageFr: 'Néoprotérozoïque et Paléozoïque',
    ageAr: 'البروتيروزوي الحديث والحياة القديمة',
    colors: [AGE.devonian, AGE.ordovician, AGE.cambrian, AGE.neoproterozoic],
    textFr:
      'Un vaste bassin aux couches peu déformées, posées sur le socle. L’érosion y a taillé les plateaux gréseux de l’Adrar, autour d’Atar.',
    textAr: 'حوض واسع طبقاته قليلة التشوه وتستند إلى الركيزة. نحتت التعرية فيه هضاب آدرار الرملية حول أطار.',
    query: 'Taoudéni',
    linkFr: 'Documents sur Taoudéni',
    linkAr: 'مستندات حول تاودني',
  },
  {
    id: 'reguibat',
    fr: 'Dorsale Reguibat',
    ar: 'درع الركيبات',
    ageFr: 'Archéen et Paléoprotérozoïque',
    ageAr: 'الأركي والبروتيروزوي القديم',
    colors: [AGE.neoarchean, AGE.mesoarchean, AGE.paleoproterozoic],
    textFr:
      'Le socle le plus ancien du pays, qui affleure au nord. Il porte le fer de la Kediet ej Jill, près de Zouérate, et l’or de Tasiast.',
    textAr: 'أقدم ركيزة في البلاد، وتظهر على السطح في الشمال. تحمل حديد كدية الجل قرب ازويرات وذهب تازيازت.',
    query: 'Tasiast',
    linkFr: 'Documents sur Tasiast',
    linkAr: 'مستندات حول تازيازت',
  },
] as const

export type DomainId = (typeof DOMAINS)[number]['id']
