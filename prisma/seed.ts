import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

// ==================== DATA ====================

const OWNERS = [
  { name: 'أحمد الخطيب', phone: '0991234567', phone2: '0112345678', email: 'ahmed@email.com', address: 'دمشق، المزة', idNumber: 'N1234567' },
  { name: 'محمد الأسد', phone: '0992345678', phone2: '0113456789', email: 'mohammed@email.com', address: 'دمشق، أبو رمانة', idNumber: 'N1234568' },
  { name: 'فاطمة الحسين', phone: '0993456789', phone2: null, email: 'fatima@email.com', address: 'حلب، السليمانية', idNumber: 'N1234569' },
  { name: 'عمر الشامي', phone: '0994567890', phone2: '0114567890', email: 'omar@email.com', address: 'دمشق، شارع بغداد', idNumber: 'N1234570' },
  { name: 'سارة القاسم', phone: '0995678901', phone2: null, email: 'sara@email.com', address: 'حمص، الحميدية', idNumber: 'N1234571' },
  { name: 'خالد العلي', phone: '0996789012', phone2: '0115678901', email: 'khaled@email.com', address: 'اللاذقية، الشارع الرئيسي', idNumber: 'N1234572' },
  { name: 'نور الدين يوسف', phone: '0997890123', phone2: null, email: 'nour@email.com', address: 'حماة، العباسية', idNumber: 'N1234573' },
  { name: 'ليلى المصري', phone: '0998901234', phone2: '0116789012', email: 'layla@email.com', address: 'دمشق، ركن الدين', idNumber: 'N1234574' },
  { name: 'ياسر الحداد', phone: '0999012345', phone2: null, email: 'yasser@email.com', address: 'دير الزور، البوكمال', idNumber: 'N1234575' },
  { name: 'رنا سعادة', phone: '0990123456', phone2: '0117890123', email: 'rna@email.com', address: 'دمشق، كفرسوسة', idNumber: 'N1234576' },
  { name: 'باسل الفرحة', phone: '0991122334', phone2: null, email: 'basel@email.com', address: 'طرطوس، الصفا', idNumber: 'N1234577' },
  { name: 'هند السيد', phone: '0992233445', phone2: '0118901234', email: 'hind@email.com', address: 'إدلب، المدينة', idNumber: 'N1234578' },
  { name: 'طارق الزين', phone: '0993344556', phone2: null, email: 'tarek@email.com', address: 'درعا، المركز', idNumber: 'N1234579' },
  { name: 'ميساء بري', phone: '0994455667', phone2: '0119012345', email: 'maisaa@email.com', address: 'السويداء، المركز', idNumber: 'N1234580' },
  { name: 'وليد غانم', phone: '0995566778', phone2: null, email: 'waleed@email.com', address: 'القنيطرة، المدينة', idNumber: 'N1234581' },
];

