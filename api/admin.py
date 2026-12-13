from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import *
from .telegram import send_telegram_message

# Register your models here.

@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (
        ('Qoshimcha', {'fields': ('full_name', 'phone', 'avatar')}),
    )

@admin.register(News)
class NewsAdmin(admin.ModelAdmin):
    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)

        if obj.send_to_telegram and obj.status == 'published' and not obj.is_sent_to_telegram:
            data = (
                f"<b>{obj.title}</b>\n\n"
                f"{obj.short_description}\n\n"
                f"🌐 Batafsil saytimizda!"
            )
            file = obj.image
            post_sended = send_telegram_message(photo=file, caption=data)

            if post_sended:
                obj.is_sent_to_telegram = True
                obj.save(update_fields=['is_sent_to_telegram'])

@admin.register(Advertisement)
class AdvertisementAdmin(admin.ModelAdmin):
    list_display = ('title', 'position', 'is_active')

admin.site.register(Category)
admin.site.register(Tag)


@admin.register(SavedArticle)
class SavedArticleAdmin(admin.ModelAdmin):
    list_display = ('user', 'article', 'created_at')

@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ('text', 'news', 'user', 'created_at', 'is_approved')
    list_filter = ('is_approved', 'created_at')
    list_editable = ('is_approved',)
    search_fields = ('text', 'user__username', 'news__title')
    readonly_fields = ('created_at',)
