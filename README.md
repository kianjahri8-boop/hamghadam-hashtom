# هم‌قدم هشتم

وب‌اپ کاملاً آفلاین برای پایهٔ هشتم: ۴۸ درس در ۴ کتاب (ریاضی، علوم تجربی، فارسی، عربی)،
آموزش گام‌به‌گام، نکات کلیدی، پرسش‌های مهم، ویدیو، آزمون ۱۰ سؤالی و ذخیرهٔ پیشرفت.

## اجرا
کافی است `index.html` را باز کنید؛ بدون اینترنت و بدون build کار می‌کند.

## انتشار
- **GitHub Pages:** مخزن را با همین فایل‌ها push کنید؛ workflow داخل `.github/workflows/pages.yml` خودکار منتشر می‌کند
  (در Settings → Pages → Source گزینهٔ GitHub Actions را انتخاب کنید).
- **Netlify:** پوشه را drag & drop کنید یا `netlify deploy --prod --dir .` بزنید (`netlify.toml` آماده است).
- **هر هاست استاتیک دیگر:** کل پوشه را آپلود کنید؛ مسیر فایل‌ها نسبی است.

## ایندکس شدن در گوگل (SEO)
صفحهٔ اصلی یک اپ تک‌صفحه‌ای است؛ برای اینکه گوگل محتوای درس‌ها را ببیند، برای هر ۴۸ درس یک صفحهٔ HTML ثابت در `lessons/` ساخته شده است (متن کامل درس + نکات + پرسش‌ها + دادهٔ ساختاریافتهٔ schema.org) و `sitemap.xml` و `robots.txt` هم تولید می‌شوند.

```bash
BASE_URL="https://USERNAME.github.io/hamghadam-hashtom" node scripts/build-seo.mjs
```
بعد از تغییر دامنه، این دستور را اجرا کن تا canonical، sitemap و robots با آدرس درست بازسازی شوند. سپس در [Google Search Console](https://search.google.com/search-console) دامنه را ثبت کن و `sitemap.xml` را Submit کن.
