import type { Metadata } from "next";
import { getSiteConfig } from "@/lib/site-config";
import {
  IoShieldCheckmarkOutline,
  IoCarOutline,
  IoRefreshOutline,
  IoHelpCircleOutline,
} from "react-icons/io5";

export const metadata: Metadata = {
  title: "قوانین، ارسال و ضمانت مرجوعی",
  description:
    "شرایط ارسال، ضمانت اصالت کالا، قوانین بازگشت وجه و پرسش‌های متداول.",
};

export default function TermsPage() {
  const config = getSiteConfig();

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-background text-foreground pt-28 pb-20 px-4 antialiased"
    >
      <div className="container mx-auto max-w-4xl space-y-8">
        <div className="space-y-2 border-b border-secondary/60 pb-6">
          <span className="text-[10px] uppercase tracking-[0.3em] text-accent font-bold">
            شفافیت و اعتماد
          </span>
          <h1 className="text-3xl font-black text-primary">
            قوانین، شرایط ارسال و ضمانت اصالت {config.siteName}
          </h1>
        </div>

        <section className="rounded-2xl border border-secondary/60 bg-secondary/10 p-6 space-y-3">
          <div className="flex items-center gap-2 font-bold text-primary">
            <IoShieldCheckmarkOutline className="w-5 h-5 text-accent" />
            <h2>۱. ضمانت ۱۰۰٪ اصالت کالا</h2>
          </div>
          <p className="text-xs leading-7 text-muted-foreground">
            تمامی عطرها و دکانت‌های ارائه‌شده در {config.siteName} مستقیماً از
            باتل‌های اورجینال تهیه می‌شوند. در صورت اثبات هرگونه مغایرت در اصالت
            کالا، کل مبلغ پرداختی بدون قید و شرط به خریدار عودت داده می‌شود.
          </p>
        </section>

        <section className="rounded-2xl border border-secondary/60 bg-secondary/10 p-6 space-y-3">
          <div className="flex items-center gap-2 font-bold text-primary">
            <IoCarOutline className="w-5 h-5 text-accent" />
            <h2>۲. زمان‌بندی و نحوه ارسال</h2>
          </div>
          <p className="text-xs leading-7 text-muted-foreground">
            سفارش‌های ثبت‌شده در روزهای کاری حداکثر ظرف ۲۴ ساعت پردازش و در
            بسته‌بندی ضدضربه ارسال می‌شوند. تحویل در شهر تهران معمولاً ۱ روز کاری
            و در سایر ۳۱ استان کشور ۲ تا ۴ روز کاری زمان می‌برد.
          </p>
        </section>

        <section className="rounded-2xl border border-secondary/60 bg-secondary/10 p-6 space-y-3">
          <div className="flex items-center gap-2 font-bold text-primary">
            <IoRefreshOutline className="w-5 h-5 text-accent" />
            <h2>۳. شرایط مرجوعی و لغو سفارش</h2>
          </div>
          <p className="text-xs leading-7 text-muted-foreground">
            پیش از تحویل مرسوله به پست، امکان لغو کامل سفارش با هماهنگی پشتیبانی
            وجود دارد. پس از تحویل، در صورت آسیب‌دیدگی فیزیکی حین حمل یا مغایرت
            کالای ارسال‌شده، تا ۷ روز کاری امکان مرجوعی یا تعویض رایگان فراهم
            است.
          </p>
        </section>

        <section className="rounded-2xl border border-secondary/60 bg-secondary/10 p-6 space-y-3">
          <div className="flex items-center gap-2 font-bold text-primary">
            <IoHelpCircleOutline className="w-5 h-5 text-accent" />
            <h2>۴. حریم خصوصی</h2>
          </div>
          <p className="text-xs leading-7 text-muted-foreground">
            اطلاعات تماس، نشانی و سوابق سفارش شما صرفاً جهت پردازش و ارسال
            مرسولات استفاده شده و هرگز در اختیار اشخاص ثالث قرار نخواهد گرفت.
          </p>
        </section>
      </div>
    </div>
  );
}