const CUSTOMERS = [
  { name: 'سمير حسن', phone: '0981111111', address: 'دمشق', idNumber: 'C1000001' },
  { name: 'رائد عوض', phone: '0982222222', address: 'حلب', idNumber: 'C1000002' },
  { name: 'ديما شاهين', phone: '0983333333', address: 'حمص', idNumber: 'C1000003' },
  { name: 'عماد فخر', phone: '0984444444', address: 'اللاذقية', idNumber: 'C1000004' },
  { name: 'هدى مكي', phone: '0985555555', address: 'دمشق', idNumber: 'C1000005' },
  { name: 'فراس بيطار', phone: '0986666666', address: 'حماة', idNumber: 'C1000006' },
  { name: 'لينا جبر', phone: '0987777777', address: 'دير الزور', idNumber: 'C1000007' },
  { name: 'معاذ صالح', phone: '0988888888', address: 'الرقة', idNumber: 'C1000008' },
  { name: 'سوزان نصري', phone: '0989999999', address: 'درعا', idNumber: 'C1000009' },
  { name: 'بسام عريض', phone: '0981000000', address: 'السويداء', idNumber: 'C1000010' },
  { name: 'أمل ديب', phone: '0981200000', address: 'دمشق', idNumber: 'C1000011' },
  { name: 'غسان عيد', phone: '0981300000', address: 'حلب', idNumber: 'C1000012' },
  { name: 'نادية حلبي', phone: '0981400000', address: 'طرطوس', idNumber: 'C1000013' },
  { name: 'أنس كتان', phone: '0981500000', address: 'إدلب', idNumber: 'C1000014' },
  { name: 'روان طباخ', phone: '0981600000', address: 'القنيطرة', idNumber: 'C1000015' },
  { name: 'زياد مكى', phone: '0981700000', address: 'حمص', idNumber: 'C1000016' },
  { name: 'يارا شمعة', phone: '0981800000', address: 'دمشق', idNumber: 'C1000017' },
  { name: 'مهند عز الدين', phone: '0981900000', address: 'اللاذقية', idNumber: 'C1000018' },
  { name: 'رغد فيصل', phone: '0982000000', address: 'حماة', idNumber: 'C1000019' },
  { name: 'طلال قصاب', phone: '0982100000', address: 'دير الزور', idNumber: 'C1000020' },
  { name: 'مريم سلمان', phone: '0982200000', address: 'حلب', idNumber: 'C1000021' },
  { name: 'إبراهيم بدر', phone: '0982300000', address: 'دمشق', idNumber: 'C1000022' },
  { name: 'حنان رسمي', phone: '0982400000', address: 'درعا', idNumber: 'C1000023' },
  { name: 'عادل خليل', phone: '0982500000', address: 'الرقة', idNumber: 'C1000024' },
  { name: 'فدوى منجد', phone: '0982600000', address: 'السويداء', idNumber: 'C1000025' },
  { name: 'رامي شاكر', phone: '0982700000', address: 'طرطوس', idNumber: 'C1000026' },
  { name: 'سلمى باز', phone: '0982800000', address: 'إدلب', idNumber: 'C1000027' },
  { name: 'قاسم حمو', phone: '0982900000', address: 'القنيطرة', idNumber: 'C1000028' },
  { name: 'هيا قوتلي', phone: '0983000000', address: 'دمشق', idNumber: 'C1000029' },
  { name: 'كمال صباغ', phone: '0983100000', address: 'حمص', idNumber: 'C1000030' },
];

const PROPERTY_IMAGES = [
  '/uploads/properties/apt_1.jpg',
  '/uploads/properties/apt_2.jpg',
  '/uploads/properties/apt_3.jpg',
  '/uploads/properties/apt_4.jpg',
  '/uploads/properties/apt_5.jpg',
  '/uploads/properties/villa_1.jpg',
  '/uploads/properties/villa_2.jpg',
  '/uploads/properties/house_1.jpg',
  '/uploads/properties/house_2.jpg',
  '/uploads/properties/land_1.jpg',
  '/uploads/properties/office_1.jpg',
  '/uploads/properties/shop_1.jpg',
  '/uploads/properties/commercial_1.jpg',
];

const CAR_IMAGES = [
  '/uploads/cars/toyota_camry.jpg',
  '/uploads/cars/hyundai_tucson.jpg',
  '/uploads/cars/kia_sportage.jpg',
  '/uploads/cars/bmw_3series.jpg',
  '/uploads/cars/mercedes_interior.jpg',
  '/uploads/cars/nissan_sunny.jpg',
  '/uploads/cars/mitsubishi_pajero.jpg',
];

const ID_PHOTOS = [
  '/uploads/ids/portrait1.jpg',
  '/uploads/ids/portrait2.jpg',
  '/uploads/ids/portrait3.jpg',
  '/uploads/ids/portrait4.jpg',
  '/uploads/ids/portrait5.jpg',
];

const LOCATIONS: Record<string, { lat: number; lng: number }> = {
  'دمشق': { lat: 33.5138, lng: 36.2765 },
  'حلب': { lat: 36.2021, lng: 37.1343 },
  'حمص': { lat: 34.7324, lng: 36.7137 },
  'حماة': { lat: 35.1318, lng: 36.7514 },
  'اللاذقية': { lat: 35.5317, lng: 35.7918 },
  'طرطوس': { lat: 34.8890, lng: 35.8866 },
  'دير الزور': { lat: 35.3622, lng: 40.1284 },
  'الرقة': { lat: 35.9594, lng: 39.0149 },
  'إدلب': { lat: 35.9319, lng: 36.6337 },
  'درعا': { lat: 32.6243, lng: 36.1014 },
  'السويداء': { lat: 32.7025, lng: 36.5646 },
  'القنيطرة': { lat: 32.9861, lng: 35.9472 },
};

