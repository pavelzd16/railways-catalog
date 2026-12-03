export const photoWidth = 1672
export const photoHeight = 941

export interface TurnoutPoint {
  name: string
  x: number
  y: number
  side: 'left' | 'right'
  labelY: number
  labelWidth: number
}

export const turnoutPoints: readonly TurnoutPoint[] = [
  { name: "Соединительный рельс", x: 775, y: 378, side: 'left', labelY: 330, labelWidth: 224 },
  { name: "Левый рамный рельс", x: 728, y: 457, side: 'left', labelY: 358, labelWidth: 206 },
  { name: "Шарнир у левого остряка", x: 766, y: 671, side: 'left', labelY: 386, labelWidth: 235 },
  { name: "Рельс левого соседнего пути", x: 350, y: 438, side: 'left', labelY: 414, labelWidth: 266 },
  { name: "Левый остряк", x: 738, y: 573, side: 'left', labelY: 442, labelWidth: 144 },
  { name: "Путевой ящик", x: 488, y: 518, side: 'left', labelY: 471, labelWidth: 144 },
  { name: "Острие левого остряка", x: 753, y: 695, side: 'left', labelY: 499, labelWidth: 216 },
  { name: "Желоб между рельсом и остряком", x: 715, y: 640, side: 'left', labelY: 527, labelWidth: 308 },
  { name: "Кронштейн крепления", x: 555, y: 664, side: 'left', labelY: 555, labelWidth: 210 },
  { name: "Корпус электропривода", x: 339, y: 679, side: 'left', labelY: 611, labelWidth: 224 },
  { name: "Поперечина крепления привода", x: 471, y: 675, side: 'left', labelY: 639, labelWidth: 289 },
  { name: "Гарнитура со стороны привода", x: 608, y: 688, side: 'left', labelY: 667, labelWidth: 284 },
  { name: "Опора электропривода", x: 315, y: 730, side: 'left', labelY: 723, labelWidth: 218 },
  { name: "Гайка скрепления", x: 614, y: 790, side: 'left', labelY: 751, labelWidth: 174 },
  { name: "Рельсовое скрепление", x: 633, y: 795, side: 'left', labelY: 780, labelWidth: 216 },
  { name: "Болт скрепления", x: 592, y: 844, side: 'left', labelY: 808, labelWidth: 169 },
  { name: "Полушпала", x: 553, y: 858, side: 'left', labelY: 836, labelWidth: 123 },
  { name: "Клемма скрепления", x: 611, y: 862, side: 'left', labelY: 864, labelWidth: 191 },
  { name: "Подкладка под рельсом", x: 622, y: 874, side: 'left', labelY: 892, labelWidth: 225 },
  { name: "Щебёночный балласт", x: 775, y: 923, side: 'left', labelY: 920, labelWidth: 207 },
  { name: "Боковое направление перевода", x: 870, y: 380, side: 'right', labelY: 302, labelWidth: 288 },
  { name: "Крестовинная зона", x: 804, y: 401, side: 'right', labelY: 331, labelWidth: 185 },
  { name: "Контррельс (зона)", x: 752, y: 405, side: 'right', labelY: 361, labelWidth: 178 },
  { name: "Путевой столбик", x: 938, y: 415, side: 'right', labelY: 390, labelWidth: 167 },
  { name: "Рельс переводной кривой", x: 880, y: 441, side: 'right', labelY: 420, labelWidth: 242 },
  { name: "Дальняя поперечная связь", x: 815, y: 491, side: 'right', labelY: 449, labelWidth: 249 },
  { name: "Задний шарнир наружной тяги", x: 1065, y: 535, side: 'right', labelY: 537, labelWidth: 277 },
  { name: "Средняя поперечная связь", x: 827, y: 541, side: 'right', labelY: 567, labelWidth: 249 },
  { name: "Наружная продольная тяга", x: 1160, y: 603, side: 'right', labelY: 596, labelWidth: 249 },
  { name: "Правый остряк", x: 1014, y: 620, side: 'right', labelY: 626, labelWidth: 154 },
  { name: "Передний шарнир наружной тяги", x: 1218, y: 641, side: 'right', labelY: 655, labelWidth: 297 },
  { name: "Поперечная (межостряковая) тяга", x: 918, y: 668, side: 'right', labelY: 685, labelWidth: 302 },
  { name: "Кронштейн наружной тяги", x: 1231, y: 675, side: 'right', labelY: 714, labelWidth: 241 },
  { name: "Шарнир у правого остряка", x: 1073, y: 683, side: 'right', labelY: 743, labelWidth: 245 },
  { name: "Правый рамный рельс", x: 1172, y: 744, side: 'right', labelY: 773, labelWidth: 216 },
  { name: "Чёрно-белая поперечина", x: 985, y: 712, side: 'right', labelY: 802, labelWidth: 233 },
  { name: "Муфта на поперечной тяге", x: 827, y: 668, side: 'right', labelY: 832, labelWidth: 245 },
  { name: "Головка рельса", x: 1293, y: 841, side: 'right', labelY: 861, labelWidth: 158 },
  { name: "Шейка рельса", x: 1293, y: 878, side: 'right', labelY: 891, labelWidth: 145 },
  { name: "Подошва рельса (у скрепления)", x: 1290, y: 912, side: 'right', labelY: 920, labelWidth: 288 },
]

