from django.contrib import admin
from .models import Address, BrowsingHistory, User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ('email', 'username', 'role', 'seller_approved', 'is_email_verified', 'is_active')
    list_filter = ('role', 'seller_approved', 'is_active')
    search_fields = ('email', 'username')


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = ('user', 'full_name', 'city', 'is_default')
    list_filter = ('address_type', 'is_default')


@admin.register(BrowsingHistory)
class BrowsingHistoryAdmin(admin.ModelAdmin):
    list_display = ('user', 'product', 'viewed_at')