const DISTRICTS: Record<string, string[]> = {
  'دمشق': ['المزة', 'أبو رمانة', 'كفرسوسة', 'ركن الدين', 'المالكي', 'شارع بغداد', 'الشعلان', 'برزة', 'جسر الأبيض', 'المهاجرين', 'صحنايا', 'دوما', 'معضمية'],
  'حلب': ['السليمانية', 'الشيخ نجار', 'الحمدية', 'باب الحديد', 'الأشرفية', 'الجبلية', 'الحلب الجديدة', 'سيف الدولة', 'الجامع الكبير', 'كليس'],
  'حمص': ['الحميدية', 'النبك', 'تلبيسة', 'القصير', 'الدار الكبيرة', 'الوادي', 'الزهراء', 'إنشاء'],
  'حماة': ['العباسية', 'المركز', 'سلمية', 'محيط', 'الحي الشرقي', 'الحي الغربي'],
  'اللاذقية': ['الشارع الرئيسي', 'الكرمون', 'الصليبة', 'كسب', 'جبلة', 'الرمال', 'الشاطئ'],
  'طرطوس': ['الصفا', 'المركز', 'بانياس', 'صافيتا', 'الحدود', 'العريضة'],
  'دير الزور': ['البوكمال', 'المركز', 'الميادين', 'الهيجانة'],
  'الرقة': ['المركز', 'تل أبيض', 'عين عيسى'],
  'إدلب': ['المدينة', 'معرة النعمان', 'سراقب', 'جسر الشغور', 'أريحا'],
  'درعا': ['المركز', 'نوى', 'صحنايا', 'بصرى الحرير', 'الطبقة'],
  'السويداء': ['المركز', 'شهبا', 'صلخد', 'قنوات'],
  'القنيطرة': ['المدينة', 'فيق', 'الخان آرنبة'],
};

const PROPERTY_NAMES: Record<string, string[]> = {
  apartment: ['شقة فاخرة', 'شقة أنيقة', 'شقة حديثة', 'شقة واسعة', 'شقة مفروشة', 'شقة مطلة', 'شقة دوبلكس', 'شقة استوديو', 'شقة بتصميم عصري', 'شقة راقية', 'شقة سكنية', 'شقة عائلية', 'شقة اقتصادية', 'شقة فندقية', 'شقة في برج حديث'],
  house: ['منزل عائلي', 'دار تقليدية', 'بيت من الحجر', 'منزل حديقة', 'دار دمشقية', 'منزل واسع', 'بيت مؤثث', 'منزل في حي هادئ', 'دار مع سقف', 'بيت مشجر'],
  land: ['أرض سكنية', 'أرض زراعية', 'قطعة أرض تجارية', 'أرض صناعية', 'أرض على الطريق العام', 'أرض بموقع مميز', 'أرض واسعة'],
  commercial: ['محل تجاري', 'مكتب تجاري', 'سوق تجاري', 'مقر شركة', 'معرض', 'مستودع', 'صالة عرض'],
  villa: ['فيلا فاخرة', 'فيلا حديثة', 'فيلا مع حوض سباحة', 'فيلا بإطلالة', 'فيلا سكنية', 'فيلا في منطقة هادئة', 'فيلا حديقة', 'فيلا عصرية', 'فيلا عائلية'],
  office: ['مكتب إداري', 'عيادة', 'مكتب هندسي', 'مكتب محاماة', 'مكتب مالي'],
  shop: ['محل للبيع', 'صالون حلاقة', 'مطعم', 'مقهى', 'صيدلية', 'بقالة', 'محل ألبسة', 'معرض سيارات'],
};

