import { guides } from '../service/model/guide.ts'

export const productionPath = '/proizvodstvo'

// Ссылки на существующие карточки. Стоимость и остаток остаются в каталоге.
const products = {
  '0034': {
    title: 'Планка прижимная П2',
    url: '/catalog/zhd-krepezh/planki-dlya-rels/product/planka-prizhimnaya-p2',
    image: '/uploads/b800328f-3eaa-4928-8a1a-504c091cca4b.png',
  },
  '0790': {
    title: 'Планка прижимная ЗД-17 для лёгких рельсов Р18, Р24, Р33',
    url: '/catalog/kreplenie-kranovyh-relsov/krepleniya-relsov-na-plankah/product/zd-17-planka-dlya-legkih-relsov',
    image: '/uploads/9366e004-8663-49ce-aeb6-a93bced76a98.jpg',
  },
  '0025': {
    title: 'Планка упорная У2',
    url: '/catalog/zhd-krepezh/planki-dlya-rels/product/planka-upornaya-u2',
    image: '/uploads/planka-upornaya-u2-1.jpg',
  },
  '0043': {
    title: 'Планка упорная У3',
    url: '/catalog/zhd-krepezh/planki-dlya-rels/product/planka-upornaya-u3-tm0043',
    image: '/uploads/13dd6f3c-1f7b-4ba7-806e-fa8bf760267e.jpg',
  },
  '0887': {
    title: 'Накладка стыковая по чертежу заказчика',
    url: '/catalog/stykovye-zhd-nakladki/perehodnye-nakladki/product/nakladka-stykovaya-po-chertezhu-zakazchika',
    image: '/uploads/95a3b72a-9e6a-4a16-8f50-f57f852b3b5a.jpg',
  },
  '0865': {
    title: 'Пластина подкладочная со шпилькой по чертежу заказчика',
    url: '/catalog/zhd-krepezh/planki-dlya-rels/product/plastina-podkladochnaya-so-shpilkoj-po-chertezhu',
    image: '/uploads/c4a85c6e-74d4-4243-a028-7b7c5e715965.jpg',
  },
  '0817': {
    title: 'Шпилька резьбовая по чертежу заказчика',
    url: '/catalog/zhd-krepezh/krepezh-obshchego-naznacheniya/product/shpilka-rezbovaya-po-chertezhu-zakazchika',
    image: '/uploads/055cdc3f-ba74-40c1-b824-de890d127ed1.png',
  },
  '0145': {
    title: 'Термостык для рельсов Р65',
    url: '/catalog/stykovye-zhd-nakladki/termostyki-na-relsy/product/termostyk-dlya-relsov-r65',
    image: '/uploads/6dcd0776-9c2e-43f8-9ee5-c95e58b70fc0.png',
  },
  '0146': {
    title: 'Накладка термостыка ТС3 для КР-70, 120х660х24 мм',
    url: '/catalog/stykovye-zhd-nakladki/termostyki-na-relsy/product/nakladka-termostyka-ts3-dlya-kr-70-120h660h24-mm',
    image: '/uploads/472d5bcb-0d67-4b67-bf67-eee40659a28c.png',
  },
  '0150': {
    title: 'Накладка термостыка ТС5 для КР-100, 150х660х35 мм',
    url: '/catalog/stykovye-zhd-nakladki/termostyki-na-relsy/product/nakladka-termostyka-ts5-dlya-kr-100-150h660h35-mm',
    image: '/uploads/f76e0297-0e2f-481c-8e8d-f943d9c26efc.png',
  },
  '0156': {
    title: 'Накладка термостыка ТС7 для КР-140, 170х660х50 мм',
    url: '/catalog/stykovye-zhd-nakladki/termostyki-na-relsy/product/nakladka-termostyka-ts7-dlya-kr-140-170h660h50-mm',
    image: '/uploads/2bdaab31-dec6-428d-b097-d4eb8653a3a6.png',
  },
  '0013': {
    title: 'Планка прижимная П1',
    url: '/catalog/zhd-krepezh/planki-dlya-rels/product/planka-prizhimnaya-p1',
    image: '/uploads/799c2818-3b49-4ace-bdaa-7c5ab0a50717.jpg',
  },
  '0006': {
    title: 'Планка упорная У1',
    url: '/catalog/zhd-krepezh/planki-dlya-rels/product/planka-upornaya-u1',
    image: '/uploads/3ee65f38-f03e-4769-9416-1aaa25896229.jpg',
  },
  '0835': {
    title: 'Планка (лапка) прижимная по чертежу заказчика',
    url: '/catalog/zhd-krepezh/planki-dlya-rels/product/planka-prizhimnaya-po-chertezhu-zakazchika',
    image: '/uploads/c62f404d-36d9-400a-bb20-13995c102b03.jpg',
  },
  '0789': {
    title: 'Петушки (прижимы приварные) по чертежу заказчика',
    url: '/catalog/kreplenie-kranovyh-relsov/prizhimy-privarnye-petushki/product/petushki-prizhimy-privarnye-po-chertezhu-zakazchika',
    image: '/uploads/68146c63-5144-4a6f-b842-6925cb2cd50b.jpg',
  },
  '0296': {
    title: 'Упор тупиковый по чертежам заказчика',
    url: '/catalog/tupikovye-upory/product/upor-tupikovyj-po-chertezham-zakazchika',
    image: '/uploads/fd13bfbb-9ce2-4aff-ae09-6b87b78ad364.webp',
  },
  '0305': {
    title: 'Упор тупиковый безударный УТ-1',
    url: '/catalog/tupikovye-upory/product/upor-tupikovyj-bezudarnyj-ut-1',
    image: '/uploads/342a8bd0-93f0-44a4-bc87-41cfd22abca2.jpg',
  },
  '0301': {
    title: 'Упор тупиковый внутрицеховой ПС 54.00',
    url: '/catalog/tupikovye-upory/product/vnutritsehovoj-bezamortizatsionnyj-tupikovyj-upor',
    image: '/uploads/579ccf98-0ec7-41bc-a8c5-c10051dbc050.jpg',
  },
  '0852': {
    title: 'Упор тупиковый безударного типа по опросному листу',
    url: '/catalog/tupikovye-upory/product/upor-tupikovyj-bezudarnogo-tipa-po-oprosnomu-listu',
    image: '/uploads/8b759a5c-74ba-4d72-92ad-1b0edefcc539.jpg',
  },
  '0514': {
    title: 'Крюк-стяжка для крепления рельса к балке',
    url: '/catalog/zhd-krepezh/kryuki-dlya-krepleniya-rels/product/kryuk-styazhka-dlya-krepleniya-relsa',
    image: '/uploads/af54e2e3-e3e9-41bc-a011-b73344ddac73.jpg',
  },
  '0821': {
    title: 'Крюк-стяжка для рельсов КР70',
    url: '/catalog/zhd-krepezh/kryuki-dlya-krepleniya-rels/product/kryuk-styazhka-dlya-relsov-kr70',
    image: '/uploads/0c94d922-9f05-490c-9ccc-c90c7d3b903d.jpg',
  },
  '0823': {
    title: 'Крюк М-2 Ø24 мм для рельса Р43 в сборе',
    url: '/catalog/zhd-krepezh/kryuki-dlya-krepleniya-rels/product/kryuk-m-2-d24-dlya-relsa-r43-v-sbore',
    image: '/uploads/ad5eafa3-f955-42d7-8ba4-b4fb6aeacf97.jpg',
  },
  '0824': {
    title: 'Стяжка-крюк М20 по чертежу заказчика',
    url: '/catalog/zhd-krepezh/kryuki-dlya-krepleniya-rels/product/styazhka-kryuk-m20-po-chertezhu-zakazchika',
    image: '/uploads/dfa783d3-6461-4dc1-bc23-055dc17644ea.png',
  },
  '0033': {
    title: 'Болт закладной М22х175',
    url: '/catalog/zhd-krepezh/zheleznodorozhnye-bolty/product/bolt-zakladnoj-m22h175',
    image: '/uploads/fbf6ad54-caed-4a02-b9ef-008923a83cc2.jpg',
  },
  '0067': {
    title: 'Болт стыковой М27х160 в сборе',
    url: '/catalog/zhd-krepezh/zheleznodorozhnye-bolty/product/bolt-stykovoj-m27h160-v-sbore',
    image: '/uploads/05d3a9ad-ae1d-4ecd-9b21-bdefc2fd6105.jpg',
  },
  '0796': {
    title: 'Болт М24×100 ГОСТ 7798-70',
    url: '/catalog/zhd-krepezh/krepezh-obshchego-naznacheniya/product/bolt-m24x100-gost-7798-70',
    image: '/uploads/ef7d6af6-4c61-425b-8dfd-bf55c9da9e1d.png',
  },
  '0142': {
    title: 'Накладка переходная Р65/Р50, литая, комплект 2 шт.',
    url: '/catalog/stykovye-zhd-nakladki/perehodnye-nakladki/product/nakladka-perehodnaya-r65-r50-litaya-komplekt-2-sht',
    image: '/uploads/66febba4-1e3e-4da3-852a-5db073258f1b.jpg',
  },
  '0143': {
    title: 'Накладка переходная Р50/Р43, литая, комплект 2 шт.',
    url: '/catalog/stykovye-zhd-nakladki/perehodnye-nakladki/product/nakladka-perehodnaya-r50-r43-litaya-komplekt-2-sht',
    image: '/uploads/4f01c688-a2e1-405f-b807-59f9a883f105.webp',
  },
  '0931': {
    title: 'Накладка переходная Р65/Т62 (с рельса Р65 на трамвайный Т62)',
    url: '/catalog/stykovye-zhd-nakladki/perehodnye-nakladki/product/nakladka-perehodnaya-r65-t62-s-relsa-r65-na-tramvajnyj-t62',
    image: '/uploads/7528c8df-c239-4177-9d3f-8b80c7ef1a17.jpg',
  },
}

