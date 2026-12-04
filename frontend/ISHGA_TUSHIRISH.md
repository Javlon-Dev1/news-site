# Ishga tushirish

Endi frontend Django bilan bir manzilda ishlaydi. Frontend va API o‘rtasida alohida server yoki proxy kerak emas.

Loyiha asosiy papkasida Django’ni ishga tushiring:

```powershell
.\venv\Scripts\python.exe manage.py runserver
```

Brauzerda `http://127.0.0.1:8000/` manzilini oching. Yangiliklar `/api/home/` dan, CSS va JavaScript esa Django’ning static fayllaridan olinadi.

Asosiy sahifalar alohida manzillarda ochiladi: `/category/jahon/`, `/category/madaniyat/`, `/category/biznes/`, `/search/`, `/login/`, `/register/`, `/profile/` va `/news/<slug>/`.

Ishga tushirishdan oldin PostgreSQL ma’lumotlar bazasi ishlab turgan bo‘lishi kerak. Baza ulanmasa, Django API yangiliklarni qaytara olmaydi.