const CARS_DATA = [
  { title: 'تويوتا كامري 2023', make: 'تويوتا', model: 'كامري', year: 2023, color: 'أبيض', fuelType: 'petrol', transmission: 'automatic', mileage: 15000, price: 45000 },
  { title: 'هيونداي توسان 2022', make: 'هيونداي', model: 'توسان', year: 2022, color: 'رمادي', fuelType: 'petrol', transmission: 'automatic', mileage: 25000, price: 35000 },
  { title: 'كيا سبورتاج 2023', make: 'كيا', model: 'سبورتاج', year: 2023, color: 'أسود', fuelType: 'petrol', transmission: 'automatic', mileage: 10000, price: 38000 },
  { title: 'بي إم دبليو الفئة 3 2021', make: 'بي إم دبليو', model: 'الفئة 3', year: 2021, color: 'فضي', fuelType: 'petrol', transmission: 'automatic', mileage: 40000, price: 55000 },
  { title: 'مرسيدس سي كلاس 2022', make: 'مرسيدس', model: 'سي كلاس', year: 2022, color: 'أسود', fuelType: 'diesel', transmission: 'automatic', mileage: 30000, price: 65000 },
  { title: 'نيسان صني 2020', make: 'نيسان', model: 'صني', year: 2020, color: 'أبيض', fuelType: 'petrol', transmission: 'manual', mileage: 50000, price: 15000 },
  { title: 'ميتسوبيشي باجيرو 2021', make: 'ميتسوبيشي', model: 'باجيرو', year: 2021, color: 'أزرق داكن', fuelType: 'diesel', transmission: 'automatic', mileage: 35000, price: 42000 },
  { title: 'تويوتا يارس 2023', make: 'تويوتا', model: 'ياريس', year: 2023, color: 'أحمر', fuelType: 'petrol', transmission: 'automatic', mileage: 8000, price: 22000 },
  { title: 'هيونداي أكسنت 2022', make: 'هيونداي', model: 'أكسنت', year: 2022, color: 'فضي', fuelType: 'petrol', transmission: 'automatic', mileage: 20000, price: 18000 },
  { title: 'كيا سيراتو 2023', make: 'كيا', model: 'سيراتو', year: 2023, color: 'أبيض', fuelType: 'petrol', transmission: 'automatic', mileage: 12000, price: 25000 },
  { title: 'شيفروليه أوبترا 2021', make: 'شيفروليه', model: 'أوبترا', year: 2021, color: 'أسود', fuelType: 'diesel', transmission: 'automatic', mileage: 45000, price: 20000 },
  { title: 'تويوتا كورولا 2023', make: 'تويوتا', model: 'كورولا', year: 2023, color: 'رمادي', fuelType: 'petrol', transmission: 'automatic', mileage: 5000, price: 28000 },
  { title: 'هيونداي النترا 2022', make: 'هيونداي', model: 'النترا', year: 2022, color: 'أزرق', fuelType: 'petrol', transmission: 'automatic', mileage: 18000, price: 20000 },
  { title: 'فولكسفاغن جيتا 2021', make: 'فولكسفاغن', model: 'جيتا', year: 2021, color: 'أبيض', fuelType: 'diesel', transmission: 'automatic', mileage: 38000, price: 30000 },
  { title: 'سوزوكي فيتارا 2022', make: 'سوزوكي', model: 'فيتارا', year: 2022, color: 'برتقالي', fuelType: 'petrol', transmission: 'automatic', mileage: 22000, price: 26000 },
  { title: 'رينو ميجان 2021', make: 'رينو', model: 'ميجان', year: 2021, color: 'فضي', fuelType: 'petrol', transmission: 'manual', mileage: 42000, price: 16000 },
  { title: 'بيجو 301 2022', make: 'بيجو', model: '301', year: 2022, color: 'أسود', fuelType: 'diesel', transmission: 'manual', mileage: 28000, price: 17000 },
  { title: 'فيات تيبو 2023', make: 'فيات', model: 'تيبو', year: 2023, color: 'أحمر', fuelType: 'petrol', transmission: 'manual', mileage: 6000, price: 14000 },
  { title: 'تويوتا هايلكس 2022', make: 'تويوتا', model: 'هايلكس', year: 2022, color: 'أبيض', fuelType: 'diesel', transmission: 'manual', mileage: 30000, price: 35000 },
  { title: 'ميتسوبيشي L200 2021', make: 'ميتسوبيشي', model: 'L200', year: 2021, color: 'أسود', fuelType: 'diesel', transmission: 'manual', mileage: 40000, price: 32000 },
  { title: 'كيا سيرياتو 2021', make: 'كيا', model: 'سيرياتو', year: 2021, color: 'رمادي', fuelType: 'petrol', transmission: 'automatic', mileage: 33000, price: 20000 },
  { title: 'تويوتا راف فور 2023', make: 'تويوتا', model: 'راف فور', year: 2023, color: 'أبيض', fuelType: 'petrol', transmission: 'automatic', mileage: 7000, price: 48000 },
  { title: 'مرسيدس GLC 2022', make: 'مرسيدس', model: 'GLC', year: 2022, color: 'أسود', fuelType: 'diesel', transmission: 'automatic', mileage: 20000, price: 75000 },
  { title: 'نيسان قشقاي 2023', make: 'نيسان', model: 'قشقاي', year: 2023, color: 'فضي', fuelType: 'petrol', transmission: 'automatic', mileage: 9000, price: 32000 },
  { title: 'هيونداي كريتا 2022', make: 'هيونداي', model: 'كريتا', year: 2022, color: 'أبيض', fuelType: 'petrol', transmission: 'automatic', mileage: 16000, price: 27000 },
];