type Example = { title: string; url: string; image: string; sku?: string }

function catalog(...ids: (keyof typeof products)[]): Example[] {
  return ids.map(id => ({ ...products[id], sku: 'TM-' + id }))
}

function service(key: string): Example {
  const item = guides.find(guide => guide.key === key)
  if (!item) throw new Error('В справочнике услуг нет ' + key)
  return { title: item.title, url: '/services/' + item.slug, image: item.image }
}

export const cover = service('saw').image

export type Direction = {
  key: string
  title: string
  category: 'Детали пути' | 'Крепёж' | 'Рельсы'
  image: string
  photo?: boolean
  drawingAlt?: string
  caption: string
  summary: string
  detail: string
  ask: string[]
  hint: string
  sample: string
  examples: Example[]
  examplesTitle?: string
  related: Pick<Example, 'title' | 'url'>
}

export const directions: Direction[] = [
  {
    key: 'detali-po-chertezham',
    title: 'Детали по чертежам',
    category: 'Детали пути',
    image: service('draw').image,
    photo: true,
    caption: 'Накладки, подкладки, закладные детали и кронштейны.',
    summary: 'Изготовим деталь для железнодорожного или кранового пути по чертежу, эскизу или образцу. Принимаем заказы от одной штуки до партии.',
    detail: 'Если деталь нужна взамен старой, покажите её вместе с соседними элементами узла. По общему виду проще понять, какие поверхности должны совпасть. По образцу подготовим эскиз и согласуем размеры до изготовления.',
    ask: [
      'Номер чертежа и последнюю редакцию или фотографии образца с размерами',
      'Материал, толщину заготовки, размеры отверстий и допуски по проекту',
      'Количество деталей каждого исполнения',
    ],
    hint: 'У детали может быть правое и левое исполнение. На эскизе обозначьте сторону установки и количество для каждой стороны.',
    sample: 'Нужны подкладочные пластины по эскизу. Размеры отверстий прошу согласовать до изготовления.',
    examples: catalog('0887', '0865', '0817'),
    related: service('draw'),
  },
  {
    key: 'termostyki',
    title: 'Термостыки',
    category: 'Детали пути',
    image: products['0145'].image,
    caption: 'Стыки для железнодорожных и крановых рельсов, отдельные накладки.',
    summary: 'Изготавливаем термостыки и накладки для рельсов Р и КР. Для расчёта сверяем профиль рельса, обозначение узла и состав каждого комплекта.',
    detail: 'Для нового участка пришлите лист проекта с обозначением стыка. При замене отдельной накладки добавьте её габариты, расположение отверстий и фото всего узла. Так можно отдельно посчитать деталь и полный комплект.',
    ask: [
      'Профиль рельса и обозначение термостыка по проекту',
      'Чертёж узла с размерами и расположением отверстий',
      'Число стыков, перечень накладок и крепежа на один стык',
    ],
    hint: 'Для заказа стыка укажите количество комплектов. Если нужны только накладки, укажите количество в штуках.',
    sample: 'Прошу рассчитать термостыки для Р65 по ведомости. Отдельно укажите стоимость крепежа на один комплект.',
    examples: catalog('0145', '0146', '0150', '0156'),
    related: { title: 'Сравнить исполнения Р65', url: '/catalog/relsy-r65' },
  },
  {
    key: 'prizhimnye-planki',
    title: 'Прижимные планки',
    category: 'Крепёж',
    image: products['0013'].image,
    caption: 'Изготавливаем планки П1, П2, ЗД-17 и нестандартные лапки по чертежу.',
    summary: 'Изготавливаем прижимные планки для крепления рельсов к балкам. Выпускаем П1, П2, ЗД-17 и планки по чертежу заказчика.',
    detail: 'Если в проекте указаны П1 или П2, пришлите обозначение и количество каждого исполнения. Для ЗД-17 укажите профиль лёгкого рельса — Р18, Р24 или Р33. Для нестандартной планки приложите чертёж или фотографии образца с размерами.',
    ask: [
      'Обозначение планки и профиль рельса',
      'Для планки по чертежу — габариты, толщину, материал и схему отверстий',
      'Количество по каждому исполнению и состав крепежа, если он нужен',
    ],
    hint: 'Если сохранилась только старая планка, сфотографируйте её сверху и сбоку рядом с линейкой. На виде сбоку важно показать форму края, который прижимает подошву рельса.',
    sample: 'Прошу рассчитать изготовление прижимных планок по приложенной ведомости. Укажите цену и срок изготовления по каждому исполнению.',
    examples: catalog('0013', '0034', '0790', '0835'),
    related: { title: 'Упорные планки и прижимы', url: productionPath + '/planki-i-prizhimy' },
  },
  {
    key: 'planki-i-prizhimy',
    title: 'Упорные планки и прижимы',
    category: 'Крепёж',
    image: products['0006'].image,
    caption: 'Упорные планки У1, У2, У3 и приварные прижимы по чертежу.',
    summary: 'Изготавливаем упорные планки и приварные прижимы для крепления рельса к балке. Работаем по типовым обозначениям и чертежам заказчика.',
    detail: 'Для расчёта партии нужны размеры самого прижима и узла, к которому он относится. Если маркировка утрачена, приложите фото узла сбоку и сверху. Для повторного заказа укажите номер и редакцию чертежа.',
    ask: [
      'Марку рельса, обозначение планки или прижима',
      'Чертёж узла с размерами, расположением отверстий и материалом',
      'Число планок каждого типа и потребность в крепеже',
    ],
    hint: 'Если в спецификации указаны точки крепления, добавьте состав одной точки. Количество планок по обеим сторонам рельса в разных проектах различается.',
    sample: 'Нужны упорные планки для подкрановой балки. Прилагаю чертёж узла и ведомость по типам.',
    examples: catalog('0006', '0025', '0043', '0789'),
    related: service('kran'),
  },
  {
    key: 'tupikovye-upory',
    title: 'Тупиковые упоры',
    category: 'Детали пути',
    image: service('stop').image,
    photo: true,
    caption: 'Для станционных, подъездных, внутрицеховых и крановых путей.',
    summary: 'Изготавливаем тупиковые упоры по проекту или опросному листу. Для оценки стоимости учитываем назначение пути, исполнение упора и комплект поставки.',
    detail: 'При замене укажите обозначение действующего упора и приложите его паспорт, если он сохранился. Для нового объекта подойдёт лист проекта со спецификацией. Если данных пока мало, подскажем, что запросить у проектировщика.',
    ask: [
      'Назначение пути, профиль рельса и тип подвижного состава или крана',
      'Чертёж, опросный лист или обозначение проекта с исходными параметрами',
      'Количество упоров и перечень деталей на один комплект',
    ],
    hint: 'Обозначьте число тупиков и число отдельных изделий. Для кранового пути приложите схему обеих рельсовых нитей.',
    sample: 'Рассчитайте изготовление тупиковых упоров по опросному листу. Прошу указать, какие детали входят в комплект.',
    examples: catalog('0296', '0305', '0301', '0852'),
    related: service('stop'),
  },
  {
    key: 'kryukovye-izdeliya',
    title: 'Крюковые изделия',
    category: 'Крепёж',
    image: products['0514'].image,
    caption: 'Крюки и стяжки для крепления рельсов к балкам.',
    summary: 'Изготавливаем рельсовые крюки и стяжки по обозначению или образцу. Уточняем форму загиба, параметры резьбы и состав поставки.',
    detail: 'Крюки с одинаковой резьбой могут различаться вылетом и формой загиба. Для повторения образца нужен вид сбоку с размерами. Если в заказ входят гайки и шайбы, укажите их количество на один крюк.',
    ask: [
      'Профиль рельса и эскиз узла крепления к балке',
      'Диаметр прутка, размеры загиба, длину и обозначение резьбы',
      'Число крюков, материал, покрытие и комплектность по ведомости',
    ],
    hint: 'На эскизе покажите, от какой точки задана длина крюка. Это особенно важно, когда сохраняется существующее крепление.',
    sample: 'Нужны крюки-стяжки по приложенному эскизу. В расчёте покажите отдельно крюки и комплект с гайками и шайбами.',
    examples: catalog('0514', '0821', '0823', '0824'),
    related: service('draw'),
  },
  {
    key: 'perehodnye-relsy-i-vstavki',
    title: 'Переходные рельсы и вставки',
    category: 'Рельсы',
    image: '/photo/perehodnyy-styk-r50-r65.webp',
    drawingAlt: 'Стык рельсов Р50 и Р65 с переходной накладкой. Слева чертёж с размерами, справа визуализация стыка',
    caption: 'Переходы между профилями и мерные вставки для ремонта пути.',
    summary: 'Готовим переходные рельсы и вставки по согласованному чертежу. Для расчёта важны профили с обеих сторон, длина детали и исполнение торцов.',
    detail: 'Когда на участке встречаются разные рельсы, подпишите на схеме каждый конец. Для вставки одного профиля дайте ведомость длин и сведения об отверстиях. По этим данным определим, какие операции включить в заказ.',
    ask: [
      'Тип рельса с каждой стороны и длину готового изделия',
      'Чертёж перехода, размеры торцов и схему отверстий по концам',
      'Количество по длинам, свой материал или поставка ПроРельса',
    ],
    hint: 'Переходная накладка и переходной рельс — разные изделия. В заявке используйте наименование и обозначение из проекта.',
    sample: 'Требуется переходной рельс с Р65 на Р50. Прилагаю согласованный чертёж с длиной и размерами обоих концов.',
    examplesTitle: 'Сопутствующие переходные накладки',
    examples: catalog('0142', '0143', '0931'),
    related: service('insert'),
  },
  {
    key: 'obrabotka-relsov',
    title: 'Обработка рельсов',
    category: 'Рельсы',
    image: service('mill').image,
    photo: true,
    caption: 'Резка в размер, сверление, фрезеровка и шлифовка.',
    summary: 'Подготовим рельсы к поставке по ведомости длин и чертежам. Можно заказать отдельную операцию или объединить несколько работ для одной партии.',
    detail: 'Укажите длину исходных рельсов и размеры готовых отрезков. Рядом с каждой позицией перечислите операции. Для резки принимаем и рельсы заказчика. Возможность другой обработки вашего материала согласуем по его состоянию и чертежу.',
    ask: [
      'Тип и состояние рельсов, исходные длины, чей материал',
      'Длину каждой готовой детали, количество и допуски',
      'Перечень операций и схему обработки каждого конца',
    ],
    hint: 'Если один конец остаётся без отверстий, укажите это в ведомости. Для разных схем на одной длине сделайте отдельные строки.',
    sample: 'Нужно нарезать рельсы Р65 по ведомости и просверлить отверстия с одного конца каждого отрезка по чертежу.',
    examplesTitle: 'Виды обработки',
    examples: ['saw', 'hole', 'mill', 'grind'].map(service),
    related: service('own'),
  },
  {
    key: 'bolty-i-shpilki',
    title: 'Болты и шпильки',
    category: 'Крепёж',
    image: '/uploads/297c2214-4883-4a86-8b7c-6c93055ab72d.png',
    drawingAlt: 'Болт БСР М20×200 с упором. Сверху фотография, снизу чертёж с размерами',
    caption: 'Путевые болты, резьбовые шпильки и крепёж по размерам заказчика.',
    summary: 'Изготавливаем болты и шпильки для путевых узлов. Для типового крепежа достаточно полного обозначения по спецификации. Для нестандартного нужен чертёж или образец.',
    detail: 'Укажите диаметр и шаг резьбы, длину изделия и резьбового участка. Для шпильки с разными концами дайте размеры каждого. Отдельно согласуем материал, требования к покрытию и поставку в сборе.',
    ask: [
      'Полное обозначение по стандарту или чертёж с размерами',
      'Марку стали или класс прочности, покрытие, если они заданы',
      'Количество по типоразмерам, гайки и шайбы на одну позицию',
    ],
    hint: 'У болтов с одинаковой длиной могут различаться головки и резьбовая часть. При замене добавьте фото головки и маркировки.',
    sample: 'Прошу рассчитать болты и шпильки по спецификации. По каждой позиции укажите стоимость комплекта с гайками и шайбами.',
    examples: catalog('0033', '0067', '0796', '0817'),
    related: { title: 'Чертежи и размеры крепежа', url: '/chertezhi' },
  },
]

export const productionUrl = (item: Direction) => productionPath + '/' + item.key
export const findProduction = (path: string) => path.startsWith(productionPath + '/')
  ? directions.find(item => productionUrl(item) === path)
  : undefined
