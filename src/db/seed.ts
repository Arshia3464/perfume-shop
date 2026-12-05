import {
  DeleteObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { hashPassword } from "better-auth/crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import fs from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set in environment variables.");
}

const s3Endpoint = process.env.S3_INTERNAL_ENDPOINT || process.env.S3_ENDPOINT;
const s3AccessKey = process.env.S3_ACCESS_KEY;
const s3SecretKey = process.env.S3_SECRET_KEY;
const s3Bucket = process.env.S3_BUCKET_NAME || "perfumes";

if (!s3Endpoint || !s3AccessKey || !s3SecretKey) {
  throw new Error(
    "S3 configuration is incomplete. Set S3_ENDPOINT (or S3_INTERNAL_ENDPOINT), S3_ACCESS_KEY, and S3_SECRET_KEY before seeding.",
  );
}

const s3Client = new S3Client({
  endpoint: s3Endpoint,
  region: "us-east-1",
  credentials: {
    accessKeyId: s3AccessKey,
    secretAccessKey: s3SecretKey,
  },
  forcePathStyle: true,
});

const MIME_BY_EXT: Record<string, string> = {
  ".avif": "image/avif",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

async function cleanupStaleSeedImages(keepKeys: Set<string>): Promise<void> {
  const listed = await s3Client.send(
    new ListObjectsV2Command({
      Bucket: s3Bucket,
      Prefix: "seed/",
    }),
  );

  const staleKeys = (listed.Contents ?? [])
    .map((obj) => obj.Key)
    .filter((key): key is string => Boolean(key))
    .filter((key) => !keepKeys.has(key));

  await Promise.all(
    staleKeys.map((key) =>
      s3Client.send(
        new DeleteObjectCommand({
          Bucket: s3Bucket,
          Key: key,
        }),
      ),
    ),
  );
}

async function uploadSeedImage(filename: string): Promise<string> {
  const filePath = path.join(process.cwd(), "public", "seed", filename);
  const body = await fs.readFile(filePath);
  const ext = path.extname(filename).toLowerCase();
  const contentType = MIME_BY_EXT[ext] ?? "application/octet-stream";
  const key = `seed/${filename}`;

  await s3Client.send(
    new PutObjectCommand({
      Bucket: s3Bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );

  return key;
}

const client = postgres(connectionString, { max: 1 });
const db = drizzle(client, { schema });

async function main() {
  console.log("🌱 Starting database seeding...");

  // 1. Clear existing test data in reverse order of foreign keys
  console.log("🧹 Clearing old records...");
  await db.delete(schema.sliderItem);
  await db.delete(schema.orderItem);
  await db.delete(schema.order);
  await db.delete(schema.wishlistItem);
  await db.delete(schema.cartItem);
  await db.delete(schema.session);
  await db.delete(schema.account);
  await db.delete(schema.verification);
  await db.delete(schema.product);
  await db.delete(schema.user);

  // 2. Seed Users (8 records)
  console.log("👤 Seeding users...");
  const users = await db
    .insert(schema.user)
    .values([
      {
        id: "usr_admin_01",
        name: "عرشیا عبدوس",
        email: "admin@example.com",
        emailVerified: true,
        image: null,
        role: "admin",
      },
      {
        id: "usr_client_02",
        name: "سارا راد",
        email: "sara@example.com",
        emailVerified: true,
        image: null,
        role: "user",
      },
      {
        id: "usr_client_03",
        name: "کیان مرادی",
        email: "kian@example.com",
        emailVerified: false,
        image: null,
        role: "user",
      },
      {
        id: "usr_client_04",
        name: "النا رستمی",
        email: "elena@example.com",
        emailVerified: true,
        image: null,
        role: "user",
      },
      {
        id: "usr_client_05",
        name: "نوید تهرانی",
        email: "navid@example.com",
        emailVerified: false,
        image: null,
        role: "user",
      },
      {
        id: "usr_client_06",
        name: "ماهان صفری",
        email: "mahan@example.com",
        emailVerified: true,
        image: null,
        role: "user",
      },
      {
        id: "usr_client_07",
        name: "نگار هاشمی",
        email: "negar@example.com",
        emailVerified: true,
        image: null,
        role: "user",
      },
      {
        id: "usr_client_08",
        name: "رضا کریمی",
        email: "reza@example.com",
        emailVerified: false,
        image: null,
        role: "user",
      },
    ])
    .returning();

  // 3. Seed Accounts & Sessions
  console.log("🔐 Seeding auth accounts & sessions...");
  const hashedPassword = await hashPassword("admin123456");
  await db.insert(schema.account).values(
    users.map((u, i) => ({
      id: `acc_0${i + 1}`,
      accountId: u.id,
      providerId: "credential",
      userId: u.id,
      password: hashedPassword,
    })),
  );

  await db.insert(schema.session).values(
    users.map((u, i) => ({
      id: `sess_0${i + 1}`,
      token: `token_random_hash_${i + 1}_${Date.now()}`,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      ipAddress: "127.0.0.1",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
      userId: u.id,
    })),
  );

  // 4. Seed Verifications
  console.log("✉️ Seeding verifications...");
  await db.insert(schema.verification).values(
    users.map((u, i) => ({
      id: `ver_0${i + 1}`,
      identifier: u.email,
      value: `otp_${100000 + i * 11111}`,
      expiresAt: new Date(Date.now() + 1000 * 60 * 15),
    })),
  );

  // 5. Upload curated transparent-background PNG images to S3 (RustFS)
  console.log("📦 Uploading curated perfume PNG images to S3...");
  const seedFilenames = [
    "creed-aventus.png",
    "bleu-de-chanel-edp.png",
    "tom-ford-ombre-leather.png",
    "ysl-tuxedo.png",
    "chanel-coco-mademoiselle-edp.png",
    "parfums-de-marly-valaya.png",
    "ysl-libre-edp.png",
    "carolina-herrera-good-girl.png",
    "shiseido-zen.png",
  ] as const;

  await cleanupStaleSeedImages(
    new Set(seedFilenames.map((file) => `seed/${file}`)),
  );

  const uploadedKeys = await Promise.all(
    seedFilenames.map((file) => uploadSeedImage(file)),
  );
  const [
    aventusImg,
    bleuImg,
    ombreLeatherImg,
    tuxedoImg,
    cocoMademoiselleImg,
    valayaImg,
    libreImg,
    goodGirlImg,
    zenImg,
  ] = uploadedKeys;

  // 6. Seed Products (9 curated authentic luxury fragrances)
  console.log("🧴 Seeding products...");
  const products = await db
    .insert(schema.product)
    .values([
      {
        id: "prod_01",
        name: "Creed Aventus",
        description:
          "شاهکار افسانه‌ای خانه عطر کرید با شروعی پرانرژی از آناناس، ترنج، سیب سبز و انگور فرنگی سیاه. در قلب رایحه، دود اصیل چوب غان با نعناع هندی، رز و یاس درهم می‌آمیزد و بر پایه‌ای ماندگار از مشک، خزه بلوط، عنبر و وانیل قرار می‌گیرد.",
        price: 19800000,
        stock: 10,
        brand: "Creed",
        gender: "men",
        season: "all-season",
        volumeMl: 100,
        image: aventusImg,
        tags: "میوه‌ای,دودی,لوکس,چهارفصل,امضا",
        createdBy: users[0].id,
      },
      {
        id: "prod_02",
        name: "Bleu de Chanel Eau de Parfum",
        description:
          "نسخه ادوپرفیوم بلو دو شنل؛ تفسیری عمیق‌تر و باوقارتر از رایحه چوبی-معطر مدرن. با طراوت گریپ‌فروت، لیمو، نعناع و فلفل صورتی آغاز می‌شود، در میانه با زنجبیل و جوز هندی گرما می‌گیرد و بر بستر چوب صندل، سدر، وتیور و بخور ماندگار می‌شود.",
        price: 14200000,
        stock: 14,
        brand: "Chanel",
        gender: "men",
        season: "all-season",
        volumeMl: 100,
        image: bleuImg,
        tags: "چوبی,معطر,مرکباتی,کلاسیک,رسمی",
        createdBy: users[0].id,
      },
      {
        id: "prod_03",
        name: "Tom Ford Ombré Leather",
        description:
          "رایحه‌ای بی‌پرده، تاریک و پرجذبه از چرم خالص که با تندی لطیف هل در نت آغازین جان می‌گیرد. یاس رازقی در قلب عطر ظرافتی غیرمنتظره می‌افزاید و ترکیب پچولی، کهربا و خزه سفید امضایی عمیق و شبانه می‌سازد.",
        price: 13400000,
        stock: 8,
        brand: "Tom Ford",
        gender: "unisex",
        season: "winter",
        volumeMl: 100,
        image: ombreLeatherImg,
        tags: "چرمی,ادویه‌ای,گرم,شبانه,یونیسکس",
        createdBy: users[0].id,
      },
      {
        id: "prod_04",
        name: "YSL Tuxedo Sharp Patchouli",
        description:
          "اثر برجسته از کلکسیون لوکس لو وستیر د پرفم ایو سن لوران؛ برداشتی شیک و آوانگارد از پچولی تیره و عنبر درخشان. تلفیق برگ بنفشه، ترنج، فلفل سیاه و رز دمشقی با پایه مخملی پچولی و وانیل بوربن، وقاری بی‌رقیب برای مجالس شبانه خلق می‌کند.",
        price: 18500000,
        stock: 6,
        brand: "Yves Saint Laurent",
        gender: "unisex",
        season: "autumn",
        volumeMl: 125,
        image: tuxedoImg,
        tags: "پچولی,ادویه‌ای,چوبی,نیش,رسمی",
        createdBy: users[0].id,
      },
      {
        id: "prod_05",
        name: "Chanel Coco Mademoiselle Eau de Parfum",
        description:
          "نماد زنانگی آزاد و مدرن؛ رایحه‌ای درخشان از گروه شرقی-گلی. با طراوت پرتقال سیسیلی و ترنج گشوده می‌شود، به قلبی لطیف از رز ترکی و یاس می‌رسد و در پایان با نعناع هندی شفاف، مشک سفید، وتیور و وانیل ردی فراموش‌نشدنی به جا می‌گذارد.",
        price: 13800000,
        stock: 12,
        brand: "Chanel",
        gender: "women",
        season: "spring",
        volumeMl: 100,
        image: cocoMademoiselleImg,
        tags: "شرقی,گلی,مرکباتی,زنانه,کلاسیک",
        createdBy: users[0].id,
      },
      {
        id: "prod_06",
        name: "Parfums de Marly Valaya",
        description:
          "رایحه‌ای شفاف، ابریشمی و مدرن از خانه نیش پرفیومز د مارلی که حس لطافت کتان سفید روی پوست را تداعی می‌کند. ترکیبی ظریف از هلو سفید، ماندارین، آلدهید و شکوفه پرتقال در بستری تمیز و ماندگار از مشک، آمبروکسان و وانیل.",
        price: 17900000,
        stock: 7,
        brand: "Parfums de Marly",
        gender: "women",
        season: "spring",
        volumeMl: 75,
        image: valayaImg,
        tags: "مشکی,گلی,خنک,لطیف,نیش",
        createdBy: users[0].id,
      },
      {
        id: "prod_07",
        name: "YSL Libre Eau de Parfum",
        description:
          "تلفیقی جسورانه میان اسطوخودوس معطر فرانسوی و شکوفه پرتقال گرم مراکشی که مرزهای کلاسیک عطرسازی زنانه را بازتعریف می‌کند. با حضور ماندارین و انگور فرنگی سیاه در ابتدا و وانیل ماداگاسکار و عنبر در نت پایانی.",
        price: 11800000,
        stock: 15,
        brand: "Yves Saint Laurent",
        gender: "women",
        season: "all-season",
        volumeMl: 90,
        image: libreImg,
        tags: "فوژه,اسطوخودوس,شکوفه‌پرتقال,وانیل,مدرن",
        createdBy: users[0].id,
      },
      {
        id: "prod_08",
        name: "Carolina Herrera Good Girl",
        description:
          "تضادی اغواگر میان روشنایی و تاریکی در بطری نمادین کفش پاشنه‌بلند. با بادام و قهوه آغاز می‌شود، با شکوه گل مریم و یاس رازقی اوج می‌گیرد و در بستری گرم از دانه تونکا، کاکائو، پرالین و وانیل فرود می‌آید.",
        price: 9600000,
        stock: 11,
        brand: "Carolina Herrera",
        gender: "women",
        season: "winter",
        volumeMl: 80,
        image: goodGirlImg,
        tags: "گورماند,شیرین,شبانه,دانه‌تونکا,جذاب",
        createdBy: users[0].id,
      },
      {
        id: "prod_09",
        name: "Shiseido Zen",
        description:
          "رایحه‌ای متوازن و سرشار از آرامش که طراوت میوه‌ای-مرکباتی را با لطافت چوب‌های سفید پیوند می‌دهد. ترکیب گریپ‌فروت، آناناس و ترنج در کنار فریزیا، نیلوفر آبی و زنبق، بر پایه‌ای ملایم از سدر، نعناع هندی و مشک.",
        price: 7800000,
        stock: 16,
        brand: "Shiseido",
        gender: "women",
        season: "spring",
        volumeMl: 100,
        image: zenImg,
        tags: "گلی,چوبی,مشک,آرامش‌بخش,روزانه",
        createdBy: users[0].id,
      },
    ])
    .returning();

  // 7. Seed Cart Items
  console.log("🛒 Seeding cart items...");
  await db.insert(schema.cartItem).values([
    {
      id: "cart_01",
      userId: users[1].id,
      productId: products[0].id,
      quantity: 1,
    },
    {
      id: "cart_02",
      userId: users[1].id,
      productId: products[4].id,
      quantity: 1,
    },
    {
      id: "cart_03",
      userId: users[2].id,
      productId: products[1].id,
      quantity: 1,
    },
    {
      id: "cart_04",
      userId: users[3].id,
      productId: products[3].id,
      quantity: 1,
    },
    {
      id: "cart_05",
      userId: users[4].id,
      productId: products[2].id,
      quantity: 2,
    },
    {
      id: "cart_06",
      userId: users[5].id,
      productId: products[5].id,
      quantity: 1,
    },
    {
      id: "cart_07",
      userId: users[6].id,
      productId: products[6].id,
      quantity: 1,
    },
    {
      id: "cart_08",
      userId: users[7].id,
      productId: products[7].id,
      quantity: 1,
    },
    {
      id: "cart_09",
      userId: users[7].id,
      productId: products[8].id,
      quantity: 1,
    },
  ]);

  // 8. Seed Wishlist Items
  console.log("❤️ Seeding wishlist items...");
  await db.insert(schema.wishlistItem).values([
    { id: "wish_01", userId: users[1].id, productId: products[3].id },
    { id: "wish_02", userId: users[1].id, productId: products[5].id },
    { id: "wish_03", userId: users[2].id, productId: products[0].id },
    { id: "wish_04", userId: users[2].id, productId: products[2].id },
    { id: "wish_05", userId: users[3].id, productId: products[4].id },
    { id: "wish_06", userId: users[4].id, productId: products[6].id },
    { id: "wish_07", userId: users[5].id, productId: products[0].id },
    { id: "wish_08", userId: users[6].id, productId: products[7].id },
    { id: "wish_09", userId: users[7].id, productId: products[1].id },
    { id: "wish_10", userId: users[7].id, productId: products[8].id },
  ]);

  // 9. Seed Orders & Order Items (8 orders, 10 historical items matching real product prices)
  console.log("📦 Seeding orders & historical items...");
  const orders = await db
    .insert(schema.order)
    .values([
      {
        id: "ord_1001",
        userId: users[1].id,
        total: products[0].price,
        status: "delivered",
        customerName: "سارا راد",
        customerPhone: "09121112233",
        province: "تهران",
        city: "تهران",
        shippingAddress:
          "زعفرانیه، خیابان آصف، کوچه بهار، برج پارمیس، پلاک ۱۲، واحد ۵",
        postalCode: "1969713511",
      },
      {
        id: "ord_1002",
        userId: users[2].id,
        total: products[2].price + products[1].price,
        status: "processing",
        customerName: "کیان مرادی",
        customerPhone: "09352223344",
        province: "اصفهان",
        city: "اصفهان",
        shippingAddress:
          "خیابان چهارباغ بالا، مجتمع تجاری کوثر، طبقه دوم، پلاک ۴۴",
        postalCode: "8173695123",
      },
      {
        id: "ord_1003",
        userId: users[3].id,
        total: products[3].price,
        status: "shipped",
        customerName: "النا رستمی",
        customerPhone: "09173334455",
        province: "فارس",
        city: "شیراز",
        shippingAddress: "بلوار ارم، کوچه ۱۵، فرعی سوم، ساختمان سپهر، پلاک ۴",
        postalCode: "7144893120",
      },
      {
        id: "ord_1004",
        userId: users[4].id,
        total: products[4].price,
        status: "processing",
        customerName: "نوید تهرانی",
        customerPhone: "09124445566",
        province: "گیلان",
        city: "رشت",
        shippingAddress: "گلسار، بلوار توحید، خیابان ۱۰۸، ساختمان آریا، واحد ۵",
        postalCode: "4165789123",
      },
      {
        id: "ord_1005",
        userId: users[5].id,
        total: products[5].price + products[6].price,
        status: "delivered",
        customerName: "ماهان صفری",
        customerPhone: "09195556677",
        province: "تهران",
        city: "تهران",
        shippingAddress: "شهرک غرب، بلوار دادمان، خیابان فخار مقدم، پلاک ۲۲",
        postalCode: "1466782211",
      },
      {
        id: "ord_1006",
        userId: users[6].id,
        total: products[7].price,
        status: "cancelled",
        customerName: "نگار هاشمی",
        customerPhone: "09126667788",
        province: "مازندران",
        city: "ساری",
        shippingAddress: "خیابان فرهنگ، کوچه پیوندی، پلاک ۸",
        postalCode: "4817734567",
      },
      {
        id: "ord_1007",
        userId: users[7].id,
        total: products[8].price,
        status: "shipped",
        customerName: "رضا کریمی",
        customerPhone: "09367778899",
        province: "خراسان رضوی",
        city: "مشهد",
        shippingAddress: "بلوار سجاد، خیابان بهارستان، مجتمع باران، واحد ۱۲",
        postalCode: "9186643210",
      },
      {
        id: "ord_1008",
        userId: users[1].id,
        total: products[2].price,
        status: "delivered",
        customerName: "سارا راد",
        customerPhone: "09121112233",
        province: "تهران",
        city: "تهران",
        shippingAddress:
          "زعفرانیه، خیابان آصف، کوچه بهار، برج پارمیس، پلاک ۱۲، واحد ۵",
        postalCode: "1969713511",
      },
    ])
    .returning();

  await db.insert(schema.orderItem).values([
    {
      id: "oit_01",
      orderId: orders[0].id,
      productId: products[0].id,
      quantity: 1,
      priceAtPurchase: products[0].price,
      snapshotName: products[0].name,
      snapshotBrand: products[0].brand,
      snapshotImage: products[0].image,
      snapshotVolumeMl: products[0].volumeMl,
    },
    {
      id: "oit_02",
      orderId: orders[1].id,
      productId: products[2].id,
      quantity: 1,
      priceAtPurchase: products[2].price,
      snapshotName: products[2].name,
      snapshotBrand: products[2].brand,
      snapshotImage: products[2].image,
      snapshotVolumeMl: products[2].volumeMl,
    },
    {
      id: "oit_03",
      orderId: orders[1].id,
      productId: products[1].id,
      quantity: 1,
      priceAtPurchase: products[1].price,
      snapshotName: products[1].name,
      snapshotBrand: products[1].brand,
      snapshotImage: products[1].image,
      snapshotVolumeMl: products[1].volumeMl,
    },
    {
      id: "oit_04",
      orderId: orders[2].id,
      productId: products[3].id,
      quantity: 1,
      priceAtPurchase: products[3].price,
      snapshotName: products[3].name,
      snapshotBrand: products[3].brand,
      snapshotImage: products[3].image,
      snapshotVolumeMl: products[3].volumeMl,
    },
    {
      id: "oit_05",
      orderId: orders[3].id,
      productId: products[4].id,
      quantity: 1,
      priceAtPurchase: products[4].price,
      snapshotName: products[4].name,
      snapshotBrand: products[4].brand,
      snapshotImage: products[4].image,
      snapshotVolumeMl: products[4].volumeMl,
    },
    {
      id: "oit_06",
      orderId: orders[4].id,
      productId: products[5].id,
      quantity: 1,
      priceAtPurchase: products[5].price,
      snapshotName: products[5].name,
      snapshotBrand: products[5].brand,
      snapshotImage: products[5].image,
      snapshotVolumeMl: products[5].volumeMl,
    },
    {
      id: "oit_07",
      orderId: orders[4].id,
      productId: products[6].id,
      quantity: 1,
      priceAtPurchase: products[6].price,
      snapshotName: products[6].name,
      snapshotBrand: products[6].brand,
      snapshotImage: products[6].image,
      snapshotVolumeMl: products[6].volumeMl,
    },
    {
      id: "oit_08",
      orderId: orders[5].id,
      productId: products[7].id,
      quantity: 1,
      priceAtPurchase: products[7].price,
      snapshotName: products[7].name,
      snapshotBrand: products[7].brand,
      snapshotImage: products[7].image,
      snapshotVolumeMl: products[7].volumeMl,
    },
    {
      id: "oit_09",
      orderId: orders[6].id,
      productId: products[8].id,
      quantity: 1,
      priceAtPurchase: products[8].price,
      snapshotName: products[8].name,
      snapshotBrand: products[8].brand,
      snapshotImage: products[8].image,
      snapshotVolumeMl: products[8].volumeMl,
    },
    {
      id: "oit_10",
      orderId: orders[7].id,
      productId: products[2].id,
      quantity: 1,
      priceAtPurchase: products[2].price,
      snapshotName: products[2].name,
      snapshotBrand: products[2].brand,
      snapshotImage: products[2].image,
      snapshotVolumeMl: products[2].volumeMl,
    },
  ]);

  // 10. Seed Slider Items (6 curated records aligned with S3 images)
  console.log("🖼️ Seeding banner sliders...");
  await db.insert(schema.sliderItem).values([
    {
      id: "sld_01",
      productId: products[0].id,
      text: "اونتوس؛ پادشاه بلامنازع روایح نیش در خانه رویال",
      image: aventusImg,
      order: 1,
      active: true,
    },
    {
      id: "sld_02",
      productId: products[3].id,
      text: "تاکسیدو ایو سن لوران؛ وقار پچولی و عنبر در شب‌های رسمی",
      image: tuxedoImg,
      order: 2,
      active: true,
    },
    {
      id: "sld_03",
      productId: products[2].id,
      text: "امبره لدر تام فورد؛ نهایت جسارت در یک شاهکار چرمی",
      image: ombreLeatherImg,
      order: 3,
      active: true,
    },
    {
      id: "sld_04",
      productId: products[5].id,
      text: "والایا د مارلی؛ لطافت مشک سفید و شکوفه پرتقال",
      image: valayaImg,
      order: 4,
      active: true,
    },
    {
      id: "sld_05",
      productId: products[1].id,
      text: "بلو دو شنل؛ تعادل چوب صندل و مرکبات برای استایل مدرن",
      image: bleuImg,
      order: 5,
      active: true,
    },
    {
      id: "sld_06",
      productId: products[4].id,
      text: "کوکو مادمازل؛ شکوه کلاسیک رز، یاس و نعناع هندی",
      image: cocoMademoiselleImg,
      order: 6,
      active: false,
    },
  ]);

  console.log("✅ Seeding completed successfully with curated products and S3 images!");
  await client.end();
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Seeding failed:", err);
  client.end();
  process.exit(1);
});