export const turnoutProducts = {
  'TM-0737': {
    title: "Ремкомплект стрелки Р65 марки 1/9: рамный рельс с остряком",
    href: '/catalog/strelochnye-perevody/detali-strelochnyh-perevodov/product/remkomplekt-strelki-r65-1-9',
  },
  'TM-0736': {
    title: "Ремкомплект стрелки Р65 марки 1/11: рамный рельс с остряком",
    href: '/catalog/strelochnye-perevody/detali-strelochnyh-perevodov/product/remkomplekt-strelki-r65-1-11',
  },
  'TM-0738': {
    title: "Ремкомплект стрелки Р50 марки 1/9: рамный рельс с остряком",
    href: '/catalog/strelochnye-perevody/detali-strelochnyh-perevodov/product/remkomplekt-strelki-r50-1-9',
  },
  'TM-0732': {
    title: "Крестовина цельнолитая Р65 марки 1/9",
    href: '/catalog/strelochnye-perevody/detali-strelochnyh-perevodov/product/krestovina-celnolitaya-r65-1-9',
  },
  'TM-0731': {
    title: "Крестовина цельнолитая Р65 марки 1/11",
    href: '/catalog/strelochnye-perevody/detali-strelochnyh-perevodov/product/krestovina-celnolitaya-r65-1-11',
  },
  'TM-0733': {
    title: "Крестовина цельнолитая Р50 марки 1/9",
    href: '/catalog/strelochnye-perevody/detali-strelochnyh-perevodov/product/krestovina-celnolitaya-r50-1-9',
  },
  'TM-0904': {
    title: "Контррельс в сборе с рельсом Р65 марки 1/9, ЛПТП.665351.001",
    href: '/catalog/strelochnye-perevody/detali-strelochnyh-perevodov/product/kontrrels-v-sbore-s-relsom-r65-marki-1-9-lptp-665351-001',
  },
  'TM-0905': {
    title: "Контррельс в сборе с рельсом Р65 марки 1/11, проект 2750",
    href: '/catalog/strelochnye-perevody/detali-strelochnyh-perevodov/product/kontrrels-v-sbore-s-relsom-r65-marki-1-11-proekt-2750',
  },
  'TM-0739': {
    title: "Рельсы крестовины в сборе с контррельсами Р65",
    href: '/catalog/strelochnye-perevody/detali-strelochnyh-perevodov/product/relsy-krestoviny-v-sbore-s-kontrrelsami-r65',
  },
  'TM-0740': {
    title: "Тяги стрелочные: рабочие, контрольные, межостряковые, соединительные",
    href: '/catalog/strelochnye-perevody/detali-strelochnyh-perevodov/product/tyagi-strelochnye',
  },
  'TM-0858': {
    title: "Тяга вторая межостряковая регулируемая",
    href: '/catalog/strelochnye-perevody/detali-strelochnyh-perevodov/product/tyaga-vtoraya-mezhostryakovaya-reguliruemaya',
  },
  'TM-0910': {
    title: "Серьга рабочая соединительной тяги стрелочного перевода Р50, Р65",
    href: '/catalog/strelochnye-perevody/komplektuyushchie-strelochnyh-perevodov/product/serga-rabochaya-soedinitelnoj-tyagi-strelochnogo-perevoda-r50-r65',
  },
  'TM-0911': {
    title: "Серьга контрольная соединительной тяги стрелочного перевода Р50, Р65",
    href: '/catalog/strelochnye-perevody/komplektuyushchie-strelochnyh-perevodov/product/serga-kontrolnaya-soedinitelnoj-tyagi-strelochnogo-perevoda-r50-r65',
  },
  'TM-0912': {
    title: "Валик серьговый для стрелочных переводов Р50, Р65",
    href: '/catalog/strelochnye-perevody/komplektuyushchie-strelochnyh-perevodov/product/valik-sergovyj-dlya-strelochnyh-perevodov-r50-r65',
  },
  'TM-0859': {
    title: "Электропривод стрелочный СП-6 с электродвигателем МСА-0,3 и гарнитурой",
    href: '/catalog/strelochnye-perevody/komplektuyushchie-strelochnyh-perevodov/product/elektroprivod-strelochnyj-sp-6-s-garnituroj',
  },
  'TM-0272': {
    title: "Стрелочный перевод Р65 марки 1/9, проект 2769.00.000",
    href: '/catalog/strelochnye-perevody/strelochnye-perevody-r65/product/strelochnyj-perevod-r65-marki-1-9-proekt-2769-00-000',
  },
  'TM-0263': {
    title: "Стрелочный перевод Р65 марки 1/11, проект 2768, на железобетонных брусьях",
    href: '/catalog/strelochnye-perevody/strelochnye-perevody-r65/product/strelochnyj-perevod-r65-marki-1-11-proekt-2768-na-zhelezobetonnyh-brusyah',
  },
  'TM-0039': {
    title: "Железнодорожные рельсы Р65",
    href: '/catalog/zheleznodorozhnye-relsy/magistralnye-relsy/product/relsy-zheleznodorozhnye-r-65',
  },
  'TM-0020': {
    title: "Железнодорожные рельсы Р50",
    href: '/catalog/zheleznodorozhnye-relsy/magistralnye-relsy/product/relsy-zheleznodorozhnye-r-50',
  },
  'TM-0756': {
    title: "Комплект промежуточного скрепления КБ-65 на один узел",
    href: '/catalog/relsovoe-skreplenie-zhbr-ars/komplekty-skreplenij/product/komplekt-skrepleniya-kb-65-na-uzel',
  },
  'TM-0239': {
    title: "Комплект скреплений стрелочного перевода Р65 марки 1/9, проект 2769",
    href: '/catalog/strelochnye-perevody/komplektuyushchie-strelochnyh-perevodov/product/komplekt-skreplenij-strelochnogo-perevoda-r65-marki-1-9-proekt-2769',
  },
  'TM-0245': {
    title: "Комплект скреплений стрелочного перевода Р65 марки 1/11, проект 2768",
    href: '/catalog/strelochnye-perevody/komplektuyushchie-strelochnyh-perevodov/product/komplekt-skreplenij-strelochnogo-perevoda-r65-marki-1-11-proekt-2768',
  },
  'TM-0010': {
    title: "Болт клеммный М22х75",
    href: '/catalog/zhd-krepezh/zheleznodorozhnye-bolty/product/bolt-klemmnyj-m22h75',
  },
  'TM-0033': {
    title: "Болт закладной М22х175",
    href: '/catalog/zhd-krepezh/zheleznodorozhnye-bolty/product/bolt-zakladnoj-m22h175',
  },
  'TM-0015': {
    title: "Гайка М22",
    href: '/catalog/zhd-krepezh/gajki-dlya-boltov-relsovykh-stykov/product/gajka-m22',
  },
  'TM-0050': {
    title: "Клемма ПК",
    href: '/catalog/zhd-krepezh/klemma-pk/product/klemma-pk',
  },
  'TM-0021': {
    title: "Подкладка КБ-65",
    href: '/catalog/zhd-podkladki/podkladki-razdelnogo-skrepleniya/product/podkladka-kb-65-tm0021',
  },
  'TM-0123': {
    title: "Полушпала железобетонная ПШН 1-10-175-1, со скреплением КБ-65",
    href: '/catalog/zhd-shpaly/polushpaly-zhelezobetonnye/product/polushpala-zhelezobetonnaya-pshn-1-10-175-1-so-skrepleniem-kb-65-tm0123',
  },
  'TM-0117': {
    title: "Полушпала железобетонная ПШН 1-10-175-1, без скрепления",
    href: '/catalog/zhd-shpaly/polushpaly-zhelezobetonnye/product/polushpala-zhelezobetonnaya-pshn-1-10-175-1-bez-skrepleniya',
  },
  'TM-0532': {
    title: "Предельный столбик",
    href: '/catalog/zheleznodorozhnye-znaki/znaki-signalnye-postoyannye/product/predelnyj-stolbik',
  },
  'TM-0906': {
    title: "Полоса связная к стрелочному переводу на железобетонных брусьях, проекты 2768 и 2769",
    href: '/catalog/strelochnye-perevody/komplektuyushchie-strelochnyh-perevodov/product/polosa-svyaznaya-k-strelochnomu-perevodu-na-zhelezobetonnyh-brusyah-proekty-2768-i-2769',
  },
} as const

