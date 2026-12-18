# راهنمای اجرای پروژه با داکر

این پوشه همه فایل‌های لازم برای اجرای پروژه با **Docker Desktop** را دارد.
با یک دستور، سه بخش بالا می‌آید:

| سرویس | آدرس روی سیستم شما | توضیح |
|---|---|---|
| `web` | http://localhost:3000 | فرانت‌اند (ساخته‌شده با Vite و سرو شده با Nginx) |
| `api` | http://localhost:8080 | سرور ایران (Hono) — اختیاری برای تست فرانت‌اند |
| `postgres` | فقط داخل داکر | دیتابیس سرور ایران |

فایل‌های این پوشه:

- `Dockerfile.web` — ساخت و سرو فرانت‌اند
- `Dockerfile.api` — ساخت و اجرای سرور ایران
- `docker-compose.yml` — تعریف هر سه سرویس
- `nginx.conf` — تنظیم Nginx برای SPA (مسیرهایی مثل `/lab` و `/auth`)
- `.env.example` — نمونه تنظیمات قابل تغییر (پورت، رمز دیتابیس و ...)

---

## ۱. نصب Docker Desktop

1. نرم‌افزار **Docker Desktop** را از سایت داکر نصب کنید:
   https://www.docker.com/products/docker-desktop/
2. آن را باز کنید و تا بالا آمدن کامل موتور داکر صبر کنید.
3. برای بررسی نصب، در ترمینال (PowerShell در ویندوز، Terminal در مک) اجرا کنید:

```bash
docker --version
docker compose version
```

## ۲. گرفتن پروژه

```bash
git clone https://github.com/biotechmahyar/biolearn-hub.git
cd biolearn-hub
```

اگر پروژه را از قبل دارید، فقط وارد پوشه پروژه شوید.

## ۳. اجرا

داخل پوشه `docker` بروید و سرویس‌ها را بسازید و اجرا کنید:

```bash
cd docker
docker compose up --build -d
```

بار اول چند دقیقه طول می‌کشد چون وابستگی‌ها دانلود و پروژه build می‌شود.
دفعه‌های بعد سریع‌تر است.

سپس در مرورگر باز کنید:

- http://localhost:3000 — صفحه اصلی
- http://localhost:3000/auth — ورود
- http://localhost:3000/lab — آزمایشگاه سه‌بعدی
- http://localhost:8080/health — بررسی سلامت سرور ایران

## ۴. تنظیمات دلخواه (اختیاری)

اگر می‌خواهید پورت یا رمزی را عوض کنید:

```bash
cd docker
cp .env.example .env
```

فایل `.env` را ویرایش کنید. مثلاً برای عوض کردن پورت فرانت‌اند:

```env
WEB_PORT=4000
```

بعد دوباره اجرا کنید:

```bash
docker compose up -d --build
```

نکته: `VITE_CONVEX_URL` هنگام build داخل فرانت‌اند قرار می‌گیرد.
اگر آن را عوض کردید، باید با `--build` دوباره بسازید.

## ۵. تست و بررسی

```bash
# وضعیت سرویس‌ها (باید healthy باشند)
docker compose ps

# تست سلامت فرانت‌اند و سرور ایران
curl http://localhost:3000/health
curl http://localhost:8080/health

# دیدن لاگ‌ها
docker compose logs -f web
docker compose logs -f api

# تست سریع API: ثبت‌نام یک کاربر نمونه در سرور ایران
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"test@example.com\",\"password\":\"12345678\",\"name\":\"Test\"}"
```

در ویندوز اگر `curl` با کوتیشن مشکل داشت، از **PowerShell** با دستور
`Invoke-RestMethod` استفاده کنید یا همین درخواست را در Postman بزنید.

بعد از باز شدن سایت، این‌ها را در مرورگر امتحان کنید:

1. صفحه `/auth` باز شود.
2. صفحه `/lab` باز شود و آزمایشگاه سه‌بعدی بدون خطا اجرا شود.
   (مرورگر روی سیستم شما اجرا می‌شود، پس WebGL به داکر ربطی ندارد.)
3. رفرش صفحه در مسیر `/lab` دوباره همان صفحه را نشان دهد (تنظیم SPA).

## ۶. دستورهای پرکاربرد

```bash
cd docker

# توقف سرویس‌ها (داده‌ها می‌مانند)
docker compose stop

# اجرای دوباره
docker compose start

# خاموش کردن و حذف کانتینرها
docker compose down

# خاموش کردن و پاک کردن دیتابیس هم
docker compose down -v

# فقط فرانت‌اند را اجرا کنید (بدون سرور ایران و دیتابیس)
docker compose up --build -d web

# ساخت دوباره بعد از تغییر کد
docker compose up --build -d
```

## ۷. رفع مشکل

**پورت اشغال است** (`port is already allocated` یا `bind: address already in use`):
در فایل `docker/.env` مقدار `WEB_PORT` یا `API_PORT` را عوض کنید.

**سرویس `api` بالا نمی‌آید:**
با `docker compose logs api` خطا را ببینید. معمولاً صبر کنید تا `postgres`
healthy شود؛ داکر خودش منتظر می‌ماند. اگر دیتابیس قبلی خراب شده،
`docker compose down -v` و بعد دوباره `up --build -d` بزنید.

**صفحه سفید یا خطای قدیمی در مرورگر:**
صفحه را با `Ctrl+Shift+R` رفرش کنید. اگر درست نشد:
`docker compose up --build -d`.

**تغییرات کد را نمی‌بینم:**
بعد از هر تغییر، ایمیج را دوباره بسازید: `docker compose up --build -d`.

**بررسی حجم دانلود اولیه:**
ایمیج‌های `oven/bun:1-alpine`، `node:22-alpine`، `nginx:1.27-alpine` و
`postgres:16-alpine` استفاده می‌شوند و از Docker Hub گرفته می‌شوند.
