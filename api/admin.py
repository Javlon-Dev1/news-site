from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import *

# Register your models here.

@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (
        ('Qoshimcha', {'fields': ('full_name', 'phone', 'avatar')}),
    )

admin.site.register(Category)
admin.site.register(Tag)
admin.site.register(News)