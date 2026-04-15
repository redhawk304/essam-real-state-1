import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

// ============== AVAILABLE IMAGES ==============
const propertyImages = [
  '/uploads/properties/apt_1.jpg',
  '/uploads/properties/apt_2.jpg',
  '/uploads/properties/apt_3.jpg',
  '/uploads/properties/apt_4.jpg',
  '/uploads/properties/apt_5.jpg',
  '/uploads/properties/commercial_1.jpg',
  '/uploads/properties/gen_apt_exterior.jpg',
  '/uploads/properties/gen_apt_luxury.jpg',
  '/uploads/properties/gen_bathroom_luxury.jpg',
  '/uploads/properties/gen_house_traditional.jpg',
  '/uploads/properties/gen_kitchen_modern.jpg',
  '/uploads/properties/gen_land_develop.jpg',
  '/uploads/properties/gen_living_room.jpg',
  '/uploads/properties/gen_office_modern.jpg',
  '/uploads/properties/gen_shop_retail.jpg',
  '/uploads/properties/gen_villa_pool.jpg',
  '/uploads/properties/house_1.jpg',
  '/uploads/properties/house_2.jpg',
  '/uploads/properties/land_1.jpg',
  '/uploads/properties/office_1.jpg',
  '/uploads/properties/shop_1.jpg',
  '/uploads/properties/villa_1.jpg',
  '/uploads/properties/villa_2.jpg',
];

const carImages = [
  '/uploads/cars/bmw_3series.jpg',
  '/uploads/cars/gen_bmw_5series.jpg',
  '/uploads/cars/gen_hyundai_tucson_red.jpg',
  '/uploads/cars/gen_kia_sportage_blue.jpg',
  '/uploads/cars/gen_mercedes_cclass.jpg',
  '/uploads/cars/gen_mitsubishi_pajero_dark.jpg',
  '/uploads/cars/gen_nissan_sunny_white.jpg',
  '/uploads/cars/gen_toyota_corolla.jpg',
  '/uploads/cars/hyundai_tucson.jpg',
  '/uploads/cars/kia_sportage.jpg',
  '/uploads/cars/mercedes_interior.jpg',
  '/uploads/cars/mitsubishi_pajero.jpg',
  '/uploads/cars/nissan_sunny.jpg',
  '/uploads/cars/toyota_camry.jpg',
];

const portraitImages = [
  '/uploads/ids/portrait1.jpg',
  '/uploads/ids/portrait2.jpg',
  '/uploads/ids/portrait3.jpg',
  '/uploads/ids/portrait4.jpg',
  '/uploads/ids/portrait5.jpg',
  '/uploads/ids/gen_portrait_man1.jpg',
  '/uploads/ids/gen_portrait_man2.jpg',
  '/uploads/ids/gen_portrait_man3.jpg',
  '/uploads/ids/gen_portrait_man4.jpg',
  '/uploads/ids/gen_portrait_woman1.jpg',
  '/uploads/ids/gen_portrait_woman2.jpg',
];

