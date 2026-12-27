import type { Category } from './index'

type Group = [id: string, icon: string, name: string, children: Record<string, string>]

const expenses: Group[] = [
  ['0', 'cart', 'Питание', {
    1: 'Продукты',
    2: 'Кафе',
    restaurant: 'Рестораны',
    delivery: 'Доставка еды',
    bakery: 'Выпечка',
    coffee: 'Кофе с собой',
  }],
  ['3', 'route', 'Транспорт', {
    metro: 'Метро',
    bus: 'Наземный транспорт',
    taxi: 'Такси',
    rail: 'Электрички',
    scooter: 'Прокат самокатов',
  }],
  ['4', 'home', 'Дом', {
    furniture: 'Мебель',
    tools: 'Инструменты',
    clean: 'Уборка',
    supplies: 'Бытовая химия',
    textile: 'Текстиль',
    decor: 'Декор',
  }],
  ['5', 'folder', 'Другое', {
    documents: 'Документы',
    storage: 'Хранение вещей',
    lost: 'Потери',
    post: 'Почтовые услуги',
  }],
  ['housing', 'city', 'Жильё и ЖКХ', {
    rent: 'Аренда жилья',
    power: 'Электричество',
    water: 'Вода',
    heat: 'Отопление',
    gas: 'Газ',
    maintenance: 'Содержание жилья',
    repair: 'Ремонт квартиры',
  }],
  ['car', 'gauge', 'Автомобиль', {
    fuel: 'Топливо',
    parking: 'Парковка',
    service: 'Техобслуживание',
    insurance: 'Автострахование',
    wash: 'Мойка',
    toll: 'Платные дороги',
    parts: 'Запчасти',
  }],
  ['travel', 'suitcase', 'Путешествия', {
    flight: 'Авиабилеты',
    train: 'Поезда дальнего следования',
    hotel: 'Отели',
    visa: 'Визы',
    tour: 'Экскурсии',
    rental: 'Аренда авто',
  }],
  ['health', 'heart', 'Здоровье', {
    pharmacy: 'Аптеки',
    doctor: 'Приёмы врачей',
    tests: 'Анализы',
    dental: 'Стоматология',
    vision: 'Оптика',
    therapy: 'Психотерапия',
  }],
  ['education', 'note', 'Образование', {
    tuition: 'Оплата обучения',
    courses: 'Курсы',
    books: 'Учебники',
    tutor: 'Репетиторы',
    language: 'Иностранные языки',
  }],
  ['clothing', 'user', 'Одежда и обувь', {
    outer: 'Верхняя одежда',
    casual: 'Повседневная одежда',
    shoes: 'Обувь',
    accessories: 'Аксессуары',
    tailor: 'Ателье',
  }],
  ['beauty', 'magic', 'Красота', {
    hair: 'Парикмахерская',
    nails: 'Маникюр',
    makeup: 'Косметика',
    perfume: 'Парфюмерия',
    spa: 'Спа',
  }],
  ['tech', 'laptop', 'Техника и электроника', {
    phone: 'Смартфоны',
    computer: 'Компьютеры',
    audio: 'Аудиотехника',
    appliances: 'Бытовая техника',
    repair: 'Ремонт техники',
    peripherals: 'Периферия',
  }],
  ['leisure', 'camera', 'Досуг и игры', {
    cinema: 'Кино',
    concert: 'Концерты',
    theatre: 'Театр',
    games: 'Видеоигры',
    board: 'Настольные игры',
    books: 'Художественные книги',
    craft: 'Творчество',
  }],
  ['subscriptions', 'monitor', 'Подписки', {
    music: 'Музыкальные сервисы',
    video: 'Онлайн-кинотеатры',
    cloud: 'Облачное хранилище',
    software: 'Программы',
    media: 'Пресса',
  }],
  ['sport', 'trophy-loop', 'Спорт', {
    gym: 'Фитнес-клуб',
    coach: 'Тренер',
    gear: 'Инвентарь',
    pool: 'Бассейн',
    events: 'Стартовые взносы',
  }],
  ['pets', 'heart', 'Питомцы', {
    food: 'Корм',
    vet: 'Ветеринар',
    care: 'Груминг',
    toys: 'Игрушки для питомцев',
    litter: 'Наполнитель',
  }],
  ['gifts', 'star', 'Подарки', {
    flowers: 'Цветы',
    birthday: 'Дни рождения',
    wedding: 'Свадьбы',
    holiday: 'Праздничные подарки',
    wrap: 'Упаковка',
  }],
  ['family', 'user-plus', 'Семья', {
    daycare: 'Детский сад',
    nanny: 'Няня',
    toys: 'Детские игрушки',
    clubs: 'Детские кружки',
    parents: 'Помощь родителям',
    baby: 'Уход за малышом',
  }],
  ['telecom', 'smartphone', 'Связь', {
    mobile: 'Мобильная связь',
    internet: 'Домашний интернет',
    roaming: 'Роуминг',
    landline: 'Стационарный телефон',
  }],
  ['tax', 'city', 'Налоги и сборы', {
    income: 'НДФЛ',
    property: 'Налог на имущество',
    transport: 'Транспортный налог',
    land: 'Земельный налог',
    duty: 'Госпошлины',
    self: 'Налог на профдоход',
  }],
  ['loans', 'stats-up', 'Кредиты', {
    mortgage: 'Проценты по ипотеке',
    card: 'Проценты по кредитной карте',
    consumer: 'Проценты по потребкредиту',
    auto: 'Проценты по автокредиту',
    fee: 'Кредитные комиссии',
  }],
  ['fees', 'list-check', 'Комиссии', {
    bank: 'Обслуживание счёта',
    atm: 'Снятие наличных — комиссия',
    payment: 'Комиссии за платежи',
    broker: 'Брокерские комиссии',
    exchange: 'Комиссии за обмен валют',
  }],
  ['charity', 'heart-filled', 'Благотворительность', {
    fund: 'Фонды',
    shelter: 'Приюты для животных',
    aid: 'Адресная помощь',
    nature: 'Охрана природы',
  }],
]
const incomes: Group[] = [
  ['6', 'stats-up', 'Зарплата', {
    advance: 'Аванс',
    base: 'Оклад',
    bonus: 'Премия',
    vacation: 'Отпускные',
    overtime: 'Сверхурочные',
  }],
  ['7', 'folder', 'Прочие доходы', {
    prize: 'Выигрыши',
    grant: 'Гранты',
    award: 'Награды',
    royalty: 'Авторские отчисления',
  }],
  ['freelance', 'laptop', 'Фриланс', {
    consult: 'Консультации',
    projects: 'Проектная работа',
    lessons: 'Частные уроки',
    orders: 'Разовые заказы',
  }],
  ['capital', 'stats-up', 'Проценты и инвестиции', {
    deposit: 'Проценты по вкладам',
    balance: 'Проценты на остаток',
    coupon: 'Купоны облигаций',
    dividend: 'Дивиденды',
  }],
  ['rewards', 'star', 'Кешбэк и бонусы', {
    bank: 'Банковский кешбэк',
    shop: 'Кешбэк магазинов',
    referral: 'Реферальные выплаты',
  }],
  ['sales', 'cart', 'Продажа', {
    items: 'Личные вещи',
    car: 'Продажа автомобиля',
    property: 'Продажа недвижимости',
    handmade: 'Изделия ручной работы',
  }],
  ['support', 'heart', 'Подарки и помощь', {
    cash: 'Денежные подарки',
    relatives: 'Поддержка близких',
    inheritance: 'Наследство',
    alimony: 'Алименты',
  }],
  ['social', 'user', 'Социальные выплаты', {
    pension: 'Пенсия',
    benefits: 'Пособия',
    scholarship: 'Стипендия',
    sick: 'Больничные',
    subsidy: 'Субсидии',
  }],
  ['rent', 'home', 'Доход от аренды', {
    flat: 'Сдача квартиры',
    parking: 'Сдача машино-места',
    equipment: 'Сдача оборудования',
  }],
]