type ProductSku = keyof typeof turnoutProducts

export interface TurnoutCatalogEntry {
  skus: readonly ProductSku[]
  note?: string
}

export const turnoutCatalog: Readonly<Partial<Record<string, TurnoutCatalogEntry>>> = {
  "Левый остряк": { skus: ['TM-0737', 'TM-0736', 'TM-0738'], note: "Рамный рельс и остряк в составе ремкомплекта стрелки. Исполнение подбирают по проекту и сторонности." },
  "Правый остряк": { skus: ['TM-0737', 'TM-0736', 'TM-0738'], note: "Рамный рельс и остряк в составе ремкомплекта стрелки. Исполнение подбирают по проекту и сторонности." },
  "Левый рамный рельс": { skus: ['TM-0737', 'TM-0736', 'TM-0738'], note: "Рамный рельс и остряк в составе ремкомплекта стрелки. Исполнение подбирают по проекту и сторонности." },
  "Правый рамный рельс": { skus: ['TM-0737', 'TM-0736', 'TM-0738'], note: "Рамный рельс и остряк в составе ремкомплекта стрелки. Исполнение подбирают по проекту и сторонности." },
  "Крестовинная зона": { skus: ['TM-0732', 'TM-0731', 'TM-0733'] },
  "Контррельс (зона)": { skus: ['TM-0904', 'TM-0905', 'TM-0739'] },
  "Поперечная (межостряковая) тяга": { skus: ['TM-0740', 'TM-0858'] },
  "Наружная продольная тяга": { skus: ['TM-0740'], note: "В характеристиках карточки указаны также продольные тяги." },
  "Шарнир у левого остряка": { skus: ['TM-0910', 'TM-0911', 'TM-0912'], note: "Карточки деталей шарнира тяги." },
  "Шарнир у правого остряка": { skus: ['TM-0910', 'TM-0911', 'TM-0912'], note: "Карточки деталей шарнира тяги." },
  "Корпус электропривода": { skus: ['TM-0859'], note: "Карточка электропривода в сборе с гарнитурой." },
  "Гарнитура со стороны привода": { skus: ['TM-0859'], note: "Карточка электропривода в сборе с гарнитурой." },
  "Соединительный рельс": { skus: ['TM-0272', 'TM-0263'], note: "Соединительные рельсы входят в комплект стрелочного перевода." },
  "Рельс переводной кривой": { skus: ['TM-0272', 'TM-0263'], note: "Соединительные рельсы входят в комплект стрелочного перевода." },
  "Рельс левого соседнего пути": { skus: ['TM-0039', 'TM-0020'] },
  "Рельсовое скрепление": { skus: ['TM-0756', 'TM-0239', 'TM-0245'] },
  "Болт скрепления": { skus: ['TM-0010', 'TM-0033'] },
  "Гайка скрепления": { skus: ['TM-0015'] },
  "Клемма скрепления": { skus: ['TM-0050'] },
  "Подкладка под рельсом": { skus: ['TM-0021'] },
  "Полушпала": { skus: ['TM-0123', 'TM-0117'], note: "Два исполнения из каталога. Точный типоразмер уточняют по проекту." },
  "Путевой столбик": { skus: ['TM-0532'], note: "Каталожная позиция для предельного столбика." },
  "Дальняя поперечная связь": { skus: ['TM-0906'] },
  "Средняя поперечная связь": { skus: ['TM-0906'] },
}