// ==================== HELPERS ====================

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number): number {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

function shuffleArray<T>(arr: T[]): T[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// ==================== SEED ====================

async function seed() {
  console.log('🚀 Starting database seed...\n');

  // Clean existing data
  console.log('🗑️  Cleaning existing data...');
  await db.payment.deleteMany();
  await db.rentalContract.deleteMany();
  await db.media.deleteMany();
  await db.document.deleteMany();
  await db.car.deleteMany();
  await db.property.deleteMany();
  await db.customer.deleteMany();
  await db.owner.deleteMany();
  await db.transaction.deleteMany();
  await db.backupSchedule.deleteMany();
  console.log('✅ Data cleaned\n');

  // 1. Create Owners
  console.log('👤 Creating owners...');
  const owners = [];
  for (let i = 0; i < OWNERS.length; i++) {
    const d = OWNERS[i];
    const owner = await db.owner.create({
      data: {
        ...d,
        phone2: d.phone2 || undefined,
        email: d.email || undefined,
        notes: `صاحب عقارات وسيارات - سجل رقم ${i + 1}`,
      },
    });
    owners.push(owner);

    // Create ID photo document for each owner
    await db.document.create({
      data: {
        entityType: 'owner',
        entityId: owner.id,
        fileName: `id_${owner.name.replace(/\s/g, '_')}.jpg`,
        filePath: ID_PHOTOS[i % ID_PHOTOS.length],
        fileType: 'image',
        fileSize: randomBetween(50000, 200000),
        ownerId: owner.id,
      },
    });
    console.log(`  ✓ Owner ${i + 1}: ${owner.name}`);
  }
  console.log(`✅ Created ${owners.length} owners with ID photos\n`);

  // 2. Create Customers
  console.log('👥 Creating customers...');
  const customers = [];
  for (let i = 0; i < CUSTOMERS.length; i++) {
    const d = CUSTOMERS[i];
    const customer = await db.customer.create({
      data: {
        ...d,
        notes: `عميل ${i < 10 ? 'مميز' : 'عادي'} - رقم ${i + 1}`,
      },
    });
    customers.push(customer);

    // Create ID photo document for each customer (stored as generic document)
    await db.document.create({
      data: {
        entityType: 'customer',
        entityId: customer.id,
        fileName: `id_${customer.name.replace(/\s/g, '_')}.jpg`,
        filePath: ID_PHOTOS[(i + 2) % ID_PHOTOS.length],
        fileType: 'image',
        fileSize: randomBetween(40000, 180000),
      },
    });
    console.log(`  ✓ Customer ${i + 1}: ${customer.name}`);
  }
  console.log(`✅ Created ${customers.length} customers with ID photos\n`);

  // 3. Create Properties
  console.log('🏠 Creating properties...');
  const properties = [];

  const propertyDistribution: { type: string; count: number }[] = [
    { type: 'apartment', count: 18 },
    { type: 'house', count: 8 },
    { type: 'villa', count: 6 },
    { type: 'land', count: 5 },
    { type: 'commercial', count: 4 },
    { type: 'office', count: 5 },
    { type: 'shop', count: 4 },
  ];

  let propertyIndex = 0;
  for (const dist of propertyDistribution) {
    const names = shuffleArray(PROPERTY_NAMES[dist.type] || []);

    for (let i = 0; i < dist.count; i++) {
      const city = randomItem(Object.keys(LOCATIONS));
      const loc = LOCATIONS[city];
      const district = randomItem(DISTRICTS[city] || [city]);
      const name = names[i % names.length];
      const status = randomItem(['available_for_rent', 'available_for_sale', 'rented', 'sold']);
      const currency = Math.random() > 0.5 ? 'USD' : 'SYP';
      const price = currency === 'USD' ? randomBetween(20, 500) * 1000 : randomBetween(5, 200) * 1000000;
      const owner = randomItem(owners);

      const property = await db.property.create({
        data: {
          title: `${name} - ${district}`,
          propertyType: dist.type,
          address: `${district}، ${city}`,
          city,
          latitude: loc.lat + randomFloat(-0.05, 0.05),
          longitude: loc.lng + randomFloat(-0.05, 0.05),
          area: dist.type === 'land' ? randomBetween(500, 10000) : randomBetween(50, 400),
          rooms: ['apartment', 'house', 'villa'].includes(dist.type) ? randomBetween(1, 6) : null,
          bathrooms: ['apartment', 'house', 'villa'].includes(dist.type) ? randomBetween(1, 4) : null,
          floor: dist.type === 'apartment' ? randomBetween(1, 12) : dist.type === 'office' ? randomBetween(1, 8) : null,
          description: `${name} في منطقة ${district} بـ${city}. حالة ممتازة، تشطيب كامل${dist.type === 'villa' ? ' مع حديقة خاصة' : dist.type === 'apartment' ? '، إطلالة جميلة' : ''}.`,
          price,
          currency,
          status,
          ownerId: owner.id,
        },
      });
      properties.push(property);

      // Create 5 photos
      const shuffledImages = shuffleArray(PROPERTY_IMAGES);
      for (let j = 0; j < 5; j++) {
        await db.media.create({
          data: {
            entityType: 'property',
            entityId: property.id,
            fileName: `property_${propertyIndex}_${j + 1}.jpg`,
            filePath: shuffledImages[j % shuffledImages.length],
            fileType: 'image',
            fileSize: randomBetween(80000, 250000),
            propertyId: property.id,
          },
        });
      }

      // Create 1 video record
      await db.media.create({
        data: {
          entityType: 'property',
          entityId: property.id,
          fileName: `video_${propertyIndex + 1}.mp4`,
          filePath: shuffledImages[0],
          fileType: 'video',
          fileSize: randomBetween(5000000, 50000000),
          propertyId: property.id,
        },
      });

      propertyIndex++;
      console.log(`  ✓ Property ${propertyIndex}: ${property.title} (${city})`);
    }
  }
  console.log(`✅ Created ${properties.length} properties with media\n`);

  // 4. Create Cars
  console.log('🚗 Creating cars...');
  const cars = [];

  for (let i = 0; i < CARS_DATA.length; i++) {
    const carData = CARS_DATA[i];
    const status = randomItem(['available_for_rent', 'available_for_sale', 'rented', 'sold']);
    const owner = randomItem(owners);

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
        description: `${carData.title} - حالة ممتازة، ${carData.transmission === 'automatic' ? 'أوتوماتيك' : 'عادي'}، ${carData.fuelType === 'petrol' ? 'بنزين' : 'ديزل'}، عداد ${carData.mileage.toLocaleString()} كم.`,
        price: carData.price,
        currency: 'USD',
        status,
        ownerId: owner.id,
      },
    });
    cars.push(car);

    // Create 4 photos
    const shuffledCarImages = shuffleArray(CAR_IMAGES);
    for (let j = 0; j < 4; j++) {
      await db.media.create({
        data: {
          entityType: 'car',
          entityId: car.id,
          fileName: `car_${i + 1}_${j + 1}.jpg`,
          filePath: shuffledCarImages[j % shuffledCarImages.length],
          fileType: 'image',
          fileSize: randomBetween(80000, 200000),
          carId: car.id,
        },
      });
    }

    console.log(`  ✓ Car ${i + 1}: ${car.title}`);
  }
  console.log(`✅ Created ${cars.length} cars with photos\n`);

  // 5. Create sample contracts
  console.log('📝 Creating sample contracts...');
  let contractNumber = 1001;
  const rentedProperties = properties.filter(p => p.status === 'rented');
  const rentedCars = cars.filter(c => c.status === 'rented');

  for (let i = 0; i < Math.min(15, rentedProperties.length + rentedCars.length); i++) {
    const customer = randomItem(customers);
    const owner = randomItem(owners);
    const isProperty = rentedProperties.length > 0 && (rentedCars.length === 0 || Math.random() > 0.4);

    let entity, contractType: string, entityId: string | null;
    if (isProperty && rentedProperties.length > 0) {
      entity = randomItem(rentedProperties);
      contractType = 'property';
      entityId = entity.id;
    } else if (rentedCars.length > 0) {
      entity = randomItem(rentedCars);
      contractType = 'car';
      entityId = entity.id;
    } else {
      continue;
    }

    const startDate = new Date(2024, randomBetween(0, 11), randomBetween(1, 28));
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + randomBetween(6, 24));

    const monthlyAmount = contractType === 'property'
      ? randomBetween(100, 800) * 1000
      : randomBetween(200, 1000) * 1000;

    const contract = await db.rentalContract.create({
      data: {
        contractNumber: `CTR-${contractNumber++}`,
        contractType,
        customerId: customer.id,
        ownerId: owner.id,
        propertyId: contractType === 'property' ? entityId : null,
        carId: contractType === 'car' ? entityId : null,
        startDate,
        endDate,
        monthlyAmount,
        currency: 'SYP',
        depositAmount: monthlyAmount * 2,
        depositCurrency: 'SYP',
        status: randomItem(['active', 'expired', 'cancelled']),
        notes: `عقد إيجار ${contractType === 'property' ? 'عقار' : 'سيارة'}`,
      },
    });

    // Create payments
    const monthsDiff = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
    for (let p = 0; p < Math.min(monthsDiff, 6); p++) {
      const dueDate = new Date(startDate);
      dueDate.setMonth(dueDate.getMonth() + p);
      const paidDate = Math.random() > 0.3 ? new Date(dueDate.getTime() + randomBetween(0, 10) * 86400000) : null;

      await db.payment.create({
        data: {
          contractId: contract.id,
          amount: monthlyAmount,
          currency: 'SYP',
          dueDate,
          paidDate,
          status: paidDate ? 'paid' : (dueDate < new Date() ? 'overdue' : 'pending'),
          notes: p === 0 ? 'الدفعة الأولى' : `الدفعة شهر ${p + 1}`,
        },
      });
    }

    console.log(`  ✓ Contract CTR-${contractNumber - 1}: ${contractType === 'property' ? 'عقار' : 'سيارة'} - ${customer.name}`);
  }
  console.log(`✅ Created contracts with payments\n`);

  // 6. Create transactions
  console.log('💰 Creating accounting entries...');
  const categories = ['إيجار عقارات', 'إيجار سيارات', 'صيانة', 'ضرائب', 'رواتب', 'مصاريف إدارية', 'عمولات'];

  for (let i = 0; i < 20; i++) {
    const type = Math.random() > 0.4 ? 'income' : 'expense';
    const amount = type === 'income' ? randomBetween(200, 2000) * 1000 : randomBetween(50, 500) * 1000;

    await db.transaction.create({
      data: {
        type,
        amount,
        currency: 'SYP',
        category: randomItem(categories),
        description: `${type === 'income' ? 'إيراد' : 'مصروف'} - ${randomItem(categories)}`,
        date: new Date(2024, randomBetween(0, 11), randomBetween(1, 28)),
      },
    });
  }
  console.log('✅ Created accounting entries\n');

  // 7. Create backup schedules
  console.log('💾 Creating backup schedules...');
  await db.backupSchedule.create({
    data: { name: 'نسخ احتياطي يومي', frequency: 'daily', time: '02:00', enabled: true },
  });
  await db.backupSchedule.create({
    data: { name: 'نسخ احتياطي أسبوعي', frequency: 'weekly', time: '04:00', enabled: true },
  });
  console.log('✅ Created backup schedules\n');

  console.log('═══════════════════════════════════');
  console.log('🎉 SEED COMPLETED SUCCESSFULLY!');
  console.log('═══════════════════════════════════');
  console.log(`  👤 Owners:         ${owners.length} (with ID photos)`);
  console.log(`  👥 Customers:      ${customers.length} (with ID photos)`);
  console.log(`  🏠 Properties:     ${properties.length} (5 photos + 1 video each)`);
  console.log(`  🚗 Cars:           ${cars.length} (4 photos each)`);
  console.log(`  📸 Total Media:    ${properties.length * 6 + cars.length * 4}`);
  console.log(`  🆔 Total Docs:     ${owners.length + customers.length}`);
  console.log('═══════════════════════════════════\n');
}

seed()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