export const categoryIcons = new Map([...expenses, ...incomes].map(([id, icon]) => [id, icon]))

function expand(groups: Group[], type: Category['type']) {
  return groups.flatMap(([id, , name, children]) => [
    { id, name, parent: '', type, archived: false },
    ...Object.entries(children).map(([key, name]) => ({
      id: key === '1' || key === '2' ? key : `default.${id}.${key}`,
      name,
      parent: id,
      type,
      archived: false,
    })),
  ])
}

const defaults = [...expand(expenses, 'expense'), ...expand(incomes, 'income')]
const normalize = (name: string) => name.trim().toLowerCase().replaceAll('ё', 'е').replace(/\s+/g, ' ')

function sameRoot(current: Category, item: Category) {
  return !item.parent && !current.parent && current.type === item.type && normalize(current.name) === normalize(item.name)
}

// Only attach children to a known, unchanged root. Never adopt a custom
// namesake or redirect an existing reference to a different id.
export function extendCatalog(list: Category[], deletedIds: string[] = []) {
  const deleted = new Set(deletedIds)
  const ids = new Map(list.map(c => [c.id, c]))
  const roots = new Set<string>()
  for (const item of defaults) {
    if (deleted.has(item.id))
      continue
    if (item.parent && !roots.has(item.parent))
      continue
    const current = ids.get(item.id)
    if (current) {
      if (sameRoot(current, item))
        roots.add(item.id)
      continue
    }
    if (list.some(c => c.type === item.type && c.parent === item.parent && normalize(c.name) === normalize(item.name)))
      continue
    const added = { ...item }
    list.push(added)
    ids.set(item.id, added)
    if (!item.parent)
      roots.add(item.id)
  }
  return list
}