// Helper: pick random items from an array
function pickRandom<T>(arr: T[], count: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function randomFloat(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ============== OWNER DATA ==============
const ownersData = [
  {
    name: 'أحمد محمد الأسد',
    phone: '0991234567',
    phone2: '0112345678',
    email: 'ahmed.assad@email.com',
    address: 'دمشق، المزة، شارع أبو رمانة',
    idNumber: 'ID0012345',
    notes: 'مالك عقارات متعددة في دمشق',
    portraitImage: '/uploads/ids/gen_portrait_man1.jpg',
  },
  {
    name: 'فاطمة علي الحسين',
    phone: '0987654321',
    phone2: '0119876543',
    email: 'fatima.hussein@email.com',
    address: 'حلب، حي السليمانية',
    idNumber: 'ID0023456',
    notes: 'مالكة فيلات وأراضي في حلب',
    portraitImage: '/uploads/ids/gen_portrait_woman1.jpg',
  },
  {
    name: 'محمد خالد العمري',
    phone: '0955512345',
    phone2: null,
    email: 'm.oumari@email.com',
    address: 'حمص، حي الوعر',
    idNumber: 'ID0034567',
    notes: 'مالك سيارات ومحلات تجارية',
    portraitImage: '/uploads/ids/gen_portrait_man2.jpg',
  },
  {
    name: 'سارة يوسف الشامي',
    phone: '0933345678',
    phone2: '0113345678',
    email: 'sara.shami@email.com',
    address: 'دمشق، ركن الدين',
    idNumber: 'ID0045678',
    notes: 'مالكة شقق سكنية',
    portraitImage: '/uploads/ids/gen_portrait_woman2.jpg',
  },
  {
    name: 'عبدالله إبراهيم مصطفى',
    phone: '0966678901',
    phone2: null,
    email: 'abdullah.mustafa@email.com',
    address: 'اللاذقية، حي صليبية',
    idNumber: 'ID0056789',
    notes: 'مالك مكاتب تجارية وأراضي',
    portraitImage: '/uploads/ids/gen_portrait_man3.jpg',
  },
];

// ============== CUSTOMER DATA ==============
const customersData = [
  {
    name: 'عمر حسن الخطيب',
    phone: '0944423456',
    phone2: null,
    email: 'omar.khatib@email.com',
    address: 'دمشق، المالكي',
    idNumber: 'CID001234',
    notes: 'مهندس مدني',
    portraitImage: '/uploads/ids/gen_portrait_man4.jpg',
  },
  {
    name: 'ليلى سامي النعسان',
    phone: '0922234567',
    phone2: '0112234567',
    email: 'layla.nasan@email.com',
    address: 'دمشق، كفرسوسة',
    idNumber: 'CID002345',
    notes: 'طبيبة أسنان',
    portraitImage: '/uploads/ids/gen_portrait_woman1.jpg',
  },
  {
    name: 'خالد مازن الشريف',
    phone: '0911145678',
    phone2: null,
    email: 'khaled.sharif@email.com',
    address: 'حمص، حماه',
    idNumber: 'CID003456',
    notes: 'تاجر',
    portraitImage: '/uploads/ids/portrait1.jpg',
  },
  {
    name: 'هند رائد المصري',
    phone: '0955567890',
    phone2: '0115567890',
    email: 'hind.masri@email.com',
    address: 'حلب، الجديدة',
    idNumber: 'CID004567',
    notes: 'محامية',
    portraitImage: '/uploads/ids/portrait2.jpg',
  },
  {
    name: 'ياسر نبيل القاضي',
    phone: '0933389012',
    phone2: null,
    email: 'yasser.qadi@email.com',
    address: 'اللاذقية، وسط المدينة',
    idNumber: 'CID005678',
    notes: 'صاحب شركة برمجيات',
    portraitImage: '/uploads/ids/portrait3.jpg',
  },
  {
    name: 'رنا طلال العلي',
    phone: '0966490123',
    phone2: '0116490123',
    email: 'rana.ali@email.com',
    address: 'دمشق، برزة',
    idNumber: 'CID006789',
    notes: 'مهندسة معمارية',
    portraitImage: '/uploads/ids/portrait4.jpg',
  },
  {
    name: 'مازن فيصل البارودي',
    phone: '0977501234',
    phone2: null,
    email: 'mazen.baroudi@email.com',
    address: 'طرطوس، وسط المدينة',
    idNumber: 'CID007890',
    notes: 'أستاذ جامعي',
    portraitImage: '/uploads/ids/portrait5.jpg',
  },
  {
    name: 'ديما وسيم الحداد',
    phone: '0988512345',
    phone2: null,
    email: 'dima.haddad@email.com',
    address: 'حمص، الإنشاءات',
    idNumber: 'CID008901',
    notes: 'صيدلانية',
    portraitImage: '/uploads/ids/gen_portrait_woman2.jpg',
  },
  {
    name: 'تامر غسان زين العابدين',
    phone: '0999523456',
    phone2: '0119523456',
    email: 'tamer.zain@email.com',
    address: 'دمشق، الدويلعة',
    idNumber: 'CID009012',
    notes: 'مدير مالي',
    portraitImage: '/uploads/ids/gen_portrait_man1.jpg',
  },
  {
    name: 'نورا بسام اليونس',
    phone: '0911634567',
    phone2: null,
    email: 'noura.younes@email.com',
    address: 'حلب، الشيخ نجار',
    idNumber: 'CID010123',
    notes: 'سيدة أعمال',
    portraitImage: '/uploads/ids/gen_portrait_woman1.jpg',
  },
];

// ============== PROPERTY DATA ==============
const propertiesData = [
  {
    title: 'شقة فاخرة في المزة',
    propertyType: 'apartment',
    address: 'شارع أبو رمانة، المزة',
    city: 'دمشق',
    latitude: 33.5138,
    longitude: 36.2765,
    area: 180,
    rooms: 4,
    bathrooms: 2,
    floor: 5,
    description: 'شقة فاخرة جداً مع إطلالة بانورامية على المدينة، تشطيب سوبر لوكس، تحتوي على ثلاث غرف نوم وصالة واسعة ومطبخ أمريكي',
    price: 150000,
    currency: 'USD',
    status: 'available_for_sale',
    ownerIndex: 0,
  },
  {
    title: 'شقة إيجار في ركن الدين',
    propertyType: 'apartment',
    address: 'حي ركن الدين، شارع المدارس',
    city: 'دمشق',
    latitude: 33.5352,
    longitude: 36.3123,
    area: 120,
    rooms: 3,
    bathrooms: 1,
    floor: 3,
    description: 'شقة للإيجار في موقع مميز قرب المدارس والأسواق، تشطيب جيد مع أثاث كامل',
    price: 400000,
    currency: 'SYP',
    status: 'available_for_rent',
    ownerIndex: 3,
  },
  {
    title: 'فيلا بحمام سباحة في قرية الفردوس',
    propertyType: 'villa',
    address: 'قرية الفردوس، الطريق الجنوبي',
    city: 'دمشق',
    latitude: 33.4850,
    longitude: 36.2500,
    area: 350,
    rooms: 6,
    bathrooms: 4,
    floor: 0,
    description: 'فيلا فاخرة مع حديقة خاصة وحمام سباحة، تصميم عصري مع إطلالة على الجبل، تحتوي على ملحق مستقل',
    price: 350000,
    currency: 'USD',
    status: 'available_for_sale',
    ownerIndex: 1,
  },
  {
    title: 'محل تجاري في وسط المدينة',
    propertyType: 'shop',
    address: 'شارع بغداد، وسط المدينة',
    city: 'دمشق',
    latitude: 33.5140,
    longitude: 36.2870,
    area: 65,
    rooms: null,
    bathrooms: 1,
    floor: 0,
    description: 'محل تجاري في موقع مميز في شارع بغداد التجاري، واجهة زجاجية واسعة، مناسب لجميع الأنشطة',
    price: 250000,
    currency: 'SYP',
    status: 'available_for_rent',
    ownerIndex: 2,
  },
  {
    title: 'أرض سكنية في المهاجرين',
    propertyType: 'land',
    address: 'حي المهاجرين، الطريق الدائري',
    city: 'دمشق',
    latitude: 33.4900,
    longitude: 36.3000,
    area: 500,
    rooms: null,
    bathrooms: null,
    floor: null,
    description: 'أرض سكنية واسعة في منطقة المهاجرين الراقية، قريبة من الشوارع الرئيسية والخدمات',
    price: 500000,
    currency: 'USD',
    status: 'available_for_sale',
    ownerIndex: 4,
  },
  {
    title: 'مكتب تجاري في المالكي',
    propertyType: 'office',
    address: 'شارع المالكي، أبراج المالكي',
    city: 'دمشق',
    latitude: 33.5160,
    longitude: 36.2830,
    area: 90,
    rooms: 3,
    bathrooms: 2,
    floor: 8,
    description: 'مكتب تجاري مؤثث في برج حديث مع مواقف سيارات وأمن على مدار الساعة',
    price: 500000,
    currency: 'SYP',
    status: 'rented',
    ownerIndex: 4,
  },
  {
    title: 'منزل عربي تقليدي في حي القاع',
    propertyType: 'house',
    address: 'حي القاع، داخل السور',
    city: 'دمشق',
    latitude: 33.5110,
    longitude: 36.2920,
    area: 220,
    rooms: 5,
    bathrooms: 2,
    floor: 0,
    description: 'منزل دمشقي تقليدي مع فناء داخلي وأقواس خشبية، تم ترميمه بالكامل مع الحفاظ على الطابع المعماري الأصلي',
    price: 200000,
    currency: 'USD',
    status: 'available_for_sale',
    ownerIndex: 0,
  },
  {
    title: 'شقة استوديو للإيجار في كفرسوسة',
    propertyType: 'apartment',
    address: 'حي كفرسوسة، شارع الصالحي',
    city: 'دمشق',
    latitude: 33.5200,
    longitude: 36.2950,
    area: 55,
    rooms: 1,
    bathrooms: 1,
    floor: 2,
    description: 'شقة استوديو مفروشة بالكامل للإيجار، مناسبة للطلاب والأفراد، قريبة من المواصلات',
    price: 200000,
    currency: 'SYP',
    status: 'available_for_rent',
    ownerIndex: 3,
  },
  {
    title: 'فيلا في حلب الجديدة',
    propertyType: 'villa',
    address: 'حي الجديدة، شارع النورس',
    city: 'حلب',
    latitude: 36.2020,
    longitude: 37.1340,
    area: 280,
    rooms: 5,
    bathrooms: 3,
    floor: 0,
    description: 'فيلا حديثة في حي الجديدة الراقي، حديقة واسعة، تشطيب لوكس، قريبة من المدارس والمستشفيات',
    price: 280000,
    currency: 'USD',
    status: 'available_for_sale',
    ownerIndex: 1,
  },
  {
    title: 'شقة في حي السليمانية - حلب',
    propertyType: 'apartment',
    address: 'حي السليمانية، شارع الحمراء',
    city: 'حلب',
    latitude: 36.2100,
    longitude: 37.1420,
    area: 140,
    rooms: 3,
    bathrooms: 2,
    floor: 4,
    description: 'شقة واسعة في حي السليمانية المميز، ثلاث غرف نوم مع صالة كبيرة، إطلالة جميلة',
    price: 120000,
    currency: 'USD',
    status: 'available_for_rent',
    ownerIndex: 1,
  },
  {
    title: 'محل تجاري في حلب',
    propertyType: 'shop',
    address: 'شارع الجمهورية، حلب',
    city: 'حلب',
    latitude: 36.2060,
    longitude: 37.1500,
    area: 80,
    rooms: null,
    bathrooms: 1,
    floor: 0,
    description: 'محل تجاري في شارع الجمهورية التجاري الرئيسي، حركة مرور عالية، مناسب لجميع الأنشطة التجارية',
    price: 350000,
    currency: 'SYP',
    status: 'available_for_rent',
    ownerIndex: 2,
  },
  {
    title: 'أرض زراعية في ريف دمشق',
    propertyType: 'land',
    address: 'الغوطة الشرقية، داريا',
    city: 'ريف دمشق',
    latitude: 33.4600,
    longitude: 36.2400,
    area: 2000,
    rooms: null,
    bathrooms: null,
    floor: null,
    description: 'أرض زراعية خصبة في الغوطة الشرقية، مزروعة بأشجار الزيتون والفواكه، تحتوي على بئر مياه',
    price: 150000,
    currency: 'USD',
    status: 'available_for_sale',
    ownerIndex: 0,
  },
  {
    title: 'شقة في اللاذقية',
    propertyType: 'apartment',
    address: 'حي صليبية، شارع البحر',
    city: 'اللاذقية',
    latitude: 35.5310,
    longitude: 35.7920,
    area: 130,
    rooms: 3,
    bathrooms: 2,
    floor: 6,
    description: 'شقة مطلة على البحر في اللاذقية، إطلالة بانورامية رائعة، تشطيب سوبر لوكس',
    price: 180000,
    currency: 'USD',
    status: 'available_for_rent',
    ownerIndex: 4,
  },
  {
    title: 'مكتب في حمص',
    propertyType: 'office',
    address: 'شارع الوفاء، حي الإنشاءات',
    city: 'حمص',
    latitude: 34.7320,
    longitude: 36.7130,
    area: 75,
    rooms: 2,
    bathrooms: 1,
    floor: 3,
    description: 'مكتب عمل في مبنى حديث في حي الإنشاءات، مناسبة للشركات الصغيرة والمكاتب الإدارية',
    price: 300000,
    currency: 'SYP',
    status: 'available_for_rent',
    ownerIndex: 2,
  },
  {
    title: 'منزل في طرطوس',
    propertyType: 'house',
    address: 'حي الزهراء، طرطوس',
    city: 'طرطوس',
    latitude: 34.8890,
    longitude: 35.8870,
    area: 200,
    rooms: 4,
    bathrooms: 2,
    floor: 0,
    description: 'منزل مستقل مع حديقة في طرطوس، تصميم حديث، قريب من البحر والمرافق العامة',
    price: 95000,
    currency: 'USD',
    status: 'available_for_sale',
    ownerIndex: 2,
  },
  {
    title: 'شقة مفروشة للإيجار في حماه',
    propertyType: 'apartment',
    address: 'حي الأربعين، شارع الحسيني',
    city: 'حماه',
    latitude: 35.1310,
    longitude: 36.7510,
    area: 110,
    rooms: 2,
    bathrooms: 1,
    floor: 1,
    description: 'شقة مفروشة بالكامل للإيجار الشهري، هادئة ومناسبة للعائلات',
    price: 250000,
    currency: 'SYP',
    status: 'rented',
    ownerIndex: 0,
  },
  {
    title: 'أرض صناعية في حمص',
    propertyType: 'land',
    address: 'المنطقة الصناعية، حمص',
    city: 'حمص',
    latitude: 34.7000,
    longitude: 36.6800,
    area: 1500,
    rooms: null,
    bathrooms: null,
    floor: null,
    description: 'أرض في المنطقة الصناعية بحمص، مناسبة للمشاريع الصناعية والمستودعات',
    price: 100000,
    currency: 'USD',
    status: 'available_for_sale',
    ownerIndex: 2,
  },
  {
    title: 'شقة في برزة - دمشق',
    propertyType: 'apartment',
    address: 'حي برزة، شارع فلسطين',
    city: 'دمشق',
    latitude: 33.5430,
    longitude: 36.3210,
    area: 160,
    rooms: 3,
    bathrooms: 2,
    floor: 7,
    description: 'شقة واسعة في برزة مع إطلالة على المدينة، تشطيب جيد، قريبة من الأسواق والمدارس',
    price: 350000,
    currency: 'SYP',
    status: 'available_for_rent',
    ownerIndex: 3,
  },
  {
    title: 'مكتب تجاري في حلب',
    propertyType: 'office',
    address: 'شارع الشهباء، حلب',
    city: 'حلب',
    latitude: 36.2000,
    longitude: 37.1600,
    area: 100,
    rooms: 2,
    bathrooms: 1,
    floor: 5,
    description: 'مكتب تجاري في قلب حلب القديمة، منزل تجاري تاريخي تم ترميمه وتجهيزه كمكتب عصري',
    price: 400000,
    currency: 'SYP',
    status: 'sold',
    ownerIndex: 1,
  },
  {
    title: 'شقة فاخرة في شارع فلسطين',
    propertyType: 'apartment',
    address: 'شارع فلسطين، دمشق',
    city: 'دمشق',
    latitude: 33.5380,
    longitude: 36.3150,
    area: 200,
    rooms: 4,
    bathrooms: 3,
    floor: 10,
    description: 'شقة فاخرة جداً في برج حديث مع مرآب ومصعد، إطلالة مميزة على جبل قاسيون',
    price: 200000,
    currency: 'USD',
    status: 'rented',
    ownerIndex: 0,
  },
];

// ============== CAR DATA ==============
const carsData = [
  {
    title: 'تويوتا كامري 2023',
    make: 'تويوتا',
    model: 'كامري',
    year: 2023,
    color: 'أبيض',
    mileage: 15000,
    fuelType: 'petrol',
    transmission: 'automatic',
    description: 'تويوتا كامري جديدة، فحص كامل، ضمان الوكالة ساري',
    price: 35000,
    currency: 'USD',
    status: 'available_for_rent',
    ownerIndex: 2,
  },
  {
    title: 'هيونداي توسان 2022',
    make: 'هيونداي',
    model: 'توسان',
    year: 2022,
    color: 'رمادي',
    mileage: 25000,
    fuelType: 'petrol',
    transmission: 'automatic',
    description: 'هيونداي توسان بحالة ممتازة، مالكة واحدة، فحص كامل',
    price: 30000,
    currency: 'USD',
    status: 'available_for_rent',
    ownerIndex: 2,
  },
  {
    title: 'كيا سبورتاج 2023',
    make: 'كيا',
    model: 'سبورتاج',
    year: 2023,
    color: 'أسود',
    mileage: 10000,
    fuelType: 'petrol',
    transmission: 'automatic',
    description: 'كيا سبورتاج جديدة، ضمان وكالة، إضافات فاخرة',
    price: 32000,
    currency: 'USD',
    status: 'available_for_sale',
    ownerIndex: 2,
  },
  {
    title: 'نيسان صني 2021',
    make: 'نيسان',
    model: 'صني',
    year: 2021,
    color: 'فضي',
    mileage: 45000,
    fuelType: 'petrol',
    transmission: 'automatic',
    description: 'نيسان صني اقتصادية، حالة جيدة، مناسبة للإيجار اليومي',
    price: 15000,
    currency: 'USD',
    status: 'available_for_rent',
    ownerIndex: 2,
  },
  {
    title: 'بي إم دبليو الفئة الثالثة 2022',
    make: 'بي إم دبليو',
    model: 'الفئة الثالثة',
    year: 2022,
    color: 'أزرق غامق',
    mileage: 20000,
    fuelType: 'diesel',
    transmission: 'automatic',
    description: 'بي إم دبليو 320i فاخرة، فل كامل، حالة ممتازة',
    price: 45000,
    currency: 'USD',
    status: 'available_for_sale',
    ownerIndex: 0,
  },
  {
    title: 'ميتسوبيشي باجيرو 2020',
    make: 'ميتسوبيشي',
    model: 'باجيرو',
    year: 2020,
    color: 'أبيض',
    mileage: 60000,
    fuelType: 'diesel',
    transmission: 'automatic',
    description: 'ميتسوبيشي باجيرو SUV قوية، مناسبة للطرق الوعرة، حالة ممتازة',
    price: 28000,
    currency: 'USD',
    status: 'available_for_rent',
    ownerIndex: 0,
  },
  {
    title: 'مرسيدس سي كلاس 2023',
    make: 'مرسيدس بنز',
    model: 'سي كلاس',
    year: 2023,
    color: 'فضي',
    mileage: 8000,
    fuelType: 'petrol',
    transmission: 'automatic',
    description: 'مرسيدس C200 جديدة، فل كامل، ضمان وكالة',
    price: 55000,
    currency: 'USD',
    status: 'available_for_sale',
    ownerIndex: 4,
  },
  {
    title: 'تويوتا كورولا 2022',
    make: 'تويوتا',
    model: 'كورولا',
    year: 2022,
    color: 'أحمر',
    mileage: 30000,
    fuelType: 'petrol',
    transmission: 'automatic',
    description: 'تويوتا كورولا اقتصادية وعملية، فحص كامل، حالة ممتازة',
    price: 20000,
    currency: 'USD',
    status: 'available_for_rent',
    ownerIndex: 4,
  },
  {
    title: 'هيونداي إلنترا 2023',
    make: 'هيونداي',
    model: 'إلنترا',
    year: 2023,
    color: 'أسود',
    mileage: 12000,
    fuelType: 'petrol',
    transmission: 'automatic',
    description: 'هيونداي إلنترا 2023 بتصميم جديد، ضمان وكالة كامل',
    price: 25000,
    currency: 'USD',
    status: 'rented',
    ownerIndex: 4,
  },
  {
    title: 'نيسان قشقاي 2021',
    make: 'نيسان',
    model: 'قشقاي',
    year: 2021,
    color: 'أبيض',
    mileage: 35000,
    fuelType: 'diesel',
    transmission: 'manual',
    description: 'نيسان قشقاي SUV عائلية، مساحة واسعة، حالة جيدة',
    price: 22000,
    currency: 'USD',
    status: 'available_for_rent',
    ownerIndex: 2,
  },
  {
    title: 'كيا سيراتو 2022',
    make: 'كيا',
    model: 'سيراتو',
    year: 2022,
    color: 'أحمر',
    mileage: 28000,
    fuelType: 'petrol',
    transmission: 'automatic',
    description: 'كيا سيراتو سيدان أنيقة، فحص كامل، حالة ممتازة',
    price: 18000,
    currency: 'USD',
    status: 'available_for_rent',
    ownerIndex: 0,
  },
  {
    title: 'بي إم دبليو الفئة الخامسة 2021',
    make: 'بي إم دبليو',
    model: 'الفئة الخامسة',
    year: 2021,
    color: 'أسود',
    mileage: 40000,
    fuelType: 'diesel',
    transmission: 'automatic',
    description: 'بي إم دبليو 530i فاخرة جداً، فل كامل، حالة ممتازة',
    price: 50000,
    currency: 'USD',
    status: 'sold',
    ownerIndex: 0,
  },
  {
    title: 'تويوتا راف فور 2023',
    make: 'تويوتا',
    model: 'راف فور',
    year: 2023,
    color: 'رمادي غامق',
    mileage: 5000,
    fuelType: 'petrol',
    transmission: 'automatic',
    description: 'تويوتا راف فور SUV عائلية جديدة، ضمان وكالة',
    price: 40000,
    currency: 'USD',
    status: 'available_for_rent',
    ownerIndex: 1,
  },
  {
    title: 'مرسيدس جي إل سي 2022',
    make: 'مرسيدس بنز',
    model: 'جي إل سي',
    year: 2022,
    color: 'أبيض',
    mileage: 18000,
    fuelType: 'diesel',
    transmission: 'automatic',
    description: 'مرسيدس GLC SUV فاخرة، فل كامل، حالة ممتازة',
    price: 65000,
    currency: 'USD',
    status: 'available_for_sale',
    ownerIndex: 1,
  },
  {
    title: 'هيونداي أكسنت 2021',
    make: 'هيونداي',
    model: 'أكسنت',
    year: 2021,
    color: 'أزرق',
    mileage: 50000,
    fuelType: 'petrol',
    transmission: 'manual',
    description: 'هيونداي أكسنت اقتصادية، مناسبة للإيجار اليومي والشهري',
    price: 12000,
    currency: 'USD',
    status: 'available_for_rent',
    ownerIndex: 2,
  },
];

// ============== CONTRACT DATA ==============
// Will be created linking properties/cars to customers/owners

async function seed() {
  console.log('🌱 Starting seed...');

  // Clear existing data (in order of dependencies)
  console.log('🗑️  Clearing existing data...');
  await db.payment.deleteMany();
  await db.commission.deleteMany();
  await db.rentalContract.deleteMany();
  await db.transaction.deleteMany();
  await db.media.deleteMany();
  await db.document.deleteMany();
  await db.car.deleteMany();
  await db.property.deleteMany();
  await db.customer.deleteMany();
  await db.broker.deleteMany();
  await db.owner.deleteMany();
  await db.backupSchedule.deleteMany();

  // ============== 1. SEED OWNERS ==============
  console.log('\n👥 Seeding owners...');
  const createdOwners = [];
  for (const ownerData of ownersData) {
    const owner = await db.owner.create({
      data: {
        name: ownerData.name,
        phone: ownerData.phone,
        phone2: ownerData.phone2,
        email: ownerData.email,
        address: ownerData.address,
        idNumber: ownerData.idNumber,
        notes: ownerData.notes,
      },
    });
    createdOwners.push(owner);

    // Create ID document for owner
    await db.document.create({
      data: {
        entityType: 'owner',
        entityId: owner.id,
        ownerId: owner.id,
        fileName: `id_${owner.id.slice(0, 8)}.jpg`,
        filePath: ownerData.portraitImage,
        fileType: 'image/jpeg',
        fileSize: 102400,
      },
    });

    console.log(`  ✅ Owner: ${owner.name}`);
  }

  // ============== 2. SEED CUSTOMERS ==============
  console.log('\n👥 Seeding customers...');
  const createdCustomers = [];
  for (const custData of customersData) {
    const customer = await db.customer.create({
      data: {
        name: custData.name,
        phone: custData.phone,
        phone2: custData.phone2,
        email: custData.email,
        address: custData.address,
        idNumber: custData.idNumber,
        notes: custData.notes,
      },
    });
    createdCustomers.push(customer);

    // Create ID document for customer
    await db.document.create({
      data: {
        entityType: 'customer',
        entityId: customer.id,
        fileName: `cid_${customer.id.slice(0, 8)}.jpg`,
        filePath: custData.portraitImage,
        fileType: 'image/jpeg',
        fileSize: 102400,
      },
    });

    console.log(`  ✅ Customer: ${customer.name}`);
  }

  // ============== 3. SEED PROPERTIES ==============
  console.log('\n🏢 Seeding properties...');
  const createdProperties = [];
  for (const propData of propertiesData) {
    const owner = createdOwners[propData.ownerIndex];
    const property = await db.property.create({
      data: {
        title: propData.title,
        propertyType: propData.propertyType,
        address: propData.address,
        city: propData.city,
        latitude: propData.latitude,
        longitude: propData.longitude,
        area: propData.area,
        rooms: propData.rooms,
        bathrooms: propData.bathrooms,
        floor: propData.floor,
        description: propData.description,
        price: propData.price,
        currency: propData.currency,
        status: propData.status,
        ownerId: owner.id,
      },
    });
    createdProperties.push(property);

    // Create 5 media entries for each property (photos)
    const selectedImages = pickRandom(propertyImages, 5);
    for (let i = 0; i < selectedImages.length; i++) {
      await db.media.create({
        data: {
          entityType: 'property',
          entityId: property.id,
          propertyId: property.id,
          fileName: `prop_${property.id.slice(0, 8)}_${i + 1}.jpg`,
          filePath: selectedImages[i],
          fileType: 'image',
          fileSize: randomInt(80000, 250000),
        },
      });
    }

    // Create 1 video entry for each property (placeholder path)
    await db.media.create({
      data: {
        entityType: 'property',
        entityId: property.id,
        propertyId: property.id,
        fileName: `prop_${property.id.slice(0, 8)}_video.mp4`,
        filePath: '/uploads/properties/placeholder_video.mp4',
        fileType: 'video',
        fileSize: randomInt(5000000, 20000000),
      },
    });

    console.log(`  ✅ Property: ${property.title} (${property.city})`);
  }

  // ============== 4. SEED CARS ==============
  console.log('\n🚗 Seeding cars...');
  const createdCars = [];
  for (const carData of carsData) {
    const owner = createdOwners[carData.ownerIndex];
    const car = await db.car.create({
      data: {
        title: carData.title,
        make: carData.make,
        model: carData.model,
        year: carData.year,
        color: carData.color,
        mileage: carData.mileage,
        fuelType: carData.fuelType,
        transmission: carData.transmission,
        description: carData.description,
        price: carData.price,
        currency: carData.currency,
        status: carData.status,
        ownerId: owner.id,
      },
    });
    createdCars.push(car);

    // Create 4 media entries for each car (photos)
    const selectedCarImages = pickRandom(carImages, 4);
    for (let i = 0; i < selectedCarImages.length; i++) {
      await db.media.create({
        data: {
          entityType: 'car',
          entityId: car.id,
          carId: car.id,
          fileName: `car_${car.id.slice(0, 8)}_${i + 1}.jpg`,
          filePath: selectedCarImages[i],
          fileType: 'image',
          fileSize: randomInt(80000, 200000),
        },
      });
    }

    console.log(`  ✅ Car: ${car.title}`);
  }

  // ============== 5. SEED CONTRACTS ==============
  console.log('\n📄 Seeding contracts...');
  const contracts = [];

  // Create some property rental contracts
  const rentalProperties = createdProperties.filter(p => p.status === 'rented');
  const availableRentProps = createdProperties.filter(p => p.status === 'available_for_rent');

  // Contract 1: Property rental
  if (rentalProperties.length > 0 && createdCustomers.length > 0) {
    const contract1 = await db.rentalContract.create({
      data: {
        contractNumber: 'CTR-2024-001',
        contractType: 'property',
        propertyId: rentalProperties[0].id,
        customerId: createdCustomers[0].id,
        ownerId: createdOwners[propertiesData.find(p => p.title === rentalProperties[0].title)?.ownerIndex ?? 0].id,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-12-31'),
        monthlyAmount: 250000,
        currency: 'SYP',
        depositAmount: 500000,
        depositCurrency: 'SYP',
        status: 'active',
        notes: 'عقد إيجار سنوي',
      },
    });
    contracts.push(contract1);

    // Create 6 payments for contract 1 (some paid, some pending)
    for (let m = 0; m < 6; m++) {
      const dueDate = new Date(2024, m, 1);
      const isPaid = m < 4;
      await db.payment.create({
        data: {
          contractId: contract1.id,
          amount: 250000,
          currency: 'SYP',
          dueDate,
          paidDate: isPaid ? new Date(2024, m, 3) : null,
          status: isPaid ? 'paid' : (m === 4 ? 'overdue' : 'pending'),
          notes: `قسط شهر ${m + 1}`,
        },
      });
    }
  }

  // Contract 2: Property rental
  if (rentalProperties.length > 1 && createdCustomers.length > 1) {
    const contract2 = await db.rentalContract.create({
      data: {
        contractNumber: 'CTR-2024-002',
        contractType: 'property',
        propertyId: rentalProperties[1].id,
        customerId: createdCustomers[1].id,
        ownerId: createdOwners[propertiesData.find(p => p.title === rentalProperties[1].title)?.ownerIndex ?? 0].id,
        startDate: new Date('2024-03-01'),
        endDate: new Date('2025-02-28'),
        monthlyAmount: 200000,
        currency: 'SYP',
        depositAmount: 400000,
        depositCurrency: 'SYP',
        status: 'active',
        notes: 'عقد إيجار شقة مفروشة',
      },
    });
    contracts.push(contract2);

    for (let m = 0; m < 4; m++) {
      const dueDate = new Date(2024, m + 2, 1);
      await db.payment.create({
        data: {
          contractId: contract2.id,
          amount: 200000,
          currency: 'SYP',
          dueDate,
          paidDate: m < 3 ? new Date(2024, m + 2, 5) : null,
          status: m < 3 ? 'paid' : 'pending',
          notes: `قسط شهر ${m + 3}`,
        },
      });
    }
  }

  // Contract 3: Car rental
  const rentalCars = createdCars.filter(c => c.status === 'rented');
  if (rentalCars.length > 0 && createdCustomers.length > 2) {
    const contract3 = await db.rentalContract.create({
      data: {
        contractNumber: 'CTR-2024-003',
        contractType: 'car',
        carId: rentalCars[0].id,
        customerId: createdCustomers[2].id,
        ownerId: createdOwners[carsData.find(c => c.title === rentalCars[0].title)?.ownerIndex ?? 0].id,
        startDate: new Date('2024-06-01'),
        endDate: new Date('2024-08-31'),
        monthlyAmount: 800,
        currency: 'USD',
        depositAmount: 1500,
        depositCurrency: 'USD',
        status: 'active',
        notes: 'إيجار سيارة لمدة 3 أشهر',
      },
    });
    contracts.push(contract3);

    for (let m = 0; m < 3; m++) {
      const dueDate = new Date(2024, m + 5, 1);
      await db.payment.create({
        data: {
          contractId: contract3.id,
          amount: 800,
          currency: 'USD',
          dueDate,
          paidDate: m < 1 ? new Date(2024, m + 5, 1) : null,
          status: m < 1 ? 'paid' : 'pending',
          notes: `قسط شهر ${m + 6}`,
        },
      });
    }
  }

  // Contract 4: Property sale
  const soldProperties = createdProperties.filter(p => p.status === 'sold');
  if (soldProperties.length > 0 && createdCustomers.length > 3) {
    const contract4 = await db.rentalContract.create({
      data: {
        contractNumber: 'CTR-2024-004',
        contractType: 'property',
        propertyId: soldProperties[0].id,
        customerId: createdCustomers[3].id,
        ownerId: createdOwners[propertiesData.find(p => p.title === soldProperties[0].title)?.ownerIndex ?? 0].id,
        startDate: new Date('2024-04-15'),
        endDate: new Date('2024-04-15'),
        monthlyAmount: 400000,
        currency: 'SYP',
        depositAmount: 0,
        depositCurrency: 'SYP',
        status: 'active',
        notes: 'عقد بيع مكتب تجاري',
      },
    });
    contracts.push(contract4);

    await db.payment.create({
      data: {
        contractId: contract4.id,
        amount: 400000,
        currency: 'SYP',
        dueDate: new Date('2024-04-15'),
        paidDate: new Date('2024-04-15'),
        status: 'paid',
        notes: 'دفعة كاملة - عقد بيع',
      },
    });
  }

  // Contract 5: Car sale
  const soldCars = createdCars.filter(c => c.status === 'sold');
  if (soldCars.length > 0 && createdCustomers.length > 4) {
    const contract5 = await db.rentalContract.create({
      data: {
        contractNumber: 'CTR-2024-005',
        contractType: 'car',
        carId: soldCars[0].id,
        customerId: createdCustomers[4].id,
        ownerId: createdOwners[carsData.find(c => c.title === soldCars[0].title)?.ownerIndex ?? 0].id,
        startDate: new Date('2024-02-10'),
        endDate: new Date('2024-02-10'),
        monthlyAmount: 50000,
        currency: 'USD',
        depositAmount: 0,
        depositCurrency: 'USD',
        status: 'active',
        notes: 'عقد بيع بي إم دبليو 530i',
      },
    });
    contracts.push(contract5);

    await db.payment.create({
      data: {
        contractId: contract5.id,
        amount: 50000,
        currency: 'USD',
        dueDate: new Date('2024-02-10'),
        paidDate: new Date('2024-02-10'),
        status: 'paid',
        notes: 'دفعة كاملة - عقد بيع سيارة',
      },
    });
  }

  console.log(`  ✅ Created ${contracts.length} contracts`);

  // ============== 6. SEED TRANSACTIONS ==============
  console.log('\n💰 Seeding transactions...');
  const transactions = [
    { type: 'income', amount: 1000000, currency: 'SYP', category: 'إيجار عقار', description: 'إيرادات إيجارات عقارات - يناير 2024', date: new Date('2024-01-31') },
    { type: 'income', amount: 800000, currency: 'SYP', category: 'إيجار عقار', description: 'إيرادات إيجارات عقارات - فبراير 2024', date: new Date('2024-02-29') },
    { type: 'income', amount: 2400, currency: 'USD', category: 'إيجار سيارة', description: 'إيرادات إيجار سيارات - مارس 2024', date: new Date('2024-03-31') },
    { type: 'income', amount: 50000, currency: 'USD', category: 'بيع سيارة', description: 'بيع بي إم دبليو 530i', date: new Date('2024-02-10') },
    { type: 'income', amount: 400000, currency: 'SYP', category: 'بيع عقار', description: 'عمولة بيع مكتب تجاري', date: new Date('2024-04-15') },
    { type: 'income', amount: 150000, currency: 'SYP', category: 'عمولة', description: 'عمولة تسويق عقاري', date: new Date('2024-03-20') },
    { type: 'expense', amount: 200000, currency: 'SYP', category: 'إيجار المكتب', description: 'إيجار مكتب المكتب - شهري', date: new Date('2024-01-01') },
    { type: 'expense', amount: 150000, currency: 'SYP', category: 'كهرباء وماء', description: 'فواتير كهرباء وماء', date: new Date('2024-01-15') },
    { type: 'expense', amount: 50000, currency: 'SYP', category: 'صيانة سيارة', description: 'صيانة سيارات الإيجار', date: new Date('2024-02-05') },
    { type: 'expense', amount: 800000, currency: 'SYP', category: 'رواتب', description: 'رواتب الموظفين - يناير 2024', date: new Date('2024-01-30') },
    { type: 'expense', amount: 750000, currency: 'SYP', category: 'رواتب', description: 'رواتب الموظفين - فبراير 2024', date: new Date('2024-02-28') },
    { type: 'expense', amount: 100000, currency: 'SYP', category: 'مصاريف إدارية', description: 'مصاريف إدارية متنوعة', date: new Date('2024-03-10') },
  ];

  for (const tx of transactions) {
    await db.transaction.create({ data: tx });
  }
  console.log(`  ✅ Created ${transactions.length} transactions`);

  // ============== 7. SEED BROKERS ==============
  console.log('\n🤝 Seeding brokers...');
  const brokersData = [
    { name: 'سامي حسن الجبوري', phone: '0977889900', phone2: '0118899900', email: 'sami.jabouri@email.com', address: 'دمشق، المالكي', idNumber: 'BRK001', notes: 'وسيط عقاري مخضرم في دمشق', defaultCommissionRate: 2.5, status: 'active' },
    { name: 'منى راشد القاسم', phone: '0966554433', phone2: null, email: 'mona.qasim@email.com', address: 'حلب، الشيخ نجار', idNumber: 'BRK002', notes: 'وسيطة متخصصة في السيارات', defaultCommissionRate: 3.0, status: 'active' },
    { name: 'زياد فادي الحمصي', phone: '0944332211', phone2: '0113322111', email: 'ziad.homsy@email.com', address: 'حمص، الوعر', idNumber: 'BRK003', notes: 'وسيط في مجال الأراضي والعقارات الزراعية', defaultCommissionRate: 2.0, status: 'active' },
    { name: 'رانيا عادل دحدل', phone: '0933221100', phone2: null, email: 'ranya.dadcl@email.com', address: 'اللاذقية، وسط المدينة', idNumber: 'BRK004', notes: 'وسيطة عقارات في اللاذقية وطرطوس', defaultCommissionRate: 2.5, status: 'inactive' },
  ];
  const createdBrokers = [];
  for (const b of brokersData) {
    const broker = await db.broker.create({
      data: { name: b.name, phone: b.phone, phone2: b.phone2, email: b.email, address: b.address, idNumber: b.idNumber, notes: b.notes, defaultCommissionRate: b.defaultCommissionRate, status: b.status },
    });
    createdBrokers.push(broker);
    console.log(`  ✅ Broker: ${broker.name}`);
  }

  // ============== 8. SEED COMMISSIONS ==============
  console.log('\n💵 Seeding commissions...');
  const commissionsData = [
    { brokerIdx: 0, entityType: 'property', entityTitle: 'مكتب تجاري في المالكي', processType: 'rent', totalAmount: 3000000, currency: 'SYP', rate: 2.5, status: 'paid', customerIdx: 0, ownerIdx: 4, date: new Date('2024-01-15') },
    { brokerIdx: 0, entityType: 'property', entityTitle: 'شقة في برزة', processType: 'rent', totalAmount: 2100000, currency: 'SYP', rate: 2.5, status: 'paid', customerIdx: 5, ownerIdx: 3, date: new Date('2024-02-20') },
    { brokerIdx: 0, entityType: 'car', entityTitle: 'هيونداي إلنترا 2023', processType: 'rent', totalAmount: 2400, currency: 'USD', rate: 3.0, status: 'paid', customerIdx: 2, ownerIdx: 4, date: new Date('2024-06-01') },
    { brokerIdx: 1, entityType: 'car', entityTitle: 'بي إم دبليو الفئة الخامسة', processType: 'sell', totalAmount: 50000, currency: 'USD', rate: 3.0, status: 'paid', customerIdx: 4, ownerIdx: 0, date: new Date('2024-02-10') },
    { brokerIdx: 1, entityType: 'car', entityTitle: 'تويوتا راف فور 2023', processType: 'sell', totalAmount: 40000, currency: 'USD', rate: 3.0, status: 'pending', customerIdx: 6, ownerIdx: 1, date: new Date('2024-05-15') },
    { brokerIdx: 1, entityType: 'property', entityTitle: 'شقة في حي السليمانية', processType: 'rent', totalAmount: 840000, currency: 'SYP', rate: 3.0, status: 'paid', customerIdx: 3, ownerIdx: 1, date: new Date('2024-03-10') },
    { brokerIdx: 2, entityType: 'property', entityTitle: 'أرض زراعية في ريف دمشق', processType: 'sell', totalAmount: 150000, currency: 'USD', rate: 2.0, status: 'pending', customerIdx: 7, ownerIdx: 0, date: new Date('2024-04-20') },
    { brokerIdx: 2, entityType: 'property', entityTitle: 'محل تجاري في حلب', processType: 'rent', totalAmount: 420000, currency: 'SYP', rate: 2.0, status: 'paid', customerIdx: 8, ownerIdx: 2, date: new Date('2024-01-25') },
    { brokerIdx: 2, entityType: 'property', entityTitle: 'مكتب تجاري في حلب', processType: 'sell', totalAmount: 400000, currency: 'SYP', rate: 2.0, status: 'cancelled', customerIdx: 3, ownerIdx: 1, date: new Date('2024-04-15') },
    { brokerIdx: 3, entityType: 'property', entityTitle: 'شقة في اللاذقية', processType: 'rent', totalAmount: 600000, currency: 'SYP', rate: 2.5, status: 'paid', customerIdx: 9, ownerIdx: 4, date: new Date('2024-03-01') },
    { brokerIdx: 0, entityType: 'car', entityTitle: 'تويوتا كامري 2023', processType: 'sell', totalAmount: 35000, currency: 'USD', rate: 2.5, status: 'pending', customerIdx: 1, ownerIdx: 2, date: new Date('2024-06-10') },
    { brokerIdx: 0, entityType: 'property', entityTitle: 'منزل عربي تقليدي', processType: 'sell', totalAmount: 200000, currency: 'USD', rate: 2.5, status: 'pending', customerIdx: 5, ownerIdx: 0, date: new Date('2024-07-01') },
  ];
  for (const c of commissionsData) {
    await db.commission.create({
      data: {
        brokerId: createdBrokers[c.brokerIdx].id,
        entityType: c.entityType,
        entityId: `seed_${c.entityTitle}`,
        customerId: createdCustomers[c.customerIdx]?.id,
        ownerId: createdOwners[c.ownerIdx]?.id,
        processType: c.processType,
        totalAmount: c.totalAmount,
        commissionRate: c.rate,
        commissionAmount: Math.round(c.totalAmount * c.rate / 100),
        currency: c.currency,
        status: c.status,
        date: c.date,
        notes: `عمولة ${c.processType === 'sell' ? 'بيع' : 'إيجار'} ${c.entityTitle}`,
      },
    });
  }
  console.log(`  ✅ Created ${commissionsData.length} commissions`);

  // ============== 9. SEED BACKUP SCHEDULES ==============
  console.log('\n💾 Seeding backup schedules...');
  await db.backupSchedule.createMany({
    data: [
      {
        name: 'نسخ احتياطي يومي',
        frequency: 'daily',
        time: '02:00',
        enabled: true,
        lastRun: new Date('2024-04-14T02:00:00'),
        nextRun: new Date('2024-04-15T02:00:00'),
      },
      {
        name: 'نسخ احتياطي أسبوعي',
        frequency: 'weekly',
        time: '04:00',
        enabled: true,
        lastRun: new Date('2024-04-13T04:00:00'),
        nextRun: new Date('2024-04-20T04:00:00'),
      },
      {
        name: 'نسخ احتياطي شهري',
        frequency: 'monthly',
        time: '01:00',
        enabled: false,
        lastRun: new Date('2024-03-31T01:00:00'),
        nextRun: new Date('2024-04-30T01:00:00'),
      },
    ],
  });
  console.log('  ✅ Created 3 backup schedules');

  // ============== SUMMARY ==============
  console.log('\n📊 Seed Summary:');
  console.log(`  👥 Owners: ${createdOwners.length}`);
  console.log(`  👥 Customers: ${createdCustomers.length}`);
  console.log(`  🏢 Properties: ${createdProperties.length}`);
  console.log(`  🚗 Cars: ${createdCars.length}`);
  console.log(`  🤝 Brokers: ${createdBrokers.length}`);
  console.log(`  📄 Contracts: ${contracts.length}`);

  const totalPayments = await db.payment.count();
  const paidPayments = await db.payment.count({ where: { status: 'paid' } });
  const pendingPayments = await db.payment.count({ where: { status: 'pending' } });
  const overduePayments = await db.payment.count({ where: { status: 'overdue' } });
  const totalMedia = await db.media.count();
  const totalDocuments = await db.document.count();
  const totalCommissions = await db.commission.count();

  console.log(`  💳 Payments: ${totalPayments} (paid: ${paidPayments}, pending: ${pendingPayments}, overdue: ${overduePayments})`);
  console.log(`  💰 Transactions: ${transactions.length}`);
  console.log(`  💵 Commissions: ${totalCommissions}`);
  console.log(`  🖼️  Media: ${totalMedia}`);
  console.log(`  📋 Documents: ${totalDocuments}`);
  console.log(`  💾 Backup Schedules: 3`);
  console.log('\n✅ Seed completed successfully!');
}

seed()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
